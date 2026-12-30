import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { createAdminSecurityRouter } from './server/adminRoutes.ts';
import { createCmsRouters } from './server/cmsRoutes.ts';
import { CmsDataStore } from './server/cmsStore.ts';
import { SecurityDataStore, getTrustedClientIp, userHasPermission } from './server/security.ts';

const PORT = Number(process.env.PORT || 3000);
const MODEL_TEXT = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function requireApiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error:
        'AI writing is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

function handleAiError(res: express.Response, err: unknown, fallbackMessage: string): void {
  const raw = err instanceof Error ? err.message : String(err || '');
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: number }).status)
      : 0;
  console.error('[AI API]', status || '', raw);

  if (status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(raw)) {
    res.status(403).json({
      error: 'Please verify your API key in Settings > Secrets and try again.',
    });
    return;
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(raw)) {
    res.status(429).json({
      error: 'AI quota limit reached right now. Please wait a moment and retry.',
    });
    return;
  }
  res.status(500).json({ error: fallbackMessage });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Hardened HTTP security headers (iframe-compatible with AI Studio preview)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(express.json({ limit: '10mb' }));

  // Return clean JSON 400 on malformed JSON request bodies rather than an HTML error page
  app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (
      err instanceof SyntaxError &&
      'status' in err &&
      (err as { status?: number }).status === 400 &&
      req.path.startsWith('/api/')
    ) {
      res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
      return;
    }
    next(err);
  });

  // Never cache admin API responses at Cloudflare/CDN/browser layer
  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  const dataDir = path.resolve(import.meta.dirname, 'data');
  const securityStore = new SecurityDataStore(dataDir);
  const cmsStore = new CmsDataStore(dataDir);
  const { router: adminSecurityRouter, requireAdminAuth, requirePermission } =
    createAdminSecurityRouter(securityStore);
  const { publicRouter: cmsPublicRouter, adminRouter: cmsAdminRouter } = createCmsRouters(
    cmsStore,
    securityStore,
    requireAdminAuth,
    requirePermission
  );

  // Serve permanently uploaded media safely (immutable UUID filenames, nosniff, SVG CSP sandbox)
  app.get('/uploads/:filename', (req, res) => {
    const resolved = cmsStore.resolveUploadedImagePath(req.params.filename);
    if (!resolved) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Content-Type', resolved.mimeType);
    if (resolved.mimeType === 'image/svg+xml') {
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    }
    res.sendFile(resolved.fullPath);
  });

  // Safe Admin API status endpoint (matches Cloudflare Pages Functions GET /api/admin)
  app.get('/api/admin', (_req, res) => {
    res.json({
      ok: true,
      service: 'global-infosoft-admin-api',
      runtime: 'express',
      databaseConfigured: true,
      endpoints: {
        health: 'GET /api/health',
        authStatus: 'GET /api/admin/auth/status',
        login: 'POST /api/admin/auth/login',
      },
    });
  });

  // Mount enterprise admin authentication, MFA, RBAC, user management & audit trail APIs
  app.use('/api/admin', adminSecurityRouter);
  // Mount authoritative CMS persistence APIs (published public read + RBAC-protected admin writes)
  app.use('/api/cms', cmsPublicRouter);
  app.use('/api/admin/cms', cmsAdminRouter);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiReady: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.get('/api/payments/status', (_req, res) => {
    res.json({
      cashfreeConfigured: Boolean(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY),
      payuConfigured: Boolean(process.env.PAYU_MERCHANT_KEY && process.env.PAYU_MERCHANT_SALT),
      paypalConfigured: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
    });
  });

  // Lead-generation enquiry & support ticket endpoints with validation, honeypot spam protection, trusted-IP rate limiting & disk persistence
  const submissionsFile = path.join(dataDir, 'submissions.json');
  const submissionHits = new Map<string, { count: number; resetAt: number }>();

  interface PersistedSubmissions {
    enquiries: Array<{
      referenceId: string;
      name: string;
      contact: string;
      company?: string;
      service: string;
      channel?: string;
      message: string;
      sourcePage?: string;
      receivedAt: string;
    }>;
    tickets: Array<{
      referenceId: string;
      requester: string;
      email: string;
      company?: string;
      system: string;
      urgency: string;
      channel?: string;
      description: string;
      receivedAt: string;
    }>;
  }

  const readSubmissions = (): PersistedSubmissions => {
    try {
      if (fs.existsSync(submissionsFile)) {
        const parsed = JSON.parse(fs.readFileSync(submissionsFile, 'utf8')) as Partial<PersistedSubmissions>;
        return {
          enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
          tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
        };
      }
    } catch {
      // Return empty store if file cannot be read
    }
    return { enquiries: [], tickets: [] };
  };

  const writeSubmissions = (store: PersistedSubmissions): void => {
    try {
      if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
      const tmp = `${submissionsFile}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tmp, submissionsFile);
    } catch (err) {
      console.error('[Submissions] Could not persist submission:', err instanceof Error ? err.message : err);
    }
  };

  const checkRateLimit = (req: express.Request, res: express.Response): boolean => {
    const ip = getTrustedClientIp(req);
    const now = Date.now();
    const bucket = submissionHits.get(ip);
    if (!bucket || now > bucket.resetAt) {
      submissionHits.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
      return true;
    }
    if (bucket.count >= 12) {
      res.status(429).json({
        ok: false,
        error: 'Too many submissions received recently. Please try again in a few minutes.',
      });
      return false;
    }
    bucket.count += 1;
    return true;
  };

  // Authenticated read of persisted enquiries & support tickets (unified from authoritative cmsStore)
  app.get('/api/admin/submissions', requireAdminAuth, (req, res) => {
    const user = req.adminAuth!.user;
    const canViewEnq = userHasPermission(user, 'enquiries.view');
    const canViewTkt = userHasPermission(user, 'tickets.view');

    if (!canViewEnq && !canViewTkt) {
      res.status(403).json({ ok: false, error: 'Permission denied.' });
      return;
    }

    const current = cmsStore.getCurrentStateReadOnly();
    res.json({
      ok: true,
      enquiries: canViewEnq ? current.enquiries : [],
      tickets: canViewTkt ? current.tickets : [],
    });
  });

  app.post('/api/enquiries', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (String(body.website || '').trim().length > 0) {
      res.status(400).json({ ok: false, error: 'Submission rejected.' });
      return;
    }
    if (!checkRateLimit(req, res)) return;

    const name = String(body.name || '').trim().slice(0, 120);
    const contact = String(body.contact || body.email || '').trim().slice(0, 160);
    const company = String(body.company || '').trim().slice(0, 120);
    const service = String(body.service || 'General Enquiry').trim().slice(0, 120);
    const channelRaw = String(body.channel || 'Email').trim();
    const channel: 'Email' | 'WhatsApp' | 'Video Call' =
      channelRaw === 'WhatsApp' || channelRaw === 'Video Call' ? channelRaw : 'Email';
    const message = String(body.message || '').trim().slice(0, 2000);
    const sourcePage = String(body.sourcePage || '').trim().slice(0, 160);

    if (name.length < 2) {
      res.status(400).json({ ok: false, error: 'Please enter your full name.' });
      return;
    }
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const looksLikePhone = /[0-9]{7,}/.test(contact.replace(/[\s()+-]/g, ''));
    if (!looksLikeEmail && !looksLikePhone) {
      res.status(400).json({
        ok: false,
        error: 'Please enter a valid email address or WhatsApp phone number.',
      });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({
        ok: false,
        error: 'Please share a brief description of your project (at least 10 characters).',
      });
      return;
    }

    try {
      const referenceId = `GI-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const { result } = await cmsStore.mutate(
        'enquiries',
        { email: looksLikeEmail ? contact : 'public-visitor', name },
        {
          targetId: referenceId,
          summary: `New enquiry received from ${name} (${service}).`,
          affectsPublic: false,
        },
        (draft) => {
          const entry = {
            id: referenceId,
            contact: name,
            company: company || undefined,
            email: looksLikeEmail ? contact : undefined,
            phone: looksLikeEmail ? undefined : contact,
            interest: service,
            channel,
            status: 'New' as const,
            details: sourcePage ? `[${sourcePage}] ${message}` : message,
            createdAt: new Date().toISOString().slice(0, 10),
          };
          draft.enquiries.unshift(entry);
          return entry;
        }
      );

      // Keep legacy submissions.json mirrored safely for backward compatibility
      const store = readSubmissions();
      store.enquiries.unshift({
        referenceId,
        name,
        contact,
        company: company || undefined,
        service,
        channel,
        message,
        sourcePage,
        receivedAt: new Date().toISOString(),
      });
      if (store.enquiries.length > 500) store.enquiries.length = 500;
      writeSubmissions(store);

      res.status(201).json({ ok: true, referenceId, data: result });
    } catch (err) {
      console.error('[Enquiries]', err instanceof Error ? err.message : err);
      res.status(500).json({ ok: false, error: 'Unable to save your enquiry right now. Please try again.' });
    }
  });

  app.post('/api/tickets', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (String(body.website || '').trim().length > 0) {
      res.status(400).json({ ok: false, error: 'Submission rejected.' });
      return;
    }
    if (!checkRateLimit(req, res)) return;

    const requester = String(body.requester || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 160);
    const company = String(body.company || '').trim().slice(0, 120);
    const system = String(body.system || 'General System').trim().slice(0, 120);
    const urgency = String(body.urgency || 'Normal').trim().slice(0, 80);
    const channelRaw = String(body.channel || 'Email').trim();
    const channel: 'Email' | 'WhatsApp' | 'Video Call' =
      channelRaw === 'WhatsApp' || channelRaw === 'Video Call' ? channelRaw : 'Email';
    const description = String(body.description || '').trim().slice(0, 2000);

    if (requester.length < 2) {
      res.status(400).json({ ok: false, error: 'Please enter your name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }
    if (description.length < 10) {
      res.status(400).json({ ok: false, error: 'Please describe the issue (at least 10 characters).' });
      return;
    }

    try {
      const referenceId = `SUP-${Math.floor(1000 + Math.random() * 9000)}`;
      const ticketId = `#${referenceId}`;
      const { result } = await cmsStore.mutate(
        'tickets',
        { email, name: requester },
        {
          targetId: ticketId,
          summary: `New support ticket ${ticketId} from ${requester} (${system}).`,
          affectsPublic: false,
        },
        (draft) => {
          const ticket = {
            id: ticketId,
            system,
            channel,
            status: 'Open' as const,
            requester,
            company: company || undefined,
            email,
            urgency,
            description,
            createdAt: new Date().toISOString().slice(0, 10),
          };
          draft.tickets.unshift(ticket);
          return ticket;
        }
      );

      const store = readSubmissions();
      store.tickets.unshift({
        referenceId,
        requester,
        email,
        company: company || undefined,
        system,
        urgency,
        channel,
        description,
        receivedAt: new Date().toISOString(),
      });
      if (store.tickets.length > 500) store.tickets.length = 500;
      writeSubmissions(store);

      res.status(201).json({ ok: true, referenceId, data: result });
    } catch (err) {
      console.error('[Tickets]', err instanceof Error ? err.message : err);
      res.status(500).json({ ok: false, error: 'Unable to save your support ticket right now. Please try again.' });
    }
  });

  // 1. AI Content & Blog Writer (protected by Admin Auth + content.ai RBAC)
  app.post('/api/ai/write', requireAdminAuth, requirePermission('content.ai'), async (req, res) => {
    if (!requireApiKey(res)) return;
    const topic = String(req.body?.topic || '').trim().slice(0, 300);
    const kind = String(req.body?.kind || 'blog').trim();
    const language = String(req.body?.language || 'English').trim();
    const tone = String(req.body?.tone || 'Professional').trim();

    if (!topic) {
      res.status(400).json({ error: 'Please enter a topic or prompt.' });
      return;
    }

    try {
      const prompt =
        kind === 'product'
          ? `Write a clear, persuasive software/service description for Global Infosoft about: "${topic}". Language: ${language}. Tone: ${tone}. Include a headline, short summary, and bulleted benefits in clean HTML (<p>, <h3>, <ul>, <li>, <strong>).`
          : kind === 'page'
            ? `Write compelling website hero copy for Global Infosoft about: "${topic}". Language: ${language}. Tone: ${tone}. Keep title crisp (max 9 words), subtitle concise (1-2 sentences), and suggest a strong CTA button label.`
            : `Write a complete, SEO-friendly business blog post for Global Infosoft on the topic: "${topic}". Language: ${language}. Tone: ${tone}. Global Infosoft serves India, USA, Canada, UK (London), and UAE (Dubai). Structure contentHtml using clean semantic tags only (<h2>, <h3>, <p>, <ul>, <li>, <strong>, <blockquote>) with zero script/style/markdown fences.`;

      const interaction = await ai.interactions.create({
        model: MODEL_TEXT,
        input: prompt,
        system_instruction:
          'You are an expert B2B software copywriter and SEO strategist for Global Infosoft. Always return valid JSON matching the requested schema.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              excerpt: { type: 'string' },
              contentHtml: { type: 'string' },
              categoryLabel: { type: 'string' },
              ctaLabel: { type: 'string' },
              slug: { type: 'string' },
              metaTitle: { type: 'string' },
              metaDescription: { type: 'string' },
            },
            required: [
              'title',
              'excerpt',
              'contentHtml',
              'categoryLabel',
              'ctaLabel',
              'slug',
              'metaTitle',
              'metaDescription',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err, 'Could not generate AI content right now.');
    }
  });

  // 2. AI Grammar, Rewrite & Hindi/English Translation (protected)
  app.post('/api/ai/rewrite', requireAdminAuth, requirePermission('content.ai'), async (req, res) => {
    if (!requireApiKey(res)) return;
    const text = String(req.body?.text || '').trim().slice(0, 8000);
    const mode = String(req.body?.mode || 'professional').trim();

    if (!text) {
      res.status(400).json({ error: 'Please enter text to rewrite.' });
      return;
    }

    const modeInstruction: Record<string, string> = {
      professional: 'Rewrite this text to sound polished, clear, confident, and executive-ready.',
      grammar: 'Fix all grammar, spelling, and punctuation mistakes while preserving the exact meaning.',
      shorten: 'Make this text tighter and easier to scan without losing key facts.',
      expand: 'Expand this text slightly with clear business value and natural detail.',
      'to-hindi': 'Translate this text into natural, professional Hindi (Devanagari script).',
      'to-english': 'Translate this text into fluent, natural, professional English.',
    };

    const task = modeInstruction[mode] || modeInstruction.professional;

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_TEXT,
        input: `${task}\n\nKeep existing HTML tags if the input contains HTML. Return only the rewritten text/HTML with no commentary.\n\nInput:\n${text}`,
        system_instruction:
          'You are a senior bilingual (English & Hindi) editor for Global Infosoft. Output strictly the edited text with zero intro or outro labels.',
        store: false,
      });

      res.json({ result: (interaction.output_text || '').trim() });
    } catch (err) {
      handleAiError(res, err, 'Could not rewrite the text right now.');
    }
  });

  // 3. AI SEO Metadata Generator (protected)
  app.post('/api/ai/seo', requireAdminAuth, requirePermission('content.ai'), async (req, res) => {
    if (!requireApiKey(res)) return;
    const title = String(req.body?.title || '').trim().slice(0, 300);
    const content = String(req.body?.content || '').trim().slice(0, 3000);

    if (!title && !content) {
      res.status(400).json({ error: 'Provide a title or content to generate SEO tags.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_TEXT,
        input: `Generate optimal multi-country SEO metadata (India, USA, Canada, UK, UAE) for this Global Infosoft page or blog.\nTitle: ${title}\nContent: ${content}\nRules: metaTitle max 60 chars, metaDescription 125-158 chars, slug lowercase kebab-case.`,
        system_instruction: 'Return clean JSON matching the requested schema.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              metaTitle: { type: 'string' },
              metaDescription: { type: 'string' },
              slug: { type: 'string' },
              keywords: { type: 'string' },
            },
            required: ['metaTitle', 'metaDescription', 'slug', 'keywords'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      res.json(JSON.parse(raw));
    } catch (err) {
      handleAiError(res, err, 'Could not generate SEO metadata right now.');
    }
  });

  // 4. AI SEO Alt-Text Generator (protected)
  app.post('/api/ai/alt-text', requireAdminAuth, requirePermission('content.ai'), async (req, res) => {
    if (!requireApiKey(res)) return;
    const context = String(req.body?.context || '').trim().slice(0, 400);
    const imageDataUrl = String(req.body?.imageDataUrl || '');

    try {
      const match = imageDataUrl.match(
        /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([a-zA-Z0-9+/=]+)$/
      );
      let interaction;
      if (match && match[2].length < 4_000_000) {
        const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
        interaction = await ai.interactions.create({
          model: MODEL_TEXT,
          input: [
            { type: 'image', mime_type: mimeType, data: match[2] },
            {
              type: 'text',
              text: `Write concise, natural SEO alt-text (8-16 words, no quotes, no prefix like "Image of") describing this image for Global Infosoft.${context ? ` Context: ${context}` : ''}`,
            },
          ],
          store: false,
        });
      } else {
        if (!context) {
          res.status(400).json({ error: 'Provide an image or filename context.' });
          return;
        }
        interaction = await ai.interactions.create({
          model: MODEL_TEXT,
          input: `Write concise, natural SEO alt-text (8-16 words, no quotes, no prefix like "Image of") for a Global Infosoft website image named/described as: "${context}".`,
          store: false,
        });
      }

      const alt = (interaction.output_text || '').replace(/^["']|["']$/g, '').trim();
      res.json({ alt });
    } catch (err) {
      handleAiError(res, err, 'Could not generate alt-text right now.');
    }
  });

  // Guarantee unknown /api/* endpoints return genuine JSON 404 (never SPA index.html)
  app.all('/api/*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  // Frontend serving: Vite middleware in dev, dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(import.meta.dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(
      express.static(distDir, {
        maxAge: '365d',
        immutable: true,
        index: false,
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Global Infosoft server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

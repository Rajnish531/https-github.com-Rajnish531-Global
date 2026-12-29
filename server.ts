import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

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
  app.use(express.json({ limit: '6mb' }));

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

  // 1. AI Content & Blog Writer
  app.post('/api/ai/write', async (req, res) => {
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

  // 2. AI Grammar, Rewrite & Hindi/English Translation
  app.post('/api/ai/rewrite', async (req, res) => {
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

  // 3. AI SEO Metadata Generator
  app.post('/api/ai/seo', async (req, res) => {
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

  // 4. AI SEO Alt-Text Generator (supports optional multimodal image upload)
  app.post('/api/ai/alt-text', async (req, res) => {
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
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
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

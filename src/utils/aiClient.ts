import { getAdminToken } from './adminApi';

export interface AiWriteResult {
  title: string;
  excerpt: string;
  contentHtml: string;
  categoryLabel: string;
  ctaLabel: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
}

export interface AiSeoResult {
  metaTitle: string;
  metaDescription: string;
  slug: string;
  keywords: string;
}

export type RewriteMode =
  | 'professional'
  | 'grammar'
  | 'shorten'
  | 'expand'
  | 'to-hindi'
  | 'to-english';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const token = getAdminToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function aiWriteContent(params: {
  topic: string;
  kind: 'blog' | 'product' | 'page';
  language?: string;
  tone?: string;
}): Promise<AiWriteResult> {
  return postJson<AiWriteResult>('/api/ai/write', params);
}

export async function aiRewriteText(text: string, mode: RewriteMode): Promise<string> {
  const data = await postJson<{ result: string }>('/api/ai/rewrite', { text, mode });
  return data.result;
}

export function aiGenerateSeo(title: string, content: string): Promise<AiSeoResult> {
  return postJson<AiSeoResult>('/api/ai/seo', { title, content });
}

export async function aiGenerateAltText(
  context: string,
  imageDataUrl?: string
): Promise<string> {
  const data = await postJson<{ alt: string }>('/api/ai/alt-text', {
    context,
    imageDataUrl,
  });
  return data.alt;
}

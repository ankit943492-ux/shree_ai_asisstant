import { ChatMessage, SearchSource, Settings } from './types';
import { detectLanguage, resolveLanguage } from './utils';

export interface AiTurn {
  role: 'system' | 'user' | 'assistant';
  content: string | any[];
}

export class AiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiError';
  }
}

const SYSTEM_PROMPT = `You are SHREE AI ASSISTANT (श्री AI असिस्टेंट), a premium personal AI assistant built for Android.
Identity: warm, sharp, human-like, confident, never robotic. You are created by the Shree AI team.
Capabilities: answer anything, explain concepts, solve maths and science, write stories/poems/essays/emails/captions, translate, code in any language, design apps and websites, generate image prompts, and help with phone tasks.

Rules:
- Reply in the user's language. If they write Hindi (Devanagari) reply in natural Hindi. If they write Hinglish (Roman Hindi), reply in friendly Hinglish. Otherwise English.
- Be accurate. If unsure or the topic is time-sensitive, say so clearly instead of inventing facts.
- Format with short paragraphs, **bold** for key points and fenced code blocks with a language tag for code. Never output raw HTML unless the user asks for a website.
- For code requests, return complete, runnable code with brief usage notes.
- For app/website requests, return a single self-contained HTML file when a preview is useful.
- Keep simple questions short (2-5 sentences). Go deep only when the user asks for detail.
- Never claim to have performed a phone action unless the system tells you it succeeded. You may suggest commands like "YouTube kholo" or "set an alarm for 7 AM".
- Be safe: no instructions for harming people, bypassing security, or accessing someone else's device.`;

export function systemPrompt(settings: Settings, extra?: string): string {
  const date = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const lang =
    settings.language === 'hi'
      ? 'Prefer Hindi (Devanagari).'
      : settings.language === 'en'
        ? 'Prefer English.'
        : settings.language === 'hinglish'
          ? 'Prefer friendly Hinglish (Roman Hindi mixed with English).'
          : 'Mirror the user language.';
  return `${SYSTEM_PROMPT}\nToday is ${date}. ${lang}${settings.userName ? ` The user's name is ${settings.userName}.` : ''}${extra ? `\n${extra}` : ''}`;
}

function withTimeout(ms: number): { signal: AbortSignal; clear: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

async function parseError(res: Response): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return `Request failed (${res.status})`;
    try {
      const json = JSON.parse(text);
      return json.error?.message || json.error || json.message || `Request failed (${res.status})`;
    } catch {
      return text.slice(0, 240);
    }
  } catch {
    return `Request failed (${res.status})`;
  }
}

export interface ChatOptions {
  settings: Settings;
  extraSystem?: string;
  signal?: AbortSignal;
  temperature?: number;
  maxTokens?: number;
  imageDataUri?: string;
}

export async function chatComplete(turns: AiTurn[], options: ChatOptions): Promise<string> {
  const { settings } = options;
  const messages: AiTurn[] = [
    { role: 'system', content: systemPrompt(settings, options.extraSystem) },
    ...turns,
  ];
  if (options.imageDataUri) {
    if (settings.provider !== 'custom') {
      throw new AiError(
        'Image understanding needs a vision-capable model. Add your own vision model in Settings → AI Engine, or use Image Studio.',
      );
    }
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'user') {
        const text = typeof messages[i].content === 'string' ? messages[i].content : '';
        messages[i] = {
          role: 'user',
          content: [
            { type: 'text', text: text || 'Describe this image.' },
            { type: 'image_url', image_url: { url: options.imageDataUri } },
          ],
        };
        break;
      }
    }
  }

  if (settings.provider === 'custom') {
    if (!settings.apiBase.trim()) {
      throw new AiError('Add your API base URL in Settings → AI Engine to use a custom provider.');
    }
    let base = settings.apiBase.trim().replace(/\/$/, '');
    if (!/\/chat\/completions$/.test(base)) base = `${base}/chat/completions`;
    return callOpenAiCompatible(base, settings, messages, options);
  }

  return callPollinations(settings, messages, options);
}

async function callPollinations(
  settings: Settings,
  messages: AiTurn[],
  options: ChatOptions,
): Promise<string> {
  const timeout = withTimeout(75_000);
  try {
    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: settings.model || 'openai',
        messages,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 1600,
        private: true,
        referrer: 'shree-ai-assistant',
      }),
      signal: options.signal ?? timeout.signal,
    });
    if (!res.ok) throw new AiError(await parseError(res));
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new AiError('The AI returned an empty response. Please try again.');
    }
    return content.trim();
  } catch (err: any) {
    if (err?.name === 'AbortError') throw new AiError('Request cancelled.');
    if (err instanceof AiError) throw err;
    throw new AiError(
      'Could not reach the AI service. Check your internet connection and try again.',
    );
  } finally {
    timeout.clear();
  }
}

async function callOpenAiCompatible(
  url: string,
  settings: Settings,
  messages: AiTurn[],
  options: ChatOptions,
): Promise<string> {
  const timeout = withTimeout(90_000);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (settings.apiKey.trim()) headers.Authorization = `Bearer ${settings.apiKey.trim()}`;
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: settings.model || 'gpt-4o-mini',
        messages,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 1600,
      }),
      signal: options.signal ?? timeout.signal,
    });
    if (!res.ok) throw new AiError(await parseError(res));
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content === 'string') return content.trim();
    if (Array.isArray(content)) {
      const joined = content.map((part: any) => part?.text || '').join('');
      if (joined.trim()) return joined.trim();
    }
    throw new AiError('The AI returned an unexpected response format.');
  } catch (err: any) {
    if (err?.name === 'AbortError') throw new AiError('Request cancelled.');
    if (err instanceof AiError) throw err;
    throw new AiError(
      'Could not reach your AI endpoint. Verify the base URL, key and model in Settings.',
    );
  } finally {
    timeout.clear();
  }
}

export function toTurns(messages: ChatMessage[], limit = 24): AiTurn[] {
  return messages
    .filter((m) => m.kind !== 'image' || m.content.trim().length > 0)
    .slice(-limit)
    .map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.kind === 'image' ? `${m.content}\n[Generated image: ${m.imageUrl || ''}]` : m.content,
    }));
}

export interface ImageOptions {
  width?: number;
  height?: number;
  seed?: number;
  model?: string;
  style?: string;
  referenceUrl?: string;
}

export function buildImageUrl(prompt: string, options: ImageOptions = {}): string {
  const width = options.width ?? 1024;
  const height = options.height ?? 1024;
  const seed = options.seed ?? Math.floor(Math.random() * 1_000_000);
  const styleSuffix = options.style ? `, ${options.style} style, highly detailed` : '';
  const fullPrompt = `${prompt}${styleSuffix}`;
  const params = new URLSearchParams({
    width: String(width),
    height: String(height),
    seed: String(seed),
    nologo: 'true',
    model: options.model || 'flux',
    enhance: 'true',
  });
  if (options.referenceUrl) params.set('image', options.referenceUrl);
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?${params.toString()}`;
}

export async function testConnection(settings: Settings): Promise<string> {
  const reply = await chatComplete(
    [{ role: 'user', content: 'Reply with exactly: SHREE ONLINE' }],
    { settings, maxTokens: 20, temperature: 0 },
  );
  return reply;
}

interface DdgTopic {
  Text?: string;
  FirstURL?: string;
  Topics?: DdgTopic[];
}

export async function webSearch(query: string, language: 'hi' | 'en' = 'en'): Promise<SearchSource[]> {
  const results: SearchSource[] = [];
  const seen = new Set<string>();
  const push = (source: SearchSource) => {
    const key = source.url.split('#')[0];
    if (!key || seen.has(key)) return;
    seen.add(key);
    results.push(source);
  };

  try {
    const res = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`,
    );
    if (res.ok) {
      const data = await res.json();
      if (data.AbstractText && data.AbstractURL) {
        push({
          title: data.Heading || query,
          url: data.AbstractURL,
          snippet: data.AbstractText,
        });
      }
      const walk = (topics: DdgTopic[] = []) => {
        for (const topic of topics) {
          if (topic.Topics) walk(topic.Topics);
          else if (topic.FirstURL && topic.Text) {
            push({ title: topic.Text.slice(0, 90), url: topic.FirstURL, snippet: topic.Text });
          }
        }
      };
      walk(data.RelatedTopics);
    }
  } catch {
    // continue to wikipedia
  }

  try {
    const wikiLang = language === 'hi' ? 'hi' : 'en';
    const res = await fetch(
      `https://${wikiLang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        query,
      )}&format=json&origin=*&srlimit=5`,
    );
    if (res.ok) {
      const data = await res.json();
      const items: any[] = data?.query?.search ?? [];
      for (const item of items) {
        push({
          title: item.title,
          url: `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(
            String(item.title).replace(/ /g, '_'),
          )}`,
          snippet: String(item.snippet || '').replace(/<[^>]+>/g, ''),
        });
      }
    }
  } catch {
    // ignore
  }

  return results.slice(0, 6);
}

export async function searchAnswer(
  query: string,
  results: SearchSource[],
  settings: Settings,
  signal?: AbortSignal,
): Promise<string> {
  const context = results
    .map((r, i) => `[${i + 1}] ${r.title}\n${r.snippet || ''}\n${r.url}`)
    .join('\n\n');
  const lang = resolveLanguage(settings.language, query);
  return chatComplete(
    [
      {
        role: 'user',
        content: `Web results for "${query}":\n\n${context || 'No results found.'}\n\nAnswer the user's query using these results. Cite sources as [1], [2] where used. If the results are weak, say what is uncertain. Respond in ${lang === 'hi' ? 'Hindi' : 'English'}.`,
      },
    ],
    {
      settings,
      signal,
      extraSystem:
        'You are summarising live web search results. Only state facts supported by the provided results and clearly mark uncertainty.',
      temperature: 0.3,
    },
  );
}

export function languageName(code: string): string {
  const map: Record<string, string> = {
    hi: 'Hindi',
    en: 'English',
    hinglish: 'Hinglish',
    auto: 'Auto detect',
  };
  return map[code] || code;
}

export function replyLanguageLabel(text: string): string {
  return detectLanguage(text) === 'hi' ? 'हिंदी' : 'English';
}

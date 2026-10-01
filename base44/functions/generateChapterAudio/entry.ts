import { secrets } from "base44:runtime";
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const MAX_INPUT = 30000;
const MAX_CHUNK = 3800;
const MODEL = 'gpt-4o-mini-tts';
const VOICE = 'cedar';

function splitText(text: string) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= MAX_CHUNK) return [clean];

  const chunks: string[] = [];
  let rest = clean;
  while (rest.length > MAX_CHUNK) {
    let cut = rest.lastIndexOf('. ', MAX_CHUNK);
    if (cut < MAX_CHUNK * 0.55) cut = rest.lastIndexOf('; ', MAX_CHUNK);
    if (cut < MAX_CHUNK * 0.55) cut = rest.lastIndexOf(', ', MAX_CHUNK);
    if (cut < MAX_CHUNK * 0.55) cut = rest.lastIndexOf(' ', MAX_CHUNK);
    if (cut < 1) cut = MAX_CHUNK;
    else cut += 1;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

function bytesToBase64(bytes: Uint8Array) {
  let out = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    out += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(out);
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user?.id) return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 });

    const apiKey = secrets.get('OPENAI_API_KEY');
    if (!apiKey) {
      return Response.json({ ok: false, error: 'tts_not_configured' }, { status: 503 });
    }

    const body = await req.json().catch(() => ({}));
    const chapterRef = typeof body?.chapter_ref === 'string' ? body.chapter_ref.trim() : '';
    const text = typeof body?.text === 'string' ? body.text.trim() : '';

    if (!chapterRef || !text) {
      return Response.json({ ok: false, error: 'chapter_ref_and_text_required' }, { status: 400 });
    }
    if (text.length > MAX_INPUT) {
      return Response.json({ ok: false, error: 'chapter_too_long' }, { status: 413 });
    }

    const parts = splitText(text);
    const audioParts: Uint8Array[] = [];
    let total = 0;

    for (const part of parts) {
      const response = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: MODEL,
          voice: VOICE,
          input: part,
          response_format: 'mp3',
          instructions: 'Read this Bible passage clearly, steadily, and reverently. Read exactly the supplied words. Do not add commentary, headings, or introductions.',
        }),
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        console.error('[generateChapterAudio] provider error', response.status, detail.slice(0, 300));
        return Response.json({ ok: false, error: 'tts_provider_error' }, { status: 502 });
      }

      const bytes = new Uint8Array(await response.arrayBuffer());
      audioParts.push(bytes);
      total += bytes.length;
    }

    const merged = new Uint8Array(total);
    let offset = 0;
    for (const part of audioParts) {
      merged.set(part, offset);
      offset += part.length;
    }

    return Response.json({
      ok: true,
      chapter_ref: chapterRef,
      mime_type: 'audio/mpeg',
      audio_base64: bytesToBase64(merged),
      ai_generated: true,
      model: MODEL,
      voice: VOICE,
    });
  } catch (error) {
    console.error('[generateChapterAudio] failed', error instanceof Error ? error.message : String(error));
    return Response.json({ ok: false, error: 'audio_generation_failed' }, { status: 500 });
  }
}

import { secrets } from "base44:runtime";
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const MAX_INPUT = 30000;
const MAX_CHUNK = 3600;
const MODEL = 'gpt-4o-mini-tts';
const VOICE = 'cedar';
const SAMPLE_RATE = 24000;
const BYTES_PER_SAMPLE = 2;

function bytesToBase64(bytes: Uint8Array) {
  let out = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    out += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(out);
}

function writeAscii(view: DataView, offset: number, value: string) {
  for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
}

function pcmToWav(pcm: Uint8Array) {
  const headerSize = 44;
  const wav = new Uint8Array(headerSize + pcm.length);
  const view = new DataView(wav.buffer);
  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcm.length, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * BYTES_PER_SAMPLE, true);
  view.setUint16(32, BYTES_PER_SAMPLE, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, pcm.length, true);
  wav.set(pcm, headerSize);
  return wav;
}

function normalizeVerses(input: unknown) {
  if (!Array.isArray(input)) return [];
  return input
    .map((v) => ({
      n: Number((v as any)?.n),
      text: typeof (v as any)?.text === 'string' ? (v as any).text.replace(/\s+/g, ' ').trim() : '',
    }))
    .filter((v) => Number.isFinite(v.n) && v.text);
}

function makeChunks(verses: Array<{ n: number; text: string }>) {
  const chunks: Array<{ verses: Array<{ n: number; text: string }>; text: string }> = [];
  let current: Array<{ n: number; text: string }> = [];
  let length = 0;

  const flush = () => {
    if (!current.length) return;
    chunks.push({ verses: current, text: current.map((v) => v.text).join(' ') });
    current = [];
    length = 0;
  };

  for (const verse of verses) {
    const nextLength = length + verse.text.length + (current.length ? 1 : 0);
    if (current.length && nextLength > MAX_CHUNK) flush();
    current.push(verse);
    length += verse.text.length + (current.length > 1 ? 1 : 0);
  }
  flush();
  return chunks;
}

async function generatePcm(apiKey: string, text: string) {
  const response = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      voice: VOICE,
      input: text,
      response_format: 'pcm',
      instructions: 'Read this Bible passage clearly, steadily, and reverently. Read exactly the supplied words. Do not add commentary, headings, or introductions.',
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('[generateChapterAudio] provider error', response.status, detail.slice(0, 300));
    throw new Error('tts_provider_error');
  }
  return new Uint8Array(await response.arrayBuffer());
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user?.id) return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 });

    const apiKey = secrets.get('OPENAI_API_KEY');
    if (!apiKey) return Response.json({ ok: false, error: 'tts_not_configured' }, { status: 503 });

    const body = await req.json().catch(() => ({}));
    const chapterRef = typeof body?.chapter_ref === 'string' ? body.chapter_ref.trim() : '';
    const verses = normalizeVerses(body?.verses);
    const totalInput = verses.reduce((sum, v) => sum + v.text.length, 0);

    if (!chapterRef || !verses.length) {
      return Response.json({ ok: false, error: 'chapter_ref_and_verses_required' }, { status: 400 });
    }
    if (totalInput > MAX_INPUT) {
      return Response.json({ ok: false, error: 'chapter_too_long' }, { status: 413 });
    }

    const chunks = makeChunks(verses);
    const pcmParts: Uint8Array[] = [];
    const cues: Array<{ verse: number; start: number }> = [];
    let totalPcmBytes = 0;
    let elapsed = 0;

    for (const chunk of chunks) {
      const pcm = await generatePcm(apiKey, chunk.text);
      pcmParts.push(pcm);

      const duration = pcm.length / (SAMPLE_RATE * BYTES_PER_SAMPLE);
      const weightTotal = chunk.verses.reduce((sum, v) => sum + Math.max(1, v.text.length), 0);
      let local = 0;
      for (const verse of chunk.verses) {
        cues.push({ verse: verse.n, start: Number((elapsed + local).toFixed(3)) });
        local += duration * (Math.max(1, verse.text.length) / weightTotal);
      }

      elapsed += duration;
      totalPcmBytes += pcm.length;
    }

    const merged = new Uint8Array(totalPcmBytes);
    let offset = 0;
    for (const pcm of pcmParts) {
      merged.set(pcm, offset);
      offset += pcm.length;
    }

    const wav = pcmToWav(merged);
    return Response.json({
      ok: true,
      chapter_ref: chapterRef,
      mime_type: 'audio/wav',
      audio_base64: bytesToBase64(wav),
      cues,
      duration_seconds: Number(elapsed.toFixed(3)),
      ai_generated: true,
      model: MODEL,
      voice: VOICE,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[generateChapterAudio] failed', message);
    const status = message === 'tts_provider_error' ? 502 : 500;
    return Response.json({ ok: false, error: message === 'tts_provider_error' ? message : 'audio_generation_failed' }, { status });
  }
}

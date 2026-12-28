import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const ALLOWED_VOICES = new Set(['Charon', 'Kore', 'Zephyr', 'Puck', 'Fenrir']);
const MAX_TEXT_LENGTH = 1500;
const MAX_CACHE_ENTRIES = 64;

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsCache = new Map<string, string>();

function setCache(key: string, base64Audio: string): void {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, base64Audio);
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return NextResponse.json(
      {
        error:
          'Layanan suara merdu belum terkonfigurasi (GEMINI_API_KEY belum tersedia di server). Gunakan tombol Suara Perangkat sementara waktu.',
      },
      { status: 503 }
    );
  }

  let body: { text?: unknown; voice?: unknown; mode?: unknown };
  try {
    body = (await req.json()) as { text?: unknown; voice?: unknown; mode?: unknown };
  } catch {
    return NextResponse.json({ error: 'Format permintaan tidak valid.' }, { status: 400 });
  }

  const rawText = typeof body.text === 'string' ? body.text.trim() : '';
  if (!rawText) {
    return NextResponse.json({ error: 'Teks bacaan tidak boleh kosong.' }, { status: 400 });
  }
  if (rawText.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `Teks bacaan terlalu panjang (maksimal ${MAX_TEXT_LENGTH} karakter).` },
      { status: 400 }
    );
  }

  const requestedVoice = typeof body.voice === 'string' ? body.voice : 'Charon';
  const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Charon';
  const mode = body.mode === 'translation' ? 'translation' : 'arabic';

  const language = mode === 'arabic' ? 'ar-XA' : 'id-ID';
  const style =
    mode === 'arabic'
      ? 'Melodious, serene, reverent, slow-paced Islamic recitation with gentle pauses and clear tajwid pronunciation'
      : 'Calm, warm, reverent Indonesian narration spoken gently with clear pauses';

  const cacheKey = `${mode}:${voice}:${rawText}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return NextResponse.json({
      mimeType: 'audio/wav',
      audioBase64: cached,
      voice,
      cached: true,
    });
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: rawText,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language,
            voice,
          },
        ],
      },
      store: false,
    });

    const outputAudio = (interaction as unknown as { output_audio?: { data?: string; mime_type?: string } }).output_audio;
    const base64Audio = outputAudio?.data;
    if (!base64Audio || typeof base64Audio !== 'string') {
      return NextResponse.json(
        { error: 'Respons audio dari layanan TTS kosong. Silakan coba lagi.' },
        { status: 502 }
      );
    }

    setCache(cacheKey, base64Audio);

    return NextResponse.json({
      mimeType: outputAudio?.mime_type || 'audio/wav',
      audioBase64: base64Audio,
      voice,
      cached: false,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghasilkan audio bacaan.';
    console.error('[/api/tts] TTS error:', message);
    return NextResponse.json(
      {
        error: `Audio server tidak dapat diproses saat ini (${message.slice(0, 140)}). Anda dapat mencoba kembali atau menggunakan Suara Perangkat.`,
      },
      { status: 502 }
    );
  }
}

import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const DEFAULT_STYLE =
  'Warm, cheerful, gentle young female teacher talking clearly to a 7-year-old girl. Natural human voice, friendly smile, clear pronunciation, never robotic.';

const MAX_CACHE_ENTRIES = 120;
const wavCache = new Map<string, Buffer>();
const pcmCache = new Map<string, Buffer>();

function getLru(map: Map<string, Buffer>, key: string): Buffer | undefined {
  const hit = map.get(key);
  if (!hit) return undefined;
  map.delete(key);
  map.set(key, hit);
  return hit;
}

function setLru(map: Map<string, Buffer>, key: string, buf: Buffer): void {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey) map.delete(oldestKey);
  }
  map.set(key, buf);
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseTtsPayload(body: Record<string, unknown> | undefined) {
  const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
  const text = rawText.slice(0, 2200);
  const style =
    typeof body?.style === 'string' && body.style.trim()
      ? body.style.trim().slice(0, 400)
      : DEFAULT_STYLE;
  const requestedVoice =
    typeof body?.voiceName === 'string' ? body.voiceName.trim() : 'Kore';
  const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
  return { text, style, voiceName, cacheKey: `${voiceName}::${style}::${text}` };
}

async function generateNaturalWav(
  ai: GoogleGenAI,
  text: string,
  style: string,
  voiceName: string
): Promise<Buffer> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('TTS response did not contain audio data.');
      }
      return Buffer.from(base64Audio, 'base64');
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 300));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('TTS generation failed');
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Low-latency streaming PCM endpoint (24kHz, mono, 16-bit signed LE raw PCM)
  app.post('/api/tts-stream', async (req, res) => {
    const { text, style, voiceName, cacheKey } = parseTtsPayload(req.body);
    if (!text) {
      res.status(400).json({ error: 'Missing text for speech synthesis.' });
      return;
    }

    const cachedPcm = getLru(pcmCache, cacheKey);
    if (cachedPcm) {
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('X-Audio-Format', 'pcm-s16le-24000');
      res.setHeader('X-TTS-Cache', 'HIT');
      res.end(cachedPcm);
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    try {
      const responseStream = await ai.models.generateContentStream({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: { style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('X-Audio-Format', 'pcm-s16le-24000');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-TTS-Cache', 'MISS');
      res.flushHeaders();

      const chunks: Buffer[] = [];
      let clientClosed = false;
      req.on('close', () => {
        clientClosed = true;
      });

      for await (const chunk of responseStream) {
        const data = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (data) {
          const buf = Buffer.from(data, 'base64');
          chunks.push(buf);
          if (!clientClosed && !res.writableEnded) {
            res.write(buf);
          }
        }
      }

      if (chunks.length > 0) {
        setLru(pcmCache, cacheKey, Buffer.concat(chunks));
      }

      if (!res.writableEnded) {
        res.end();
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Streaming TTS generation failed.';
      console.error('[/api/tts-stream] Error:', message);
      if (!res.headersSent) {
        res.status(502).json({ error: message });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Unary WAV endpoint (also mirrored by /api/tts.ts on Vercel)
  app.post('/api/tts', async (req, res) => {
    try {
      const { text, style, voiceName, cacheKey } = parseTtsPayload(req.body);
      if (!text) {
        res.status(400).json({ error: 'Missing text for speech synthesis.' });
        return;
      }

      const cached = getLru(wavCache, cacheKey);
      if (cached) {
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('X-TTS-Cache', 'HIT');
        res.send(cached);
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const wavBuffer = await generateNaturalWav(ai, text, style, voiceName);
      setLru(wavCache, cacheKey, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-TTS-Cache', 'MISS');
      res.send(wavBuffer);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to generate speech audio.';
      console.error('[/api/tts] Error:', message);
      res.status(502).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    if (hmrDisabled) {
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) {
  return url;
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Warrior iReady Games server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

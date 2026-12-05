import { GoogleGenAI } from '@google/genai';

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const DEFAULT_STYLE =
  'Warm, cheerful, gentle young female storybook teacher explaining clearly to a 7-year-old girl. Natural human conversational tone, smiling voice, clear articulation on word pieces, gentle natural pauses, never robotic.';

interface VercelReq {
  method?: string;
  body?: { text?: unknown; style?: unknown; voiceName?: unknown };
}

interface VercelRes {
  status: (code: number) => VercelRes;
  setHeader: (name: string, value: string) => void;
  json: (data: unknown) => void;
  send: (body: Buffer | string) => void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!rawText) {
    res.status(400).json({ error: 'Missing text for speech synthesis.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured.' });
    return;
  }

  const text = rawText.slice(0, 2200);
  const style =
    typeof req.body?.style === 'string' && req.body.style.trim()
      ? req.body.style.trim().slice(0, 400)
      : DEFAULT_STYLE;
  const requestedVoice =
    typeof req.body?.voiceName === 'string' ? req.body.voiceName.trim() : 'Kore';
  const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';

  try {
    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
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

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      res.status(502).json({ error: 'No audio returned from TTS model.' });
      return;
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.status(200).send(wavBuffer);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to generate speech audio.';
    res.status(502).json({ error: message });
  }
}

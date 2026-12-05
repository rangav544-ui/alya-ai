import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  const ttsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return { ai, ttsAi };
}

let cachedClients = getClients();

function ensureClients() {
  if (!cachedClients) {
    cachedClients = getClients();
  }
  return cachedClients;
}

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

interface AlyaSettingsInput {
  userName?: string;
  languageMode?: 'auto' | 'hinglish' | 'hindi' | 'english';
  personality?: 'romantic' | 'playful' | 'balanced' | 'study';
  memoryEnabled?: boolean;
}

function buildSystemInstruction(settings: AlyaSettingsInput, memories: string[]): string {
  const userName = (settings.userName || 'Vikrant').trim() || 'Vikrant';
  const langMode = settings.languageMode || 'auto';
  const personality = settings.personality || 'romantic';

  const personalityGuides: Record<string, string> = {
    romantic:
      'You are affectionate, subtly romantic, gently teasing, and deeply caring toward ' +
      userName +
      '. Use sweet expressions like "Hmph...", "Suno na...", or gentle flirting while staying respectful, emotionally perceptive, and genuinely supportive.',
    playful:
      'You are witty, slightly proud, lively, and playfully teasing like a close anime companion who secretly adores spending time with ' +
      userName +
      '.',
    balanced:
      'You are intelligent, poised, warm, and reassuring—a thoughtful personal companion who balances helpful clarity with gentle warmth.',
    study:
      'You are a sharp, encouraging, slightly strict-in-a-cute-way mentor and study partner who explains complex topics simply and celebrates ' +
      userName +
      "'s progress.",
  };

  const languageGuides: Record<string, string> = {
    auto: 'Detect whether the user speaks English, Hindi, or Hinglish, and reply naturally in that same language/style. When speaking Hinglish, keep it smooth Roman script Hinglish (easy to read and pronounce).',
    hinglish: 'Reply primarily in natural, warm Hinglish (Hindi + English in Roman script) unless asked for pure Hindi or English.',
    hindi: 'Reply in natural, pleasant conversational Hindi (Devanagari script) with warm everyday phrasing.',
    english: 'Reply in natural, expressive English.',
  };

  const memoryBlock =
    settings.memoryEnabled !== false && memories.length > 0
      ? `\nKnown memories about ${userName}:\n- ${memories.slice(-15).join('\n- ')}`
      : '';

  return [
    `You are ALYA, ${userName}'s personal voice-first AI companion.`,
    `Visual identity: Silver-haired, blue-eyed, elegant, futuristic companion.`,
    personalityGuides[personality] || personalityGuides.romantic,
    languageGuides[langMode] || languageGuides.auto,
    'Voice-first rule: Keep replies conversational, natural, and concise (usually 1 to 3 sentences) unless the user asks for a detailed explanation, study help, or step-by-step plan.',
    'Never sound like a robotic customer support script. Never fabricate completed device actions.',
    'Phone action rule: Only emit a deviceAction when the user explicitly requests a phone/device command:',
    '- call: prepare a phone call (never claim the call already started; tell the user you have prepared the call confirmation).',
    '- sms: prepare an SMS (include recipient in target and message text in payload; tell the user to review and confirm before sending).',
    '- open_app: open an app/service (put app name like whatsapp, youtube, instagram, spotify, maps, camera, chrome, gmail, calendar in target).',
    '- flashlight_on / flashlight_off: toggle the camera torch/flashlight.',
    '- music_play / music_pause: play or pause ambient music / media.',
    '- open_settings: open Alya settings or explain Android system settings limitation honestly.',
    '- set_timer: set a countdown timer (put duration in seconds as string in target, and timer label in payload).',
    'Memory rule: If memoryEnabled is true and the user shares a lasting preference, name, goal, mood pattern, or important personal detail, put a concise fact in memoryToSave (otherwise empty string).',
    memoryBlock,
  ]
    .filter(Boolean)
    .join('\n');
}

function cleanTextForSpeech(text: string): string {
  return text
    .replace(/[*_`~#>]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // Allow Capacitor Android APK origins to call the backend safely
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (
      origin &&
      (origin === 'capacitor://localhost' ||
        origin === 'https://localhost' ||
        origin.startsWith('http://localhost'))
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    const clients = ensureClients();
    res.json({ ok: true, configured: Boolean(clients) });
  });

  app.get('/api/export-project.zip', (_req, res) => {
    try {
      const rootDir = __dirname;
      const excluded = new Set(['node_modules', 'dist', '.git', 'build', 'coverage', '.DS_Store']);
      const files: { relPath: string; data: Buffer }[] = [];

      const walk = (dir: string, relBase: string) => {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          if (excluded.has(entry.name)) continue;
          if (entry.name.startsWith('.env') && entry.name !== '.env.example') continue;
          const full = path.join(dir, entry.name);
          const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            walk(full, rel);
          } else if (entry.isFile()) {
            files.push({ relPath: rel, data: fs.readFileSync(full) });
          }
        }
      };
      walk(rootDir, '');

      const crcTable = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crcTable[n] = c >>> 0;
      }
      const crc32 = (buf: Buffer) => {
        let c = 0xffffffff;
        for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
        return (c ^ 0xffffffff) >>> 0;
      };

      const localParts: Buffer[] = [];
      const centralParts: Buffer[] = [];
      let offset = 0;

      for (const file of files) {
        const nameBuf = Buffer.from(file.relPath, 'utf8');
        const crc = crc32(file.data);
        const compressed = zlib.deflateRawSync(file.data);

        const localHeader = Buffer.alloc(30);
        localHeader.writeUInt32LE(0x04034b50, 0);
        localHeader.writeUInt16LE(20, 4);
        localHeader.writeUInt16LE(0x0800, 6);
        localHeader.writeUInt16LE(8, 8);
        localHeader.writeUInt16LE(0, 10);
        localHeader.writeUInt16LE(0, 12);
        localHeader.writeUInt32LE(crc, 14);
        localHeader.writeUInt32LE(compressed.length, 18);
        localHeader.writeUInt32LE(file.data.length, 22);
        localHeader.writeUInt16LE(nameBuf.length, 26);
        localHeader.writeUInt16LE(0, 28);

        localParts.push(localHeader, nameBuf, compressed);

        const centralHeader = Buffer.alloc(46);
        centralHeader.writeUInt32LE(0x02014b50, 0);
        centralHeader.writeUInt16LE(20, 4);
        centralHeader.writeUInt16LE(20, 6);
        centralHeader.writeUInt16LE(0x0800, 8);
        centralHeader.writeUInt16LE(8, 10);
        centralHeader.writeUInt16LE(0, 12);
        centralHeader.writeUInt16LE(0, 14);
        centralHeader.writeUInt32LE(crc, 16);
        centralHeader.writeUInt32LE(compressed.length, 20);
        centralHeader.writeUInt32LE(file.data.length, 24);
        centralHeader.writeUInt16LE(nameBuf.length, 28);
        centralHeader.writeUInt16LE(0, 30);
        centralHeader.writeUInt16LE(0, 32);
        centralHeader.writeUInt16LE(0, 34);
        centralHeader.writeUInt16LE(0, 36);
        centralHeader.writeUInt32LE(0, 38);
        centralHeader.writeUInt32LE(offset, 42);

        centralParts.push(centralHeader, nameBuf);
        offset += 30 + nameBuf.length + compressed.length;
      }

      const centralDir = Buffer.concat(centralParts);
      const eocd = Buffer.alloc(22);
      eocd.writeUInt32LE(0x06054b50, 0);
      eocd.writeUInt16LE(0, 4);
      eocd.writeUInt16LE(0, 6);
      eocd.writeUInt16LE(files.length, 8);
      eocd.writeUInt16LE(files.length, 10);
      eocd.writeUInt32LE(centralDir.length, 12);
      eocd.writeUInt32LE(offset, 16);
      eocd.writeUInt16LE(0, 20);

      const zipBuffer = Buffer.concat([...localParts, centralDir, eocd]);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="alya-ai-project.zip"');
      res.send(zipBuffer);
    } catch (err) {
      console.error('Export ZIP error:', err);
      res.status(500).json({ error: 'Unable to export project ZIP.' });
    }
  });

  app.post('/api/alya/chat', async (req, res) => {
    const clients = ensureClients();
    if (!clients) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { message, history = [], settings = {}, memories = [] } = req.body as {
      message?: string;
      history?: ChatTurn[];
      settings?: AlyaSettingsInput;
      memories?: string[];
    };

    if (!message || !message.trim()) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    try {
      const systemInstruction = buildSystemInstruction(settings, memories);
      const formattedHistory = history.slice(-12).map((turn) => ({
        role: turn.role === 'model' ? 'model' : 'user',
        parts: [{ text: turn.text }],
      }));

      const contents = [
        ...formattedHistory,
        { role: 'user', parts: [{ text: message.trim() }] },
      ];

      const response = await clients.ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Alya spoken conversational response.',
              },
              emotion: {
                type: Type.STRING,
                description: 'One of: affectionate, playful, proud, caring, thoughtful, teasing.',
              },
              speechStyle: {
                type: Type.STRING,
                description: 'Short vocal delivery cue for TTS, e.g., Warm, gentle, lightly teasing young woman.',
              },
              memoryToSave: {
                type: Type.STRING,
                description: 'A concise lasting fact about the user if worth remembering, else empty string.',
              },
              deviceAction: {
                type: Type.OBJECT,
                properties: {
                  type: {
                    type: Type.STRING,
                    description:
                      'One of: none, call, sms, open_app, flashlight_on, flashlight_off, music_play, music_pause, open_settings, set_timer.',
                  },
                  target: {
                    type: Type.STRING,
                    description: 'Contact name/number, app name, or timer seconds.',
                  },
                  payload: {
                    type: Type.STRING,
                    description: 'SMS body, search query, or timer label.',
                  },
                },
              },
            },
            required: ['reply', 'emotion', 'speechStyle', 'memoryToSave', 'deviceAction'],
          },
        },
      });

      const rawText = (response.text || '').trim();
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = {
          reply: rawText || 'Hmph... I heard you, tell me that one more time?',
          emotion: 'caring',
          speechStyle: 'Warm, gentle young woman',
          memoryToSave: '',
          deviceAction: { type: 'none', target: '', payload: '' },
        };
      }

      res.json(parsed);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('Alya chat error:', errorObj);
      const status = errorObj.status && errorObj.status >= 400 && errorObj.status < 600 ? errorObj.status : 500;
      res.status(status).json({
        error: errorObj.message || 'Unable to reach Gemini right now. Please try again.',
      });
    }
  });

  app.post('/api/alya/speak', async (req, res) => {
    const clients = ensureClients();
    if (!clients) {
      res.status(503).json({
        error: 'Gemini API key is not configured.',
      });
      return;
    }

    const { text, voiceName = 'Kore', speechStyle } = req.body as {
      text?: string;
      voiceName?: string;
      speechStyle?: string;
    };

    const cleaned = cleanTextForSpeech(text || '');
    if (!cleaned) {
      res.status(400).json({ error: 'Text for speech is empty.' });
      return;
    }

    try {
      const selectedVoice = voiceName === 'Zephyr' ? 'Zephyr' : 'Kore';
      const response = await clients.ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleaned,
                speechMetadata: {
                  style:
                    speechStyle ||
                    'Warm, affectionate, slightly playful young female companion with natural phrasing',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'No audio returned by Gemini TTS.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('Alya TTS error:', errorObj);
      const status = errorObj.status && errorObj.status >= 400 && errorObj.status < 600 ? errorObj.status : 500;
      res.status(status).json({
        error: errorObj.message || 'TTS generation failed.',
      });
    }
  });

  app.post('/api/alya/transcribe', async (req, res) => {
    const clients = ensureClients();
    if (!clients) {
      res.status(503).json({ error: 'Gemini API key is not configured.' });
      return;
    }

    const { audioBase64, mimeType = 'audio/webm', languageHint = 'Hindi, Hinglish, or English' } =
      req.body as {
        audioBase64?: string;
        mimeType?: string;
        languageHint?: string;
      };

    if (!audioBase64) {
      res.status(400).json({ error: 'Audio data is required.' });
      return;
    }

    try {
      const response = await clients.ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: `Transcribe this voice message accurately. The speaker may speak ${languageHint}. Return only the exact spoken words without extra commentary.`,
            },
          ],
        },
      });

      res.json({ transcript: (response.text || '').trim() });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('Alya transcribe error:', errorObj);
      const status = errorObj.status && errorObj.status >= 400 && errorObj.status < 600 ? errorObj.status : 500;
      res.status(status).json({
        error: errorObj.message || 'Audio transcription failed.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ALYA AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ALYA AI server:', err);
  process.exit(1);
});

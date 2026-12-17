import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { GoogleGenAI } from '@google/genai';
import { encodeWavBufferToMp3 } from './server/mp3Encoder.ts';
import { isFfmpegAvailable, masterVoiceMp3 } from './server/audioMastering.ts';
import {
  escapeXmlForSsml,
  formatProsodyPitch,
  formatProsodyRate,
  prepareParagraphsForSpeech,
  prepareTextForNaturalSpeech,
  splitTextIntoChunks,
} from './server/ttsHelpers.ts';
import { collectProjectEntries, createZipBuffer } from './server/zipProject.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProduction = process.env.NODE_ENV === 'production';
const rawPort = process.env.PORT !== undefined ? Number(process.env.PORT) : 3000;
const PORT = isProduction ? (Number.isFinite(rawPort) ? rawPort : 3000) : 3000;
const HOST = process.env.VOZLOCAL_HOST || '0.0.0.0';

// Audio TTS requires v1beta when using Gemini TTS models.
const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

interface GenerateRequestBody {
  text?: string;
  voiceId?: string;
  engine?: 'edge' | 'gemini';
  rate?: number;
  pitch?: number;
  stylePrompt?: string;
  language?: string;
  studioMastering?: boolean;
  maxPauseSeconds?: number;
}

async function synthesizeEdgeChunk(
  textChunk: string,
  voiceId: string,
  rate: number,
  pitch: number
): Promise<Buffer> {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceId, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const safeText = escapeXmlForSsml(textChunk);
  const { audioStream } = tts.toStream(safeText, {
    rate: formatProsodyRate(rate),
    pitch: formatProsodyPitch(pitch),
  });

  return await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    const timeout = setTimeout(() => {
      reject(new Error('Tiempo de espera agotado al sintetizar audio neural.'));
    }, 30000);

    audioStream.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });
    audioStream.on('end', () => {
      clearTimeout(timeout);
      resolve(Buffer.concat(chunks));
    });
    audioStream.on('error', (err: Error) => {
      clearTimeout(timeout);
      reject(err);
    });
  });
}

async function synthesizeWithEdge(
  text: string,
  voiceId: string,
  rate: number,
  pitch: number
): Promise<Buffer> {
  const paragraphs = prepareParagraphsForSpeech(text);
  const chunks = paragraphs.flatMap((para) => splitTextIntoChunks(para, 1800));
  if (chunks.length === 0) {
    throw new Error('El texto está vacío.');
  }

  const audioBuffers: Buffer[] = [];
  for (const chunk of chunks) {
    const buf = await synthesizeEdgeChunk(chunk, voiceId, rate, pitch);
    audioBuffers.push(buf);
  }
  return Buffer.concat(audioBuffers);
}

async function synthesizeWithGemini(
  text: string,
  voiceId: string,
  language: string,
  stylePrompt: string
): Promise<Buffer> {
  if (!audioAi) {
    throw new Error(
      'El motor Gemini Estudio requiere una clave configurada en Secrets. Usa "Voz Neural Gratis" para generar sin límites ni claves.'
    );
  }

  const prepared = prepareTextForNaturalSpeech(text);
  const chunks = splitTextIntoChunks(prepared, 1800);
  const mp3Parts: Buffer[] = [];

  for (const chunk of chunks) {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: chunk,
          annotations: [
            {
              type: 'speech_metadata',
              style:
                stylePrompt?.trim() ||
                'Engaging, crisp, natural short-form video narrator with human pacing',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: language || 'es-ES',
            voice: voiceId || 'Puck',
          },
        ],
      },
      store: false,
    });

    const audioData = interaction.output_audio?.data;
    if (!audioData) {
      throw new Error('No se recibió audio del servicio Gemini TTS.');
    }

    const wavBuffer = Buffer.from(audioData, 'base64');
    const mp3Buffer = encodeWavBufferToMp3(wavBuffer, 128);
    mp3Parts.push(mp3Buffer);
  }

  return Buffer.concat(mp3Parts);
}

export async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', async (_req: Request, res: Response) => {
    const ffmpegReady = await isFfmpegAvailable();
    res.json({
      ok: true,
      engines: {
        edge: true,
        gemini: Boolean(audioAi),
      },
      masteringAvailable: ffmpegReady,
    });
  });

  app.get('/api/project/download', async (_req: Request, res: Response) => {
    try {
      const entries = await collectProjectEntries(__dirname, 'VozLocal');
      const zipBuffer = createZipBuffer(entries);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="VozLocal-Laptop.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch (err) {
      console.error('Project zip export error:', err);
      res.status(500).json({ error: 'No se pudo empaquetar el proyecto para descargar.' });
    }
  });

  app.post('/api/tts/generate', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as GenerateRequestBody;
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      const engine = body.engine === 'gemini' ? 'gemini' : 'edge';
      const voiceId =
        typeof body.voiceId === 'string' && body.voiceId.trim()
          ? body.voiceId.trim()
          : 'es-MX-JorgeNeural';
      const rate = typeof body.rate === 'number' ? body.rate : 1.04;
      const pitch = typeof body.pitch === 'number' ? body.pitch : -2;
      const stylePrompt = typeof body.stylePrompt === 'string' ? body.stylePrompt : '';
      const language = typeof body.language === 'string' ? body.language : 'es-MX';
      const studioMastering = body.studioMastering !== false;
      const maxPauseSeconds =
        typeof body.maxPauseSeconds === 'number' ? body.maxPauseSeconds : 0.52;

      if (!text) {
        res.status(400).json({ error: 'Pega o escribe un texto antes de generar el audio.' });
        return;
      }

      if (text.length > 25000) {
        res.status(400).json({ error: 'El texto supera el límite de 25,000 caracteres por audio.' });
        return;
      }

      const rawMp3Buffer =
        engine === 'gemini'
          ? await synthesizeWithGemini(text, voiceId, language, stylePrompt)
          : await synthesizeWithEdge(text, voiceId, rate, pitch);

      if (!rawMp3Buffer || rawMp3Buffer.length === 0) {
        res.status(502).json({ error: 'No se pudo generar el archivo MP3. Intenta nuevamente.' });
        return;
      }

      const { buffer: finalMp3Buffer, mastered } = await masterVoiceMp3(rawMp3Buffer, {
        enabled: studioMastering,
        maxPauseSeconds,
      });

      res.json({
        audioBase64: finalMp3Buffer.toString('base64'),
        mimeType: 'audio/mpeg',
        byteSize: finalMp3Buffer.length,
        engineUsed: engine,
        mastered,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Error inesperado al generar el audio MP3.';
      console.error('TTS generation error:', err);
      res.status(500).json({ error: message });
    }
  });

  if (isProduction) {
    const distDir = process.env.VOZLOCAL_DIST_DIR || path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        allowedHosts: true,
        hmr: !disableHmr,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const boundPort = await new Promise<number>((resolve) => {
    httpServer.listen(PORT, HOST, () => {
      const addr = httpServer.address();
      const actualPort = typeof addr === 'object' && addr ? addr.port : PORT;
      console.log(`VozLocal server running on http://localhost:${actualPort}`);
      resolve(actualPort);
    });
  });

  return { app, httpServer, port: boundPort };
}

if (process.env.VOZLOCAL_NO_AUTOSTART !== '1') {
  startServer().catch((err) => {
    console.error('Failed to start VozLocal server:', err);
    process.exit(1);
  });
}

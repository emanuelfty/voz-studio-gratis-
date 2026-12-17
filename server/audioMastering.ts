import { spawn } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

export interface MasteringOptions {
  enabled: boolean;
  maxPauseSeconds: number;
  warmthBoostDb?: number;
}

export interface SilenceInterval {
  start: number;
  end: number;
  duration: number;
}

export interface AudioKeepInterval {
  start: number;
  end: number;
}

let ffmpegAvailableCache: { bin: string; available: boolean } | null = null;

function getFfmpegBin(): string {
  return process.env.FFMPEG_PATH || 'ffmpeg';
}

export async function isFfmpegAvailable(): Promise<boolean> {
  const bin = getFfmpegBin();
  if (ffmpegAvailableCache && ffmpegAvailableCache.bin === bin) {
    return ffmpegAvailableCache.available;
  }
  const available = await new Promise<boolean>((resolve) => {
    const proc = spawn(bin, ['-version']);
    proc.on('error', () => resolve(false));
    proc.on('close', (code) => resolve(code === 0));
  });
  ffmpegAvailableCache = { bin, available };
  return available;
}

/**
 * Parses FFmpeg `silencedetect` stderr output into total duration and silence intervals.
 */
export function parseSilenceEvents(stderrOutput: string): {
  totalDuration: number;
  silences: SilenceInterval[];
} {
  let totalDuration = 0;
  const durMatch = stderrOutput.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (durMatch) {
    totalDuration =
      Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number(durMatch[3]);
  } else {
    const timeMatches = [...stderrOutput.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)];
    if (timeMatches.length > 0) {
      const last = timeMatches[timeMatches.length - 1];
      totalDuration =
        Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]);
    }
  }

  const silences: SilenceInterval[] = [];
  let pendingStart: number | null = null;

  for (const line of stderrOutput.split(/\r?\n/)) {
    const startMatch = line.match(/silence_start:\s*([0-9]+(?:\.[0-9]+)?)/);
    if (startMatch) {
      pendingStart = Number(startMatch[1]);
    }

    const endMatch = line.match(
      /silence_end:\s*([0-9]+(?:\.[0-9]+)?)\s*\|\s*silence_duration:\s*([0-9]+(?:\.[0-9]+)?)/
    );
    if (endMatch) {
      const end = Number(endMatch[1]);
      const duration = Number(endMatch[2]);
      const start = pendingStart !== null ? pendingStart : Math.max(0, end - duration);
      silences.push({ start, end, duration });
      pendingStart = null;
    }
  }

  if (pendingStart !== null && totalDuration > pendingStart + 0.05) {
    silences.push({
      start: pendingStart,
      end: totalDuration,
      duration: totalDuration - pendingStart,
    });
  }

  return { totalDuration, silences };
}

/**
 * Computes exact audio time ranges to keep so that:
 * - Leading dead air is trimmed to a gentle 30ms onset
 * - Trailing dead air is trimmed to a clean 140ms breath tail
 * - Short comma/clause pauses (<= targetSentencePause) are preserved 100% untouched
 * - Long sentence pauses (> targetSentencePause) are shaped in their silent middle
 *   to match natural human/ElevenLabs pacing (preserving natural decay & onset)
 * - Extra-long paragraph boundary pauses (>= 0.96s) keep a slightly deeper beat
 */
export function computeKeptAudioIntervals(
  totalDuration: number,
  silences: SilenceInterval[],
  targetSentencePause: number
): AudioKeepInterval[] {
  if (!Number.isFinite(totalDuration) || totalDuration <= 0 || silences.length === 0) {
    return [];
  }

  const sentencePause = Math.max(0.22, Math.min(0.9, targetSentencePause));
  const paragraphPause = Math.min(0.95, sentencePause + 0.14);
  const cutRanges: Array<[number, number]> = [];

  for (const s of silences) {
    // Leading silence at start of recording
    if (s.start <= 0.04) {
      const cutEnd = Math.max(0, s.end - 0.03);
      if (cutEnd > 0.02) {
        cutRanges.push([0, cutEnd]);
      }
      continue;
    }

    // Trailing silence at end of recording
    if (s.end >= totalDuration - 0.08) {
      const cutStart = Math.min(s.end, s.start + 0.14);
      if (s.end - cutStart > 0.02) {
        cutRanges.push([cutStart, totalDuration + 0.5]);
      }
      continue;
    }

    // Extra-long silence (>= 0.96s, e.g. paragraph break or multi-sentence gap)
    const targetForThisPause = s.duration >= 0.96 ? paragraphPause : sentencePause;

    if (s.duration > targetForThisPause + 0.03) {
      // Keep 60% after speech ends (natural vocal decay) and 40% before next word (natural breath)
      const keepHead = targetForThisPause * 0.6;
      const keepTail = targetForThisPause * 0.4;
      const cutStart = s.start + keepHead;
      const cutEnd = s.end - keepTail;
      if (cutEnd - cutStart > 0.02) {
        cutRanges.push([cutStart, cutEnd]);
      }
    }
  }

  if (cutRanges.length === 0) {
    return [];
  }

  const keep: AudioKeepInterval[] = [];
  let cursor = 0;

  for (const [cutStart, cutEnd] of cutRanges) {
    if (cutStart > cursor + 0.005) {
      keep.push({
        start: Number(cursor.toFixed(3)),
        end: Number(cutStart.toFixed(3)),
      });
    }
    cursor = Math.max(cursor, cutEnd);
  }

  if (cursor < totalDuration - 0.005) {
    keep.push({
      start: Number(cursor.toFixed(3)),
      end: Number((totalDuration + 0.2).toFixed(3)),
    });
  }

  return keep;
}

async function detectAudioSilences(
  inputPath: string
): Promise<{ totalDuration: number; silences: SilenceInterval[] }> {
  return await new Promise((resolve) => {
    const proc = spawn(getFfmpegBin(), [
      '-hide_banner',
      '-i',
      inputPath,
      '-af',
      'silencedetect=noise=-38dB:d=0.12',
      '-f',
      'null',
      '-',
    ]);

    let stderrText = '';
    const timeout = setTimeout(() => {
      proc.kill('SIGKILL');
      resolve({ totalDuration: 0, silences: [] });
    }, 15000);

    proc.stderr.on('data', (chunk: Buffer) => {
      stderrText += chunk.toString();
    });
    proc.on('error', () => {
      clearTimeout(timeout);
      resolve({ totalDuration: 0, silences: [] });
    });
    proc.on('close', () => {
      clearTimeout(timeout);
      resolve(parseSilenceEvents(stderrText));
    });
  });
}

/**
 * Applies studio broadcast mastering to synthesized TTS MP3 audio:
 * - Shapes pauses precisely with silencedetect + middle-gap trimming so comma
 *   breaths stay natural (~0.25s-0.35s) and sentence pauses match human/ElevenLabs pacing
 * - Applies warm close-mic EQ (chest resonance + vocal presence + silky air)
 * - Gentle broadcast compression + -16 LUFS loudness normalization
 * - Exports crisp 44.1 kHz, 128 kbps MP3
 */
export async function masterVoiceMp3(
  rawMp3Buffer: Buffer,
  options: MasteringOptions
): Promise<{ buffer: Buffer; mastered: boolean }> {
  if (!options.enabled || rawMp3Buffer.length === 0) {
    return { buffer: rawMp3Buffer, mastered: false };
  }

  const hasFfmpeg = await isFfmpegAvailable();
  if (!hasFfmpeg) {
    return { buffer: rawMp3Buffer, mastered: false };
  }

  const pauseSec = Math.max(0.22, Math.min(0.9, options.maxPauseSeconds || 0.52));
  const warmthDb = options.warmthBoostDb ?? 2.5;
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const tempInputPath = path.join(os.tmpdir(), `vozlocal-in-${uid}.mp3`);
  let tempScriptPath: string | null = null;

  try {
    await fs.writeFile(tempInputPath, rawMp3Buffer);

    const { totalDuration, silences } = await detectAudioSilences(tempInputPath);
    const keepIntervals = computeKeptAudioIntervals(totalDuration, silences, pauseSec);

    const filterParts: string[] = [];
    if (keepIntervals.length > 0) {
      const selectExpr = keepIntervals
        .map((seg) => `between(t,${seg.start.toFixed(3)},${seg.end.toFixed(3)})`)
        .join('+');
      filterParts.push(`aselect='${selectExpr}',asetpts=N/SR/TB`);
    }

    filterParts.push(
      'highpass=f=75',
      `equalizer=f=165:t=q:w=1.2:g=${warmthDb}`,
      'equalizer=f=3100:t=q:w=1.4:g=2.4',
      'highshelf=f=9000:g=1.8',
      'acompressor=threshold=-20dB:ratio=2.8:attack=8:release=120:makeup=2',
      'loudnorm=I=-16:TP=-1.5:LRA=5'
    );

    const filterChain = filterParts.join(',');
    const ffmpegArgs = ['-hide_banner', '-loglevel', 'error', '-i', tempInputPath];

    if (filterChain.length > 3500) {
      tempScriptPath = path.join(os.tmpdir(), `vozlocal-af-${uid}.txt`);
      await fs.writeFile(tempScriptPath, filterChain, 'utf8');
      ffmpegArgs.push('-filter_script:a', tempScriptPath);
    } else {
      ffmpegArgs.push('-af', filterChain);
    }

    ffmpegArgs.push('-ar', '44100', '-ac', '1', '-b:a', '128k', '-f', 'mp3', 'pipe:1');

    return await new Promise<{ buffer: Buffer; mastered: boolean }>((resolve) => {
      const proc = spawn(getFfmpegBin(), ffmpegArgs);

      const outChunks: Buffer[] = [];
      const timeout = setTimeout(() => {
        proc.kill('SIGKILL');
        resolve({ buffer: rawMp3Buffer, mastered: false });
      }, 25000);

      proc.stdout.on('data', (chunk: Buffer) => outChunks.push(chunk));
      proc.on('error', () => {
        clearTimeout(timeout);
        resolve({ buffer: rawMp3Buffer, mastered: false });
      });
      proc.on('close', (code) => {
        clearTimeout(timeout);
        if (code === 0 && outChunks.length > 0) {
          resolve({ buffer: Buffer.concat(outChunks), mastered: true });
        } else {
          resolve({ buffer: rawMp3Buffer, mastered: false });
        }
      });
    });
  } finally {
    await fs.unlink(tempInputPath).catch(() => {});
    if (tempScriptPath) {
      await fs.unlink(tempScriptPath).catch(() => {});
    }
  }
}

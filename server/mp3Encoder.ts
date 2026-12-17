import { Mp3Encoder } from '@breezystack/lamejs';

interface ParsedWav {
  channels: number;
  sampleRate: number;
  dataOffset: number;
  dataLen: number;
}

function parseWavHeader(view: DataView, byteLength: number): ParsedWav {
  const channels = byteLength >= 24 ? view.getUint16(22, true) : 1;
  const sampleRate = byteLength >= 28 ? view.getUint32(24, true) : 24000;

  let offset = 12;
  while (offset + 8 <= byteLength) {
    const chunkId =
      String.fromCharCode(
        view.getUint8(offset),
        view.getUint8(offset + 1),
        view.getUint8(offset + 2),
        view.getUint8(offset + 3)
      );
    const chunkSize = view.getUint32(offset + 4, true);
    if (chunkId === 'data') {
      return {
        channels: channels || 1,
        sampleRate: sampleRate || 24000,
        dataOffset: offset + 8,
        dataLen: Math.min(chunkSize, Math.max(0, byteLength - (offset + 8))),
      };
    }
    offset += 8 + chunkSize;
  }

  return {
    channels: channels || 1,
    sampleRate: sampleRate || 24000,
    dataOffset: 44,
    dataLen: Math.max(0, byteLength - 44),
  };
}

/**
 * Converts a 16-bit PCM WAV buffer into an MP3 Buffer using pure JavaScript lamejs.
 * Works cross-platform on any laptop without requiring external ffmpeg binaries.
 */
export function encodeWavBufferToMp3(wavBuffer: Buffer, kbps = 128): Buffer {
  const arrayBuffer = wavBuffer.buffer.slice(
    wavBuffer.byteOffset,
    wavBuffer.byteOffset + wavBuffer.byteLength
  );
  const view = new DataView(arrayBuffer);
  const { channels, sampleRate, dataOffset, dataLen } = parseWavHeader(
    view,
    wavBuffer.byteLength
  );

  const sampleCount = Math.floor(dataLen / 2);
  const samples = new Int16Array(arrayBuffer, dataOffset, sampleCount);

  const encoder = new Mp3Encoder(channels, sampleRate, kbps);
  const mp3Chunks: Buffer[] = [];
  const blockSize = 1152;

  if (channels === 1) {
    for (let i = 0; i < samples.length; i += blockSize) {
      const chunk = samples.subarray(i, i + blockSize);
      const mp3buf = encoder.encodeBuffer(chunk);
      if (mp3buf.length > 0) {
        mp3Chunks.push(Buffer.from(mp3buf));
      }
    }
  } else {
    const half = Math.floor(samples.length / 2);
    const left = new Int16Array(half);
    const right = new Int16Array(half);
    for (let i = 0; i < half; i++) {
      left[i] = samples[i * 2];
      right[i] = samples[i * 2 + 1];
    }
    for (let i = 0; i < half; i += blockSize) {
      const lChunk = left.subarray(i, i + blockSize);
      const rChunk = right.subarray(i, i + blockSize);
      const mp3buf = encoder.encodeBuffer(lChunk, rChunk);
      if (mp3buf.length > 0) {
        mp3Chunks.push(Buffer.from(mp3buf));
      }
    }
  }

  const endBuf = encoder.flush();
  if (endBuf.length > 0) {
    mp3Chunks.push(Buffer.from(endBuf));
  }

  return Buffer.concat(mp3Chunks);
}

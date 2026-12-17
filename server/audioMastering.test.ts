import test from 'node:test';
import assert from 'node:assert/strict';
import { computeKeptAudioIntervals, parseSilenceEvents } from './audioMastering.ts';

test('parseSilenceEvents extracts total duration and silence intervals', () => {
  const sampleStderr = `
  Duration: 00:00:12.50, start: 0.000000, bitrate: 96 kb/s
[silencedetect @ 0x1] silence_start: 0
[silencedetect @ 0x1] silence_end: 0.18 | silence_duration: 0.18
[silencedetect @ 0x1] silence_start: 3.10
[silencedetect @ 0x1] silence_end: 4.02 | silence_duration: 0.92
[silencedetect @ 0x1] silence_start: 6.40
[silencedetect @ 0x1] silence_end: 6.70 | silence_duration: 0.30
[silencedetect @ 0x1] silence_start: 11.70
[silencedetect @ 0x1] silence_end: 12.50 | silence_duration: 0.80
`;

  const parsed = parseSilenceEvents(sampleStderr);
  assert.equal(parsed.totalDuration, 12.5);
  assert.equal(parsed.silences.length, 4);
  assert.deepEqual(parsed.silences[1], { start: 3.1, end: 4.02, duration: 0.92 });
});

test('parseSilenceEvents falls back to FFmpeg time= progress when Duration is N/A', () => {
  const pipedStderr = `
  Duration: N/A, bitrate: N/A
[silencedetect @ 0x1] silence_start: 2.50
[silencedetect @ 0x1] silence_end: 3.45 | silence_duration: 0.95
size=N/A time=00:00:08.40 bitrate=N/A speed=120x
`;
  const parsed = parseSilenceEvents(pipedStderr);
  assert.equal(parsed.totalDuration, 8.4);
  assert.equal(parsed.silences.length, 1);
});

test('computeKeptAudioIntervals preserves comma pauses and trims sentence pauses to target length', () => {
  const silences = [
    { start: 0, end: 0.18, duration: 0.18 }, // leading
    { start: 3.1, end: 4.02, duration: 0.92 }, // sentence pause -> trimmed to 0.50
    { start: 6.4, end: 6.7, duration: 0.3 }, // comma pause -> kept untouched
    { start: 11.7, end: 12.5, duration: 0.8 }, // trailing
  ];

  const kept = computeKeptAudioIntervals(12.5, silences, 0.5);
  assert.equal(kept.length, 2);

  // Leading 0.15s cut -> starts at 0.15; sentence cut starts at 3.1 + 0.30 = 3.40
  assert.deepEqual(kept[0], { start: 0.15, end: 3.4 });

  // Resumes at 4.02 - 0.20 = 3.82 (gap is 0.42s of kept silence? Wait: 3.40 - 3.10 = 0.30 + 0.20 = 0.50!)
  // Comma pause at 6.4..6.7 is completely preserved inside kept[1], ending at 11.7 + 0.14 = 11.84
  assert.deepEqual(kept[1], { start: 3.82, end: 11.84 });
});

test('computeKeptAudioIntervals gives paragraph breaks (>= 0.96s) a slightly deeper beat', () => {
  const silences = [
    { start: 4.0, end: 5.05, duration: 1.05 },
  ];

  const kept = computeKeptAudioIntervals(8.0, silences, 0.5);
  assert.equal(kept.length, 2);
  // Target for >= 0.96s is 0.50 + 0.14 = 0.64s -> keepHead = 0.384, keepTail = 0.256
  const totalRemoved = kept[1].start - kept[0].end;
  const keptSilence = 1.05 - totalRemoved;
  assert.ok(Math.abs(keptSilence - 0.64) < 0.01, `Expected ~0.64s kept silence, got ${keptSilence}`);
});

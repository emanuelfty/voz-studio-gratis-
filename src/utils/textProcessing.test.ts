import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSafeFilename,
  countWords,
  deriveAudioTitle,
  estimateSpeechDurationSeconds,
  formatBytes,
  formatDuration,
  MAX_TEXT_LENGTH,
  validateGenerationInput,
} from './textProcessing';

test('countWords counts words across irregular whitespace', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   \n  '), 0);
  assert.equal(countWords('Hola   mundo\nnuevo'), 3);
});

test('estimateSpeechDurationSeconds adjusts cleanly with playback rate', () => {
  assert.equal(estimateSpeechDurationSeconds('', 1.0), 0);
  const sample = new Array(145).fill('palabra').join(' ');
  assert.equal(estimateSpeechDurationSeconds(sample, 1.0), 60);
  assert.equal(estimateSpeechDurationSeconds(sample, 1.5), 40);
});

test('formatDuration formats mm:ss and hh:mm:ss', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(14), '0:14');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(3661), '1:01:01');
});

test('formatBytes formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatBytes(0), '0 KB');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(1024 * 1024 * 1.5), '1.50 MB');
});

test('deriveAudioTitle trims without splitting mid-word', () => {
  assert.equal(deriveAudioTitle(''), 'Audio sin título');
  assert.equal(deriveAudioTitle('Hola mundo'), 'Hola mundo');
  const longText = 'En un lugar de la Mancha de cuyo nombre no quiero acordarme vivía un hidalgo';
  const title = deriveAudioTitle(longText, 35);
  assert.ok(title.endsWith('…'));
  assert.ok(title.length <= 36);
});

test('validateGenerationInput rejects empty or oversized text and unknown voices', () => {
  assert.equal(validateGenerationInput('   ', 'es-MX-DaliaNeural', 'edge').valid, false);
  assert.equal(
    validateGenerationInput('a'.repeat(MAX_TEXT_LENGTH + 1), 'es-MX-DaliaNeural', 'edge').valid,
    false
  );
  assert.equal(validateGenerationInput('Hola', 'invalid-voice', 'edge').valid, false);
  assert.equal(validateGenerationInput('Hola mundo', 'es-MX-DaliaNeural', 'edge').valid, true);
});

test('buildSafeFilename strips accents and produces valid .mp3 filename', () => {
  assert.equal(
    buildSafeFilename('Narración de prueba #1!', 'Álvaro'),
    'vozlocal-narracion-de-prueba-1-alvaro.mp3'
  );
});

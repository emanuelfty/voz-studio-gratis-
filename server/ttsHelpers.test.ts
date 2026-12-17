import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeXmlForSsml,
  formatProsodyPitch,
  formatProsodyRate,
  prepareParagraphsForSpeech,
  prepareTextForNaturalSpeech,
  splitTextIntoChunks,
} from './ttsHelpers.ts';

test('escapeXmlForSsml escapes special XML characters safely', () => {
  assert.equal(
    escapeXmlForSsml(`Tom & Jerry < "1 > 0" 'ok'`),
    'Tom &amp; Jerry &lt; &quot;1 &gt; 0&quot; &apos;ok&apos;'
  );
});

test('prepareTextForNaturalSpeech cleans markdown, units, and adds pauses to bare line breaks', () => {
  const raw = '**Primero**\nEl carro va a 120 km/h y sube 20%\nhttps://example.com';
  const prepared = prepareTextForNaturalSpeech(raw);
  assert.equal(
    prepared,
    'Primero. El carro va a 120 kilómetros por hora y sube 20 por ciento.'
  );
});

test('prepareParagraphsForSpeech preserves blank-line paragraph breaks as distinct segments', () => {
  const raw = 'Primer bloque sin punto\n\nSegundo bloque.\nCon salto simple';
  const paragraphs = prepareParagraphsForSpeech(raw);
  assert.deepEqual(paragraphs, ['Primer bloque sin punto.', 'Segundo bloque. Con salto simple.']);
});

test('splitTextIntoChunks preserves all words when splitting long paragraphs', () => {
  const sentence = 'Esta es una oración natural para probar la segmentación automática. ';
  const longText = sentence.repeat(50);
  const chunks = splitTextIntoChunks(longText, 300);
  assert.ok(chunks.length > 5);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 300, `Chunk exceeded maxChars: ${chunk.length}`);
  }
  const rejoinedWords = chunks.join(' ').replace(/\s+/g, ' ').trim();
  const originalWords = longText.replace(/\s+/g, ' ').trim();
  assert.equal(rejoinedWords, originalWords);
});

test('formatProsodyRate and formatProsodyPitch clamp and format correctly', () => {
  assert.equal(formatProsodyRate(1.0), '+0%');
  assert.equal(formatProsodyRate(1.25), '+25%');
  assert.equal(formatProsodyRate(0.8), '-20%');
  assert.equal(formatProsodyPitch(0), '+0Hz');
  assert.equal(formatProsodyPitch(8), '+8Hz');
  assert.equal(formatProsodyPitch(-10), '-10Hz');
});

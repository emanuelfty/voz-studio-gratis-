export function escapeXmlForSsml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Cleans pasted scripts (markdown, URLs, emojis, abrupt line breaks, units)
 * so TTS reads with natural human phrasing and clean pauses.
 */
export function prepareTextForNaturalSpeech(rawText: string): string {
  let text = rawText.replace(/\r\n/g, '\n');

  // Remove URLs and markdown syntax markers
  text = text.replace(/https?:\/\/\S+/gi, '');
  text = text.replace(/[*_`~#>]+/g, ' ');

  // Expand common Spanish abbreviations/units for natural spoken pronunciation
  text = text
    .replace(/\b(\d+)\s*km\/h\b/gi, '$1 kilómetros por hora')
    .replace(/\b(\d+)\s*rpm\b/gi, '$1 revoluciones por minuto')
    .replace(/(\d+)\s*%/g, '$1 por ciento')
    .replace(/\s&\s/g, ' y ');

  // Ensure line breaks without ending punctuation get a natural pause
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (/[.!?…,:;]$/.test(line)) return line;
      return `${line}.`;
    });

  return lines.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Splits a script by blank-line paragraph breaks and normalizes each paragraph
 * independently so paragraph transitions preserve deeper breathing pauses.
 */
export function prepareParagraphsForSpeech(rawText: string): string[] {
  const blocks = rawText
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n+/)
    .map((block) => prepareTextForNaturalSpeech(block))
    .filter(Boolean);

  return blocks;
}

export function splitTextIntoChunks(text: string, maxChars = 1800): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const paragraphs = normalized.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = '';

  const pushChunk = (val: string) => {
    const trimmed = val.trim();
    if (trimmed) chunks.push(trimmed);
  };

  for (const para of paragraphs) {
    if ((current ? current.length + 1 : 0) + para.length <= maxChars) {
      current = current ? `${current}\n${para}` : para;
      continue;
    }

    if (current) {
      pushChunk(current);
      current = '';
    }

    if (para.length <= maxChars) {
      current = para;
      continue;
    }

    const sentences = para.match(/[^.!?…]+[.!?…]*\s*/g) ?? [para];
    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();
      if (!sentence) continue;

      if ((current ? current.length + 1 : 0) + sentence.length <= maxChars) {
        current = current ? `${current} ${sentence}` : sentence;
        continue;
      }

      if (current) {
        pushChunk(current);
        current = '';
      }

      if (sentence.length <= maxChars) {
        current = sentence;
        continue;
      }

      const words = sentence.split(/\s+/);
      for (const word of words) {
        if ((current ? current.length + 1 : 0) + word.length <= maxChars) {
          current = current ? `${current} ${word}` : word;
        } else {
          if (current) pushChunk(current);
          current = word.slice(0, maxChars);
        }
      }
    }
  }

  if (current) {
    pushChunk(current);
  }

  return chunks;
}

export function formatProsodyRate(rateMultiplier: number): string {
  const clamped = Math.max(0.5, Math.min(2.0, Number.isFinite(rateMultiplier) ? rateMultiplier : 1.0));
  const pct = Math.round((clamped - 1.0) * 100);
  return pct >= 0 ? `+${pct}%` : `${pct}%`;
}

export function formatProsodyPitch(pitchSemitonesOrPct: number): string {
  const clamped = Math.max(-25, Math.min(25, Number.isFinite(pitchSemitonesOrPct) ? pitchSemitonesOrPct : 0));
  const rounded = Math.round(clamped);
  return rounded >= 0 ? `+${rounded}Hz` : `${rounded}Hz`;
}

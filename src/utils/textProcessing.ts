import type { NarrationPreset, TtsEngine, VoiceProfile } from '../types/audio';

export const MAX_TEXT_LENGTH = 25000;

export const NARRATION_PRESETS: NarrationPreset[] = [
  {
    id: 'viral',
    label: 'Viral / Reels',
    description: 'Ritmo ágil, pausas expresivas entre frases y presencia cercana',
    rate: 1.04,
    pitch: -2,
    maxPauseSeconds: 0.52,
    geminiStyle: 'Engaging, crisp, dynamic short-form viral video narrator with expressive pauses',
  },
  {
    id: 'documental',
    label: 'Documental',
    description: 'Voz profunda, serena y con pausas dramáticas para historias y YouTube',
    rate: 0.96,
    pitch: -5,
    maxPauseSeconds: 0.66,
    geminiStyle: 'Deep, warm, authoritative documentary storyteller with dramatic pauses',
  },
  {
    id: 'podcast',
    label: 'Podcast',
    description: 'Cercana, conversacional y fluida como charla frente al micrófono',
    rate: 1.0,
    pitch: 0,
    maxPauseSeconds: 0.56,
    geminiStyle: 'Natural, conversational, friendly podcast host',
  },
  {
    id: 'audiolibro',
    label: 'Audiolibro',
    description: 'Lectura pausada y relajada para textos largos y ensayos',
    rate: 0.92,
    pitch: -2,
    maxPauseSeconds: 0.74,
    geminiStyle: 'Calm, soothing, articulate audiobook narrator',
  },
];

export const VOICES: VoiceProfile[] = [
  // Español — Natural Neural Free Voices (Top viral & documentary choices first)
  {
    id: 'es-MX-JorgeNeural',
    name: 'Jorge',
    locale: 'es-MX',
    regionLabel: 'Español (México)',
    languageGroup: 'es',
    gender: 'Masculina',
    toneSummary: 'Dinámica, clara y cercana, ideal para videos virales, Reels y YouTube',
    engine: 'edge',
    sampleText: '¿Alguna vez te preguntaste por qué algunos audios atrapan tu atención desde el primer segundo? Todo está en el ritmo y la claridad.',
  },
  {
    id: 'es-ES-AlvaroNeural',
    name: 'Álvaro',
    locale: 'es-ES',
    regionLabel: 'Español (España)',
    languageGroup: 'es',
    gender: 'Masculina',
    toneSummary: 'Grave, cálida y con mucha presencia para documentales y curiosidades',
    engine: 'edge',
    sampleText: 'Aunque parezca un detalle menor, la acústica cambia por completo la manera en que percibimos una historia.',
  },
  {
    id: 'es-MX-DaliaNeural',
    name: 'Dalia',
    locale: 'es-MX',
    regionLabel: 'Español (México)',
    languageGroup: 'es',
    gender: 'Femenina',
    toneSummary: 'Cálida, expresiva y muy natural para narraciones modernas y storytelling',
    engine: 'edge',
    sampleText: 'En menos de sesenta segundos vas a descubrir cómo transformar cualquier texto en una narración fluida y natural.',
  },
  {
    id: 'es-ES-XimenaNeural',
    name: 'Ximena',
    locale: 'es-ES',
    regionLabel: 'Español (España)',
    languageGroup: 'es',
    gender: 'Femenina',
    toneSummary: 'Fresca, ágil y expresiva para contenido corto y explicaciones',
    engine: 'edge',
    sampleText: 'Hola, soy Ximena. Esta voz tiene un timbre fresco y ágil pensado para captar la atención al instante.',
  },
  {
    id: 'es-CO-GonzaloNeural',
    name: 'Gonzalo',
    locale: 'es-CO',
    regionLabel: 'Español (Colombia)',
    languageGroup: 'es',
    gender: 'Masculina',
    toneSummary: 'Firme, amigable y equilibrada para presentaciones y datos curiosos',
    engine: 'edge',
    sampleText: 'Hola, soy Gonzalo. Pega tu guión y genera audios MP3 con presencia de estudio directamente en tu computadora.',
  },
  {
    id: 'es-CO-SalomeNeural',
    name: 'Salomé',
    locale: 'es-CO',
    regionLabel: 'Español (Colombia)',
    languageGroup: 'es',
    gender: 'Femenina',
    toneSummary: 'Melódica, amable y fluida para storytelling y redes sociales',
    engine: 'edge',
    sampleText: 'Hola, soy Salomé. Con esta voz puedes crear narraciones naturales sin límites ni créditos.',
  },
  {
    id: 'es-ES-ElviraNeural',
    name: 'Elvira',
    locale: 'es-ES',
    regionLabel: 'Español (España)',
    languageGroup: 'es',
    gender: 'Femenina',
    toneSummary: 'Articulada, suave y natural para contenido educativo',
    engine: 'edge',
    sampleText: 'Hola, soy Elvira. Pega tu texto en el editor y descarga tu archivo MP3 al instante.',
  },
  {
    id: 'es-AR-TomasNeural',
    name: 'Tomás',
    locale: 'es-AR',
    regionLabel: 'Español (Argentina)',
    languageGroup: 'es',
    gender: 'Masculina',
    toneSummary: 'Dinámica y conversacional para podcasts y comentarios',
    engine: 'edge',
    sampleText: 'Hola, soy Tomás. Todo tu historial de audios queda guardado para volver a descargarlo cuando quieras.',
  },
  {
    id: 'es-AR-ElenaNeural',
    name: 'Elena',
    locale: 'es-AR',
    regionLabel: 'Español (Argentina)',
    languageGroup: 'es',
    gender: 'Femenina',
    toneSummary: 'Expresiva y cotidiana con acento rioplatense natural',
    engine: 'edge',
    sampleText: 'Hola, soy Elena. Probá pegar cualquier historia o guión para escucharlo con una voz natural.',
  },
  {
    id: 'es-CL-CatalinaNeural',
    name: 'Catalina',
    locale: 'es-CL',
    regionLabel: 'Español (Chile)',
    languageGroup: 'es',
    gender: 'Femenina',
    toneSummary: 'Suave, clara y directa para explicaciones',
    engine: 'edge',
    sampleText: 'Hola, soy Catalina. Esta es una prueba rápida de voz natural en formato MP3.',
  },
  {
    id: 'es-US-AlonsoNeural',
    name: 'Alonso',
    locale: 'es-US',
    regionLabel: 'Español (Neutro / EE.UU.)',
    languageGroup: 'es',
    gender: 'Masculina',
    toneSummary: 'Neutra y corporativa para resúmenes y videos informativos',
    engine: 'edge',
    sampleText: 'Hola, soy Alonso. Listo para narrar tus textos con entonación humana y natural.',
  },
  {
    id: 'es-US-PalomaNeural',
    name: 'Paloma',
    locale: 'es-US',
    regionLabel: 'Español (Neutro / EE.UU.)',
    languageGroup: 'es',
    gender: 'Femenina',
    toneSummary: 'Neutral, moderna y versátil para todo público hispano',
    engine: 'edge',
    sampleText: 'Hola, soy Paloma. Ideal para locuciones neutras de alta claridad.',
  },
  // Inglés / Portugués / Francés
  {
    id: 'en-US-ChristopherNeural',
    name: 'Christopher',
    locale: 'en-US',
    regionLabel: 'Inglés (EE.UU.)',
    languageGroup: 'en',
    gender: 'Masculina',
    toneSummary: 'Confiable, profunda y clara para narraciones en inglés',
    engine: 'edge',
    sampleText: 'Hi, I am Christopher. Ready to narrate your short-form and long-form scripts in crisp MP3.',
  },
  {
    id: 'en-US-AvaMultilingualNeural',
    name: 'Ava',
    locale: 'en-US',
    regionLabel: 'Inglés (EE.UU.)',
    languageGroup: 'en',
    gender: 'Femenina',
    toneSummary: 'Ultra natural y expresiva, ideal para narración moderna',
    engine: 'edge',
    sampleText: 'Hi, I am Ava. This is a natural neural voice preview ready to export as MP3.',
  },
  {
    id: 'en-GB-SoniaNeural',
    name: 'Sonia',
    locale: 'en-GB',
    regionLabel: 'Inglés (Reino Unido)',
    languageGroup: 'en',
    gender: 'Femenina',
    toneSummary: 'Elegante y clara con acento británico natural',
    engine: 'edge',
    sampleText: 'Hello, I am Sonia. Ready to narrate your articles and scripts with natural pacing.',
  },
  {
    id: 'pt-BR-FranciscaNeural',
    name: 'Francisca',
    locale: 'pt-BR',
    regionLabel: 'Portugués (Brasil)',
    languageGroup: 'pt',
    gender: 'Femenina',
    toneSummary: 'Expresiva, fluida y cálida en portugués brasileño',
    engine: 'edge',
    sampleText: 'Olá, eu sou a Francisca. Esta é uma amostra de voz natural em formato MP3.',
  },
  {
    id: 'fr-FR-DeniseNeural',
    name: 'Denise',
    locale: 'fr-FR',
    regionLabel: 'Francés (Francia)',
    languageGroup: 'fr',
    gender: 'Femenina',
    toneSummary: 'Natural y equilibrada para locuciones en francés',
    engine: 'edge',
    sampleText: 'Bonjour, je suis Denise. Ceci est un exemple de voix neuronale naturelle en MP3.',
  },
  // Gemini Studio Voices (Optional secondary engine)
  {
    id: 'Puck',
    name: 'Puck (Estudio)',
    locale: 'es-ES',
    regionLabel: 'Multilingüe (Gemini)',
    languageGroup: 'es',
    gender: 'Masculina',
    toneSummary: 'Expresiva y dinámica para videos virales y relatos',
    engine: 'gemini',
    sampleText: 'Hola, soy Puck. Ideal para narraciones con matices y ritmo conversacional.',
  },
  {
    id: 'Kore',
    name: 'Kore (Estudio)',
    locale: 'es-ES',
    regionLabel: 'Multilingüe (Gemini)',
    languageGroup: 'es',
    gender: 'Femenina',
    toneSummary: 'Voz de estudio con dirección de estilo y emoción',
    engine: 'gemini',
    sampleText: 'Hola, soy Kore. Puedo adaptar mi tono según la dirección de estilo que indiques.',
  },
  {
    id: 'Charon',
    name: 'Charon (Estudio)',
    locale: 'es-ES',
    regionLabel: 'Multilingüe (Gemini)',
    languageGroup: 'es',
    gender: 'Masculina',
    toneSummary: 'Grave, serena y cinematográfica para documentales',
    engine: 'gemini',
    sampleText: 'Hola, soy Charon. Diseñada para locuciones profundas y pausadas.',
  },
];

export const SAMPLE_SCRIPTS = [
  {
    label: 'Hook viral (Curiosidades)',
    text: '¿Por qué el fondo del océano sigue siendo más misterioso que la superficie de Marte? Todo empieza con la presión. A diez kilómetros de profundidad, el agua aplastaría un submarino común en segundos. Primero, la luz desaparece por completo. Segundo, el frío ronda los dos grados. Y tercero, las criaturas que viven allí producen su propia luz para cazar en silencio.',
  },
  {
    label: 'Intro de podcast',
    text: 'Bienvenidos a un nuevo episodio. Hoy vamos a conversar sobre cómo construir herramientas propias en nuestra computadora sin depender de suscripciones costosas ni créditos limitados. Ponte cómodo, que empezamos.',
  },
];

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function estimateSpeechDurationSeconds(text: string, rate = 1.0): number {
  const words = countWords(text);
  if (words === 0) return 0;
  const safeRate = Math.max(0.5, Math.min(2.0, rate || 1.0));
  const baseSeconds = (words / 145) * 60;
  return Math.max(1, Math.round(baseSeconds / safeRate));
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 100 ? 1 : 0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function deriveAudioTitle(text: string, maxLen = 46): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Audio sin título';
  if (cleaned.length <= maxLen) return cleaned;
  const slice = cleaned.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 18 ? slice.slice(0, lastSpace) : slice;
  return `${cut}…`;
}

export function validateGenerationInput(
  text: string,
  voiceId: string,
  engine: TtsEngine
): { valid: boolean; error?: string } {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Pega o escribe un texto antes de generar el audio MP3.',
    };
  }
  if (trimmed.length > MAX_TEXT_LENGTH) {
    return {
      valid: false,
      error: `El texto supera el máximo de ${MAX_TEXT_LENGTH.toLocaleString('es-ES')} caracteres por generación.`,
    };
  }
  const voiceExists = VOICES.some((v) => v.id === voiceId && v.engine === engine);
  if (!voiceExists) {
    return {
      valid: false,
      error: 'Selecciona una voz válida para el motor elegido.',
    };
  }
  return { valid: true };
}

export function buildSafeFilename(title: string, voiceName: string): string {
  const normalize = (str: string) =>
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const base = normalize(title).slice(0, 36) || 'audio';
  const voice = normalize(voiceName).slice(0, 16) || 'voz';
  return `vozlocal-${base}-${voice}.mp3`;
}

export function formatTimestamp(timestamp: number, now = Date.now()): string {
  const date = new Date(timestamp);
  const current = new Date(now);
  const timeStr = date.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const isSameDay =
    date.getFullYear() === current.getFullYear() &&
    date.getMonth() === current.getMonth() &&
    date.getDate() === current.getDate();

  if (isSameDay) {
    return `Hoy ${timeStr}`;
  }

  const yesterday = new Date(current);
  yesterday.setDate(current.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  if (isYesterday) {
    return `Ayer ${timeStr}`;
  }

  const dayStr = date.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
  });
  return `${dayStr} · ${timeStr}`;
}

export function base64ToMp3Blob(base64: string): Blob {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: 'audio/mpeg' });
}

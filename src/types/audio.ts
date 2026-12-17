export type TtsEngine = 'edge' | 'gemini';

export type LanguageGroup = 'es' | 'en' | 'pt' | 'fr';

export type NarrationPresetId = 'viral' | 'documental' | 'podcast' | 'audiolibro';

export interface NarrationPreset {
  id: NarrationPresetId;
  label: string;
  description: string;
  rate: number;
  pitch: number;
  maxPauseSeconds: number;
  geminiStyle: string;
}

export interface VoiceProfile {
  id: string;
  name: string;
  locale: string;
  regionLabel: string;
  languageGroup: LanguageGroup;
  gender: 'Femenina' | 'Masculina';
  toneSummary: string;
  engine: TtsEngine;
  sampleText: string;
}

export interface GeneratedAudioItem {
  id: string;
  title: string;
  text: string;
  voiceId: string;
  voiceName: string;
  regionLabel: string;
  engine: TtsEngine;
  presetLabel?: string;
  mastered?: boolean;
  rate: number;
  pitch: number;
  stylePrompt?: string;
  durationSeconds: number;
  byteSize: number;
  createdAt: number;
  audioBlob: Blob;
}

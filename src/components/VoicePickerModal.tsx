import { Check, Loader2, Play, Square, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { LanguageGroup, VoiceProfile } from '../types/audio';

interface VoicePickerModalProps {
  isOpen: boolean;
  voices: VoiceProfile[];
  selectedVoiceId: string;
  geminiAvailable: boolean;
  previewingVoiceId: string | null;
  playingPreviewId: string | null;
  onClose: () => void;
  onSelectVoice: (voice: VoiceProfile) => void;
  onPreviewVoice: (voice: VoiceProfile) => void;
}

const LANG_FILTERS: Array<{ id: 'all' | LanguageGroup; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'es', label: 'Español' },
  { id: 'en', label: 'Inglés' },
  { id: 'pt', label: 'Portugués' },
  { id: 'fr', label: 'Francés' },
];

export const VoicePickerModal: React.FC<VoicePickerModalProps> = ({
  isOpen,
  voices,
  selectedVoiceId,
  geminiAvailable,
  previewingVoiceId,
  playingPreviewId,
  onClose,
  onSelectVoice,
  onPreviewVoice,
}) => {
  const [langFilter, setLangFilter] = useState<'all' | LanguageGroup>('all');

  const visibleVoices = useMemo(() => {
    return voices.filter((v) => {
      if (v.engine === 'gemini' && !geminiAvailable) return false;
      if (langFilter !== 'all' && v.languageGroup !== langFilter) return false;
      return true;
    });
  }, [voices, langFilter, geminiAvailable]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border border-[#262B36] bg-[#13161C] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#232832] px-6 py-4">
          <div>
            <h2 id="voice-modal-title" className="font-display text-lg font-semibold text-[#F4F5F7]">
              Catálogo de voces naturales
            </h2>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">
              Voces neuronales gratuitas sin límite de créditos. Escucha una muestra antes de elegir.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar catálogo de voces"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-[#1E232D] hover:text-[#F4F5F7] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Language tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#232832] px-6 py-3">
          {LANG_FILTERS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLangFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                langFilter === tab.id
                  ? 'bg-[#F4F5F7] text-[#0B0D10]'
                  : 'bg-[#0F1217] text-[#9CA3AF] hover:text-[#F4F5F7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 divide-y divide-[#1E232D] overflow-y-auto px-6">
          {visibleVoices.map((voice) => {
            const isSelected = voice.id === selectedVoiceId;
            const isLoadingPreview = previewingVoiceId === voice.id;
            const isPlayingPreview = playingPreviewId === voice.id;

            return (
              <div
                key={voice.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold text-[#F4F5F7]">
                      {voice.name}
                    </span>
                    <span aria-hidden="true" className="text-[#4B5563]">
                      ·
                    </span>
                    <span className="text-xs text-[#9CA3AF]">{voice.regionLabel}</span>
                    <span aria-hidden="true" className="text-[#4B5563]">
                      ·
                    </span>
                    <span className="text-xs text-[#9CA3AF]">{voice.gender}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#9CA3AF]">{voice.toneSummary}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPreviewVoice(voice)}
                    disabled={isLoadingPreview}
                    aria-label={`Escuchar muestra de ${voice.name}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3340] bg-[#0F1217] px-3 py-1.5 text-xs font-medium text-[#F4F5F7] hover:border-amber-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {isLoadingPreview ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" aria-hidden="true" />
                    ) : isPlayingPreview ? (
                      <Square className="h-3 w-3 fill-current text-amber-400" aria-hidden="true" />
                    ) : (
                      <Play className="h-3 w-3 fill-current text-amber-400" aria-hidden="true" />
                    )}
                    {isPlayingPreview ? 'Detener' : 'Escuchar muestra'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectVoice(voice);
                      onClose();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500 text-[#0B0D10]'
                        : 'bg-[#1F242E] text-[#F4F5F7] hover:bg-[#2A303D]'
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    {isSelected ? 'Seleccionada' : 'Usar voz'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

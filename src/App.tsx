import {
  AlertCircle,
  Loader2,
  Mic,
  Play,
  SlidersHorizontal,
  Sparkles,
  Trash,
  WifiOff,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { DesktopGuideModal } from './components/DesktopGuideModal';
import { HistoryPanel } from './components/HistoryPanel';
import { TopBar } from './components/TopBar';
import { VoicePickerModal } from './components/VoicePickerModal';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import type {
  GeneratedAudioItem,
  NarrationPreset,
  NarrationPresetId,
  TtsEngine,
  VoiceProfile,
} from './types/audio';
import {
  clearAllAudioRecords,
  deleteAudioRecord,
  listAudioRecords,
  saveAudioRecord,
} from './utils/audioStorage';
import {
  base64ToMp3Blob,
  buildSafeFilename,
  countWords,
  deriveAudioTitle,
  estimateSpeechDurationSeconds,
  formatDuration,
  MAX_TEXT_LENGTH,
  NARRATION_PRESETS,
  SAMPLE_SCRIPTS,
  validateGenerationInput,
  VOICES,
} from './utils/textProcessing';

export default function App() {
  const [text, setText] = useState('');
  const [engine, setEngine] = useState<TtsEngine>('edge');
  const [selectedVoiceId, setSelectedVoiceId] = useState('es-MX-JorgeNeural');
  const [selectedPresetId, setSelectedPresetId] = useState<NarrationPresetId>('viral');
  const [rate, setRate] = useState(NARRATION_PRESETS[0].rate);
  const [pitch, setPitch] = useState(NARRATION_PRESETS[0].pitch);
  const [pauseSeconds, setPauseSeconds] = useState(NARRATION_PRESETS[0].maxPauseSeconds);
  const [studioMastering, setStudioMastering] = useState(true);
  const [stylePrompt, setStylePrompt] = useState(NARRATION_PRESETS[0].geminiStyle);

  const [geminiAvailable, setGeminiAvailable] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [history, setHistory] = useState<GeneratedAudioItem[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);

  const [activeItem, setActiveItem] = useState<GeneratedAudioItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);

  const [activeSection, setActiveSection] = useState<'studio' | 'history'>('studio');
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isDesktopGuideOpen, setIsDesktopGuideOpen] = useState(false);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const [playingPreviewId, setPlayingPreviewId] = useState<string | null>(null);

  const [sampleIndex, setSampleIndex] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const historyContainerRef = useRef<HTMLDivElement | null>(null);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const availableVoices = useMemo(() => {
    return VOICES.filter((v) => v.engine === engine);
  }, [engine]);

  const selectedVoice = useMemo(() => {
    return (
      VOICES.find((v) => v.id === selectedVoiceId) ??
      availableVoices[0] ??
      VOICES[0]
    );
  }, [selectedVoiceId, availableVoices]);

  const activePreset = useMemo(() => {
    return (
      NARRATION_PRESETS.find((p) => p.id === selectedPresetId) ??
      NARRATION_PRESETS[0]
    );
  }, [selectedPresetId]);

  const handleSelectPreset = (preset: NarrationPreset) => {
    setSelectedPresetId(preset.id);
    setRate(preset.rate);
    setPitch(preset.pitch);
    setPauseSeconds(preset.maxPauseSeconds);
    setStylePrompt(preset.geminiStyle);
  };

  // Check backend capabilities on boot
  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.engines) {
          setGeminiAvailable(Boolean(data.engines.gemini));
        }
      })
      .catch(() => {
        // Offline or server unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  // Load persisted audio history from IndexedDB
  useEffect(() => {
    let active = true;
    listAudioRecords()
      .then((records) => {
        if (!active) return;
        setHistory(records);
        if (records.length > 0) {
          setActiveItem(records[0]);
        }
      })
      .finally(() => {
        if (active) setIsHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Manage audio object URL for the active player
  useEffect(() => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }

    const audio = audioRef.current;
    if (!audio) return;

    if (!activeItem) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      setIsPlaying(false);
      setCurrentTime(0);
      setAudioDuration(0);
      return;
    }

    const url = URL.createObjectURL(activeItem.audioBlob);
    activeObjectUrlRef.current = url;
    audio.src = url;
    audio.load();
    setCurrentTime(0);
    setAudioDuration(activeItem.durationSeconds || 0);
  }, [activeItem]);

  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current) URL.revokeObjectURL(activeObjectUrlRef.current);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const stopPreviewAudio = useCallback(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPlayingPreviewId(null);
  }, []);

  const handleEngineSwitch = (nextEngine: TtsEngine) => {
    if (nextEngine === engine) return;
    setEngine(nextEngine);
    const firstVoice = VOICES.find((v) => v.engine === nextEngine);
    if (firstVoice) {
      setSelectedVoiceId(firstVoice.id);
    }
    setErrorMsg(null);
  };

  const handleDownload = useCallback((item: GeneratedAudioItem) => {
    const url = URL.createObjectURL(item.audioBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildSafeFilename(item.title, item.voiceName);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const playItemNow = useCallback(
    async (item: GeneratedAudioItem) => {
      stopPreviewAudio();
      const audio = audioRef.current;
      if (!audio) return;

      if (activeItem?.id === item.id) {
        if (audio.paused) {
          await audio.play().catch(() => {});
        } else {
          audio.pause();
        }
        return;
      }

      setActiveItem(item);
      // Play once the updated src is attached on the next frame
      requestAnimationFrame(() => {
        setTimeout(() => {
          audioRef.current?.play().catch(() => {});
        }, 40);
      });
    },
    [activeItem?.id, stopPreviewAudio]
  );

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    const validation = validateGenerationInput(text, selectedVoice.id, engine);
    if (!validation.valid) {
      setErrorMsg(validation.error ?? 'Revisa el texto ingresado.');
      return;
    }

    stopPreviewAudio();
    setIsGenerating(true);

    try {
      const response = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.trim(),
          voiceId: selectedVoice.id,
          engine,
          rate,
          pitch,
          stylePrompt,
          language: selectedVoice.locale,
          studioMastering,
          maxPauseSeconds: pauseSeconds,
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.audioBase64) {
        throw new Error(
          payload?.error || 'No se pudo generar el audio MP3. Verifica tu conexión.'
        );
      }

      const blob = base64ToMp3Blob(payload.audioBase64);
      const estimatedSecs = estimateSpeechDurationSeconds(text, rate);

      const newItem: GeneratedAudioItem = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: deriveAudioTitle(text),
        text: text.trim(),
        voiceId: selectedVoice.id,
        voiceName: selectedVoice.name,
        regionLabel: selectedVoice.regionLabel,
        engine,
        presetLabel: activePreset.label,
        mastered: Boolean(payload.mastered),
        rate,
        pitch,
        stylePrompt: engine === 'gemini' ? stylePrompt : undefined,
        durationSeconds: estimatedSecs,
        byteSize: blob.size || payload.byteSize || 0,
        createdAt: Date.now(),
        audioBlob: blob,
      };

      await saveAudioRecord(newItem);
      setHistory((prev) => [newItem, ...prev]);
      setActiveItem(newItem);

      // Auto-play newly generated audio smoothly
      requestAnimationFrame(() => {
        setTimeout(() => {
          audioRef.current?.play().catch(() => {});
        }, 50);
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al generar el audio MP3.';
      setErrorMsg(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePreviewVoice = async (voice: VoiceProfile) => {
    if (playingPreviewId === voice.id) {
      stopPreviewAudio();
      return;
    }

    stopPreviewAudio();
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }

    setPreviewingVoiceId(voice.id);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: voice.sampleText,
          voiceId: voice.id,
          engine: voice.engine,
          rate,
          pitch,
          language: voice.locale,
          studioMastering,
          maxPauseSeconds: pauseSeconds,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.audioBase64) {
        throw new Error(payload?.error || 'No se pudo reproducir la muestra.');
      }

      const blob = base64ToMp3Blob(payload.audioBase64);
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;

      const sampleAudio = new Audio(url);
      previewAudioRef.current = sampleAudio;
      setPlayingPreviewId(voice.id);

      sampleAudio.onended = () => {
        stopPreviewAudio();
      };
      sampleAudio.onerror = () => {
        stopPreviewAudio();
      };
      await sampleAudio.play();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo reproducir la muestra.'
      );
      stopPreviewAudio();
    } finally {
      setPreviewingVoiceId(null);
    }
  };

  const handleDeleteItem = async (id: string) => {
    await deleteAudioRecord(id);
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (activeItem?.id === id) {
        setActiveItem(next[0] ?? null);
      }
      return next;
    });
  };

  const handleClearAll = async () => {
    await clearAllAudioRecords();
    setHistory([]);
    setActiveItem(null);
  };

  const handleLoadTextToEditor = (item: GeneratedAudioItem) => {
    setText(item.text);
    setEngine(item.engine);
    setSelectedVoiceId(item.voiceId);
    setRate(item.rate);
    setPitch(item.pitch);
    if (item.stylePrompt) setStylePrompt(item.stylePrompt);
    setActiveSection('studio');
    setErrorMsg(null);
  };

  const handleSelectSection = (section: 'studio' | 'history') => {
    setActiveSection(section);
    if (section === 'history') {
      requestAnimationFrame(() => {
        const searchInput = historyContainerRef.current?.querySelector('input[type="search"]');
        if (searchInput instanceof HTMLInputElement) {
          searchInput.focus();
        }
      });
    }
  };

  const handleLoadNextSample = () => {
    const sample = SAMPLE_SCRIPTS[sampleIndex % SAMPLE_SCRIPTS.length];
    setText(sample.text);
    setSampleIndex((prev) => (prev + 1) % SAMPLE_SCRIPTS.length);
    setErrorMsg(null);
  };

  const wordCount = countWords(text);
  const charCount = text.length;
  const estDuration = estimateSpeechDurationSeconds(text, rate);

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F4F5F7] flex flex-col">
      <TopBar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onOpenVoices={() => setIsVoiceModalOpen(true)}
        onOpenDesktopGuide={() => setIsDesktopGuideOpen(true)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        onTriggerInstall={() => {
          void install();
        }}
      />

      {/* Hidden real HTMLAudioElement backing the studio player */}
      <audio
        ref={audioRef}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
        onLoadedMetadata={(e) => {
          const dur = e.currentTarget.duration;
          if (Number.isFinite(dur) && dur > 0) {
            setAudioDuration(dur);
            // Update actual measured duration on active item if needed
            if (activeItem && Math.abs(activeItem.durationSeconds - Math.round(dur)) > 1) {
              const updated = { ...activeItem, durationSeconds: Math.round(dur) };
              setActiveItem(updated);
              setHistory((prev) =>
                prev.map((h) => (h.id === updated.id ? updated : h))
              );
              void saveAudioRecord(updated);
            }
          }
        }}
      />

      {/* Mobile Section Switcher */}
      <div className="border-b border-[#232832] px-4 py-2.5 lg:hidden">
        <div className="flex items-center gap-1 rounded-lg bg-[#13161C] p-1 border border-[#232832]">
          <button
            type="button"
            onClick={() => setActiveSection('studio')}
            className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
              activeSection === 'studio'
                ? 'bg-[#F4F5F7] text-[#0B0D10]'
                : 'text-[#9CA3AF]'
            }`}
          >
            Estudio
          </button>
          <button
            type="button"
            onClick={() => setIsVoiceModalOpen(true)}
            className="flex-1 rounded-md py-1.5 text-xs font-medium text-[#9CA3AF]"
          >
            Voces
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('history')}
            className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
              activeSection === 'history'
                ? 'bg-[#F4F5F7] text-[#0B0D10]'
                : 'text-[#9CA3AF]'
            }`}
          >
            Historial ({history.length})
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-5 sm:px-8 sm:py-8">
        {!isOnline && (
          <div
            role="status"
            className="mb-6 flex items-center gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
          >
            <WifiOff className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span>
              Sin conexión a internet. Puedes reproducir y descargar tu historial guardado; para sintetizar voces nuevas se requiere conexión o servidor local activo.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr] lg:items-start">
          {/* Left Column: Text-to-Speech Studio & Player */}
          <div
            className={`space-y-6 ${
              activeSection === 'history' ? 'hidden lg:block' : 'block'
            }`}
          >
            <form
              onSubmit={handleGenerate}
              className="rounded-xl border border-[#232832] bg-[#13161C] p-5 sm:p-6"
            >
              {/* Studio Header */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="font-display text-xl font-semibold tracking-tight text-[#F4F5F7] sm:text-2xl">
                    Texto a voz natural en MP3
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
                    <span className="font-mono tabular-nums">{wordCount} palabras</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {charCount.toLocaleString('es-ES')} / {MAX_TEXT_LENGTH.toLocaleString('es-ES')} caracteres
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      ~{formatDuration(estDuration)} estimado
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleLoadNextSample}
                    className="rounded-lg border border-[#262B36] bg-[#0F1217] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] hover:border-[#3A4252] hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Probar ejemplo
                  </button>
                  {text.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setText('');
                        setErrorMsg(null);
                      }}
                      aria-label="Limpiar texto del editor"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#262B36] bg-[#0F1217] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] hover:text-rose-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash className="h-3.5 w-3.5" aria-hidden="true" />
                      Limpiar
                    </button>
                  )}
                </div>
              </div>

              {/* Main Textarea */}
              <div className="mt-4">
                <label htmlFor="tts-text-input" className="sr-only">
                  Texto para convertir a voz
                </label>
                <textarea
                  id="tts-text-input"
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Pega o escribe aquí el texto que quieres convertir en audio MP3 con voz natural..."
                  className="min-h-[150px] sm:min-h-[210px] w-full resize-y rounded-lg border border-[#262B36] bg-[#0B0D10] p-4 text-[15px] leading-relaxed text-[#F4F5F7] placeholder-[#6B7280] focus:border-amber-500/70 focus:outline-none"
                />
              </div>

              {/* Validation / API Error Banner */}
              {errorMsg && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Voice & Engine Controls */}
              <div className="mt-5 space-y-4 border-t border-[#232832] pt-5">
                {geminiAvailable && (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#9CA3AF]">
                      Motor de síntesis
                    </span>
                    <div className="inline-flex rounded-lg border border-[#262B36] bg-[#0B0D10] p-1">
                      <button
                        type="button"
                        onClick={() => handleEngineSwitch('edge')}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          engine === 'edge'
                            ? 'bg-[#1F242E] text-[#F4F5F7]'
                            : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                        }`}
                      >
                        Neural Gratis (Sin límites)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEngineSwitch('gemini')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          engine === 'gemini'
                            ? 'bg-[#1F242E] text-[#F4F5F7]'
                            : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                        }`}
                      >
                        <Sparkles className="h-3 w-3 text-amber-400" aria-hidden="true" />
                        Gemini Estudio
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="voice-select"
                    className="block text-xs font-medium text-[#9CA3AF] mb-1.5"
                  >
                    Voz natural
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <select
                      id="voice-select"
                      value={selectedVoice.id}
                      onChange={(e) => setSelectedVoiceId(e.target.value)}
                      className="w-full sm:flex-1 rounded-lg border border-[#262B36] bg-[#0B0D10] px-3 py-2.5 text-sm text-[#F4F5F7] focus:border-amber-500/70 focus:outline-none cursor-pointer"
                    >
                      {availableVoices.map((voice) => (
                        <option key={voice.id} value={voice.id}>
                          {voice.name} — {voice.regionLabel} ({voice.gender})
                        </option>
                      ))}
                    </select>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center shrink-0">
                      <button
                        type="button"
                        onClick={() => void handlePreviewVoice(selectedVoice)}
                        disabled={previewingVoiceId === selectedVoice.id}
                        title="Escuchar muestra de esta voz"
                        aria-label={`Escuchar muestra de ${selectedVoice.name}`}
                        className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#262B36] bg-[#0B0D10] px-3.5 text-xs font-medium text-[#F4F5F7] hover:border-amber-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {previewingVoiceId === selectedVoice.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" aria-hidden="true" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current text-amber-400" aria-hidden="true" />
                        )}
                        Probar
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsVoiceModalOpen(true)}
                        title="Explorar todas las voces"
                        aria-label="Abrir catálogo de voces"
                        className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#262B36] bg-[#0B0D10] px-3.5 text-xs font-medium text-[#9CA3AF] hover:text-[#F4F5F7] hover:border-[#3A4252] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                        Catálogo
                      </button>
                    </div>
                  </div>
                </div>

                {/* Narration Style Presets */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-medium text-[#9CA3AF]">
                      Estilo de narración
                    </span>
                    <span className="text-xs text-[#9CA3AF]">
                      {activePreset.description}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#262B36] bg-[#0B0D10] p-1 sm:grid-cols-4">
                    {NARRATION_PRESETS.map((preset) => {
                      const isActive = preset.id === selectedPresetId;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            isActive
                              ? 'bg-[#F4F5F7] text-[#0B0D10] font-semibold'
                              : 'text-[#9CA3AF] hover:text-[#F4F5F7] hover:bg-[#151921]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Speed / Pitch / Pauses OR Gemini Style */}
                {engine === 'edge' ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-1">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <label htmlFor="rate-slider" className="text-[#9CA3AF]">
                          Velocidad
                        </label>
                        <span className="font-mono tabular-nums text-[#F4F5F7]">
                          {rate.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        id="rate-slider"
                        type="range"
                        min={0.75}
                        max={1.45}
                        step={0.05}
                        value={rate}
                        onChange={(e) => setRate(parseFloat(e.target.value))}
                        className="studio-slider w-full"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <label htmlFor="pitch-slider" className="text-[#9CA3AF]">
                          Tono
                        </label>
                        <span className="font-mono tabular-nums text-[#F4F5F7]">
                          {pitch > 0 ? `+${pitch} Hz` : `${pitch} Hz`}
                        </span>
                      </div>
                      <input
                        id="pitch-slider"
                        type="range"
                        min={-15}
                        max={15}
                        step={1}
                        value={pitch}
                        onChange={(e) => setPitch(parseInt(e.target.value, 10))}
                        className="studio-slider w-full"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <label htmlFor="pause-slider" className="text-[#9CA3AF]">
                          Pausas entre frases
                        </label>
                        <span className="font-mono tabular-nums text-[#F4F5F7]">
                          {pauseSeconds.toFixed(2)}s
                        </span>
                      </div>
                      <input
                        id="pause-slider"
                        type="range"
                        min={0.25}
                        max={0.85}
                        step={0.05}
                        value={pauseSeconds}
                        onChange={(e) => setPauseSeconds(parseFloat(e.target.value))}
                        className="studio-slider w-full"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="style-prompt"
                      className="block text-xs font-medium text-[#9CA3AF] mb-1.5"
                    >
                      Dirección de estilo y emoción
                    </label>
                    <input
                      id="style-prompt"
                      type="text"
                      value={stylePrompt}
                      onChange={(e) => setStylePrompt(e.target.value)}
                      placeholder="Ej. Narrador de documental pausado y cálido"
                      className="w-full rounded-lg border border-[#262B36] bg-[#0B0D10] px-3 py-2 text-sm text-[#F4F5F7] placeholder-[#6B7280] focus:border-amber-500/70 focus:outline-none"
                    />
                  </div>
                )}

                {/* Studio Mastering + Primary CTA */}
                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <label className="inline-flex items-center gap-2.5 text-xs text-[#9CA3AF] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={studioMastering}
                      onChange={(e) => setStudioMastering(e.target.checked)}
                      className="h-4 w-4 rounded border-[#363D4D] bg-[#0B0D10] accent-amber-500 cursor-pointer"
                    />
                    <span>
                      Masterización de estudio (<span className="font-mono text-[#D1D5DB]">44.1 kHz · 128 kbps</span>, pausas naturales y calidez)
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={isGenerating}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-[#0B0D10] hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Generando MP3...
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" aria-hidden="true" />
                        Generar audio MP3
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* Active Audio Player */}
            {activeItem && (
              <AudioPlayerBar
                item={activeItem}
                isPlaying={isPlaying}
                currentTime={currentTime}
                duration={audioDuration}
                onTogglePlay={() => void playItemNow(activeItem)}
                onSeek={(seconds) => {
                  if (audioRef.current) {
                    audioRef.current.currentTime = seconds;
                    setCurrentTime(seconds);
                  }
                }}
                onDownload={handleDownload}
              />
            )}
          </div>

          {/* Right Column: Audio History */}
          <div
            ref={historyContainerRef}
            className={
              activeSection === 'studio' ? 'hidden lg:block' : 'block'
            }
          >
            <HistoryPanel
              items={history}
              isLoading={isHistoryLoading}
              activeItemId={activeItem?.id ?? null}
              isPlaying={isPlaying}
              onPlayItem={(item) => void playItemNow(item)}
              onDownloadItem={handleDownload}
              onLoadTextToEditor={handleLoadTextToEditor}
              onDeleteItem={(id) => void handleDeleteItem(id)}
              onClearAll={() => void handleClearAll()}
              onLoadSample={() => {
                handleLoadNextSample();
                setActiveSection('studio');
              }}
            />
          </div>
        </div>
      </main>

      <VoicePickerModal
        isOpen={isVoiceModalOpen}
        voices={VOICES}
        selectedVoiceId={selectedVoice.id}
        geminiAvailable={geminiAvailable}
        previewingVoiceId={previewingVoiceId}
        playingPreviewId={playingPreviewId}
        onClose={() => {
          stopPreviewAudio();
          setIsVoiceModalOpen(false);
        }}
        onSelectVoice={(voice) => {
          setEngine(voice.engine);
          setSelectedVoiceId(voice.id);
        }}
        onPreviewVoice={(voice) => void handlePreviewVoice(voice)}
      />

      <DesktopGuideModal
        isOpen={isDesktopGuideOpen}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstall={install}
        onClose={() => setIsDesktopGuideOpen(false)}
      />
    </div>
  );
}

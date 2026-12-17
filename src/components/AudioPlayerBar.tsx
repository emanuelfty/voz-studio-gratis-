import { Download, Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import React, { useMemo } from 'react';
import type { GeneratedAudioItem } from '../types/audio';
import { formatBytes, formatDuration } from '../utils/textProcessing';

interface AudioPlayerBarProps {
  item: GeneratedAudioItem;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onDownload: (item: GeneratedAudioItem) => void;
}

const BAR_COUNT = 44;

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  item,
  isPlaying,
  currentTime,
  duration,
  onTogglePlay,
  onSeek,
  onDownload,
}) => {
  const effectiveDuration = duration > 0 ? duration : Math.max(1, item.durationSeconds);
  const progress = Math.min(1, Math.max(0, currentTime / effectiveDuration));

  // Deterministic pseudo-waveform silhouette seeded by item id for studio visual clarity
  const bars = useMemo(() => {
    let seed = 0;
    for (let i = 0; i < item.id.length; i++) {
      seed = (seed * 31 + item.id.charCodeAt(i)) >>> 0;
    }
    return Array.from({ length: BAR_COUNT }, (_, idx) => {
      const wave = Math.sin((idx / BAR_COUNT) * Math.PI) * 0.55 + 0.45;
      const hash = ((seed ^ (idx * 2654435761)) >>> 0) % 100;
      const height = Math.round((0.24 + (hash / 100) * 0.76) * wave * 100);
      return Math.max(18, Math.min(100, height));
    });
  }, [item.id]);

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * effectiveDuration);
  };

  return (
    <section
      aria-label="Reproductor de audio generado"
      className="rounded-xl border border-[#262B36] bg-[#13161C] p-5 transition-colors"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="truncate font-display text-base font-semibold text-[#F4F5F7]">
            {item.title}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
            <span>{item.voiceName}</span>
            <span aria-hidden="true">·</span>
            <span>{item.regionLabel}</span>
            {item.presetLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span>{item.presetLabel}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatBytes(item.byteSize)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {item.mastered ? '44.1 kHz · 128 kbps' : 'MP3'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDownload(item)}
          aria-label={`Descargar MP3 de ${item.title}`}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-[#0B0D10] hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Descargar MP3
        </button>
      </div>

      {/* Studio waveform scrubber */}
      <div className="mt-5 flex items-center gap-4">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onSeek(Math.max(0, currentTime - 5))}
            aria-label="Retroceder 5 segundos"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#262B36] bg-[#0F1217] text-[#9CA3AF] hover:text-[#F4F5F7] hover:border-[#363D4D] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? `Pausar ${item.title}` : `Reproducir ${item.title}`}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F4F5F7] text-[#0B0D10] hover:bg-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 fill-current ml-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onSeek(Math.min(effectiveDuration, currentTime + 5))}
            aria-label="Adelantar 5 segundos"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#262B36] bg-[#0F1217] text-[#9CA3AF] hover:text-[#F4F5F7] hover:border-[#363D4D] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-w-0">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Progreso del audio"
            aria-valuemin={0}
            aria-valuemax={Math.round(effectiveDuration)}
            aria-valuenow={Math.round(currentTime)}
            onClick={handleBarClick}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') onSeek(Math.min(effectiveDuration, currentTime + 2));
              if (e.key === 'ArrowLeft') onSeek(Math.max(0, currentTime - 2));
            }}
            className="flex h-10 items-center gap-[3px] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
          >
            {bars.map((height, idx) => {
              const barRatio = (idx + 0.5) / BAR_COUNT;
              const isPlayed = barRatio <= progress;
              return (
                <span
                  key={idx}
                  style={{ height: `${height}%` }}
                  className={`flex-1 rounded-full transition-colors duration-150 ${
                    isPlayed ? 'bg-amber-500' : 'bg-[#2B313E] hover:bg-[#3A4252]'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="font-mono text-xs tabular-nums text-[#9CA3AF] whitespace-nowrap shrink-0">
          <span className="text-[#F4F5F7]">{formatDuration(currentTime)}</span>
          <span className="mx-1 text-[#4B5563]">/</span>
          <span>{formatDuration(effectiveDuration)}</span>
        </div>
      </div>
    </section>
  );
};

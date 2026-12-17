import { Download, FileText, Pause, Play, Search, Trash2, Volume2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { GeneratedAudioItem } from '../types/audio';
import { formatBytes, formatDuration, formatTimestamp } from '../utils/textProcessing';

interface HistoryPanelProps {
  items: GeneratedAudioItem[];
  isLoading: boolean;
  activeItemId: string | null;
  isPlaying: boolean;
  onPlayItem: (item: GeneratedAudioItem) => void;
  onDownloadItem: (item: GeneratedAudioItem) => void;
  onLoadTextToEditor: (item: GeneratedAudioItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onLoadSample: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  items,
  isLoading,
  activeItemId,
  isPlaying,
  onPlayItem,
  onDownloadItem,
  onLoadTextToEditor,
  onDeleteItem,
  onClearAll,
  onLoadSample,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.text.toLowerCase().includes(q) ||
        item.voiceName.toLowerCase().includes(q) ||
        item.regionLabel.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  return (
    <aside
      aria-label="Historial de audios creados"
      className="flex flex-col rounded-xl border border-[#232832] bg-[#13161C] overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#232832] px-5 py-4">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2 className="font-display text-base font-semibold text-[#F4F5F7] whitespace-nowrap">
            Historial de audios
          </h2>
          <span className="font-mono text-xs tabular-nums text-[#9CA3AF]">
            {items.length} {items.length === 1 ? 'archivo' : 'archivos'}
          </span>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-[#9CA3AF] hover:text-rose-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vaciar todo
          </button>
        )}
      </div>

      {/* Search bar */}
      <div className="border-b border-[#232832] px-5 py-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por texto o voz..."
            aria-label="Buscar en el historial de audios"
            className="w-full rounded-lg border border-[#262B36] bg-[#0F1217] py-2 pl-9 pr-3 text-sm text-[#F4F5F7] placeholder-[#6B7280] focus:border-amber-500/70 focus:outline-none"
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 divide-y divide-[#1E232D] overflow-y-auto max-h-[620px]">
        {isLoading ? (
          <div className="space-y-4 p-5" aria-label="Cargando historial">
            {[1, 2, 3].map((row) => (
              <div key={row} className="animate-pulse space-y-2 py-2">
                <div className="h-4 w-3/4 rounded bg-[#1E232D]" />
                <div className="h-3 w-1/2 rounded bg-[#1A1E26]" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#262B36] bg-[#0F1217] text-[#9CA3AF]">
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-sm font-semibold text-[#F4F5F7]">
              Tu historial está vacío
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#9CA3AF]">
              Cada audio MP3 que generes se guardará automáticamente aquí en tu navegador para volver a escucharlo o descargarlo sin gastar datos.
            </p>
            <button
              type="button"
              onClick={onLoadSample}
              className="mt-5 rounded-lg border border-[#2D3340] bg-[#1A1E26] px-4 py-2 text-xs font-medium text-[#F4F5F7] hover:border-amber-500/60 transition-colors cursor-pointer"
            >
              Cargar texto de ejemplo
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-[#9CA3AF]">
              No hay audios que coincidan con “{searchQuery}”.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isActive = item.id === activeItemId;
            const isItemPlaying = isActive && isPlaying;

            return (
              <div
                key={item.id}
                data-testid="history-item"
                className={`group flex items-start justify-between gap-3 px-5 py-4 transition-colors ${
                  isActive ? 'bg-[#191E26]' : 'hover:bg-[#171B22]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onPlayItem(item)}
                    aria-label={
                      isItemPlaying
                        ? `Pausar ${item.title}`
                        : `Reproducir ${item.title}`
                    }
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      isActive
                        ? 'border-amber-500/60 bg-amber-500 text-[#0B0D10]'
                        : 'border-[#262B36] bg-[#0F1217] text-[#F4F5F7] hover:border-amber-500/50'
                    }`}
                  >
                    {isItemPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current ml-0.5" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#F4F5F7]">
                      {item.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9CA3AF]">
                      <span>{item.voiceName}</span>
                      {item.presetLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.presetLabel}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDuration(item.durationSeconds)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatBytes(item.byteSize)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTimestamp(item.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadTextToEditor(item)}
                    title="Cargar texto en el editor"
                    aria-label={`Cargar texto de ${item.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-[#232834] hover:text-[#F4F5F7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDownloadItem(item)}
                    title="Descargar MP3"
                    aria-label={`Descargar MP3 de ${item.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-[#232834] hover:text-amber-400 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    title="Eliminar del historial"
                    aria-label={`Eliminar ${item.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-rose-500/10 hover:text-rose-400 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};

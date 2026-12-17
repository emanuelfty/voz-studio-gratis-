import { Download, Monitor } from 'lucide-react';
import React from 'react';

interface TopBarProps {
  activeSection: 'studio' | 'history';
  onSelectSection: (section: 'studio' | 'history') => void;
  onOpenVoices: () => void;
  onOpenDesktopGuide: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  onTriggerInstall: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onSelectSection,
  onOpenVoices,
  onOpenDesktopGuide,
  isInstallable,
  isInstalled,
  onTriggerInstall,
}) => {
  return (
    <header className="border-b border-[#232832] bg-[#0B0D10]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-4 py-3.5 sm:px-8">
        <a
          href="#estudio"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('studio');
          }}
          className="font-display text-lg font-bold tracking-tight text-[#F4F5F7] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md"
        >
          VozLocal
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9CA3AF]"
        >
          <button
            type="button"
            onClick={() => onSelectSection('studio')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeSection === 'studio'
                ? 'border-amber-500 text-[#F4F5F7]'
                : 'border-transparent hover:text-[#F4F5F7]'
            }`}
          >
            Estudio
          </button>
          <button
            type="button"
            onClick={onOpenVoices}
            className="py-1 border-b-2 border-transparent hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Voces
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('history')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeSection === 'history'
                ? 'border-amber-500 text-[#F4F5F7]'
                : 'border-transparent hover:text-[#F4F5F7]'
            }`}
          >
            Historial
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {isInstallable && !isInstalled ? (
            <button
              type="button"
              onClick={onTriggerInstall}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1A1E26] border border-[#2D3340] px-3.5 py-2 text-xs font-medium text-[#F4F5F7] hover:border-amber-500/60 hover:bg-[#202530] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <Download className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              Instalar en escritorio
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenDesktopGuide}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1A1E26] border border-[#2D3340] px-3.5 py-2 text-xs font-medium text-[#F4F5F7] hover:border-amber-500/60 hover:bg-[#202530] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <Monitor className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              {isInstalled ? 'App de escritorio' : 'Acceso escritorio'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

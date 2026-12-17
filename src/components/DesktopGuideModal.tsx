import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FolderDown,
  Laptop,
  Loader2,
  Monitor,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';

interface DesktopGuideModalProps {
  isOpen: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
  onClose: () => void;
}

const LOCAL_COMMANDS = `npm install\nnpm run build\nnpm start`;

export const DesktopGuideModal: React.FC<DesktopGuideModalProps> = ({
  isOpen,
  isInstallable,
  isInstalled,
  isIOS,
  onInstall,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  const isInIframe = useMemo(() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

  const appOriginUrl =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(LOCAL_COMMANDS);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDownloadZip = async () => {
    setIsDownloadingZip(true);
    setZipError(null);
    try {
      const res = await fetch('/api/project/download');
      if (!res.ok) {
        throw new Error('No se pudo preparar la descarga.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'VozLocal-Laptop.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch {
      setZipError('No se pudo descargar el paquete en este momento. Intenta de nuevo.');
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const handleDownloadShortcut = () => {
    const shortcutContent = `[InternetShortcut]\r\nURL=${appOriginUrl}/\r\n`;
    const blob = new Blob([shortcutContent], { type: 'application/internet-shortcut' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'VozLocal.url';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="desktop-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-[#262B36] bg-[#13161C] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="desktop-guide-title"
              className="font-display text-lg font-semibold text-[#F4F5F7]"
            >
              Descargar e instalar en tu laptop
            </h2>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Descarga la app completa en tu computadora o instálala directo en el escritorio.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de escritorio"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-[#1E232D] hover:text-[#F4F5F7] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Option 1: Direct ZIP Download for Laptop */}
          <div className="rounded-lg border border-amber-500/35 bg-[#0F1217] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F5F7]">
              <Laptop className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>1. Descargar app completa para tu laptop (.zip)</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
              Descarga todo el programa listo para usar en tu carpeta de Escritorio (con Node.js instalado). Incluye lanzador de doble clic{' '}
              <span className="font-mono text-[#F4F5F7]">VozLocal.bat</span> (Windows) y{' '}
              <span className="font-mono text-[#F4F5F7]">VozLocal.command</span> (Mac).
            </p>

            {zipError && (
              <p role="alert" className="mt-2 text-xs text-rose-400">
                {zipError}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={isDownloadingZip}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-[#0B0D10] hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isDownloadingZip ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FolderDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isDownloadingZip ? 'Empaquetando...' : 'Descargar VozLocal (.zip)'}
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3340] bg-[#161A22] px-3 py-2 text-xs font-medium text-[#F4F5F7] hover:border-amber-500/50 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                    Comandos copiados
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    Copiar comandos
                  </>
                )}
              </button>
            </div>

            <p className="mt-2.5 text-[11px] text-[#9CA3AF]">
              Al descomprimir, haz doble clic en <span className="font-mono text-[#D1D5DB]">VozLocal.bat</span> y se abrirá sola en{' '}
              <span className="font-mono text-[#D1D5DB]">http://localhost:3000</span>.
            </p>
          </div>

          {/* Option 2: PWA Desktop App + Direct Shortcut */}
          <div className="rounded-lg border border-[#262B36] bg-[#0F1217] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F5F7]">
              <Monitor className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>2. Acceso directo inmediato en escritorio</span>
            </div>

            {isInstalled ? (
              <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
                VozLocal ya se está ejecutando como aplicación independiente en tu escritorio.
              </p>
            ) : isInstallable ? (
              <div className="mt-2.5">
                <p className="text-xs leading-relaxed text-[#9CA3AF]">
                  Instala la ventana independiente en tu escritorio y barra de tareas con un clic:
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await onInstall();
                      if (ok) onClose();
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2D3340] bg-[#161A22] px-3.5 py-2 text-xs font-medium text-[#F4F5F7] hover:border-amber-500/50 transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    Instalar en escritorio
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadShortcut}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2D3340] bg-[#161A22] px-3.5 py-2 text-xs font-medium text-[#F4F5F7] hover:border-amber-500/50 transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    Acceso directo (.url)
                  </button>
                </div>
              </div>
            ) : isIOS ? (
              <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
                En Safari, toca <strong>Compartir</strong> y elige <strong>Añadir a la pantalla de inicio</strong>.
              </p>
            ) : (
              <div className="mt-2.5 space-y-3">
                <p className="text-xs leading-relaxed text-[#9CA3AF]">
                  {isInIframe
                    ? 'Ábrela en su propia pestaña y haz clic en el ícono de Instalar en la barra de Chrome/Edge (o menú ⋮ → Guardar y compartir → Instalar VozLocal).'
                    : 'En Chrome o Edge, haz clic en el ícono de Instalar en la barra de direcciones (o menú ⋮ → Guardar y compartir → Instalar VozLocal).'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {isInIframe && (
                    <a
                      href={`${appOriginUrl}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-[#2D3340] bg-[#161A22] px-3.5 py-2 text-xs font-medium text-[#F4F5F7] hover:border-amber-500/50 transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      Abrir en pestaña para instalar
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleDownloadShortcut}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2D3340] bg-[#161A22] px-3.5 py-2 text-xs font-medium text-[#F4F5F7] hover:border-amber-500/50 transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    Acceso directo (.url)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

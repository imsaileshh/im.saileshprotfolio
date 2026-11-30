'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowUpRight,
  Globe,
  Lock, 
  RotateCw, 
  X,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import { useIframePreview } from '@/hooks/useIframePreview';
import { useModalScrollProgress } from '@/components/ui/ScrollProgressContext';

export interface LivePreviewModalProps {
  open?: boolean;
  isOpen?: boolean;
  title: string;
  url: string;
  onClose: () => void;
}

export function LivePreviewModal({
  open,
  isOpen: propIsOpen,
  title,
  url,
  onClose,
}: LivePreviewModalProps) {
  const isOpen = Boolean(open ?? propIsOpen);

  const [mounted, setMounted] = useState(false);

  const modalContainerRef = useRef<HTMLDivElement>(null);

  useModalScrollProgress(isOpen, modalContainerRef, { hideGlobalBar: true });

  useEffect(() => {
    setMounted(true);
  }, []);

  const normalizedLiveUrl = (() => {
    if (!url) return '';
    let finalUrl = url.trim();
    if (!/^https?:\/\//i.test(finalUrl)) {
      finalUrl = `https://${finalUrl}`;
    }
    if (finalUrl.includes('figma.com') && !finalUrl.includes('embed')) {
      return `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(finalUrl)}`;
    }
    return finalUrl;
  })();

  const displayUrl = (() => {
    try {
      if (!url) return '';
      const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
      const host = parsed.hostname.replace(/^www\./, '');
      const path = parsed.pathname !== '/' ? parsed.pathname : '';
      return host + path;
    } catch {
      return (url || '').replace(/^https?:\/\//, '').replace(/^www\./, '');
    }
  })();

  const { iframeKey, isLoading, hasError, progressBarRef, refresh, finish } =
    useIframePreview(mounted && isOpen, normalizedLiveUrl);

  useEffect(() => {
    if (!(mounted && isOpen)) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mounted, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);
  if (!mounted || !isOpen) return null;

  const modalContent = (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-[9999] flex items-center justify-center p-0 sm:p-4 md:p-6 overflow-hidden select-none"
        role="dialog"
        aria-modal="true"
        aria-label={title ? `${title} — Live Preview` : 'Live Preview'}
      >
        {/* Dimmed Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm cursor-pointer"
          onClick={onClose}
        />

        {/* Browser Window Container */}
        <motion.div
          ref={modalContainerRef}
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: 10 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 flex flex-col bg-[#0f1013] border border-white/10 sm:rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden w-full h-[100dvh] sm:w-[95vw] sm:max-w-[1450px] sm:h-[90vh]"
        >
          {/* Browser toolbar sits below the site on phones. */}
          <header className="order-last sm:order-none shrink-0 bg-[#141519] sm:bg-[#202124] border-t sm:border-t-0 sm:border-b border-white/[0.08] z-20 flex flex-col pb-[env(safe-area-inset-bottom,0px)] sm:pb-0">
            <div className="flex items-center justify-between px-2 sm:px-3 h-14 sm:h-10 gap-1 sm:grid sm:grid-cols-[1fr_minmax(0,42%)_1fr] sm:gap-3">
              
              {/* Left Controls */}
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close live preview"
                  title="Close live preview"
                  className="group grid size-5 place-items-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
                >
                  <span className="grid size-3 place-items-center rounded-full bg-[#ff5f57]">
                    <X size={9} className="text-black/70 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" />
                  </span>
                </button>
                <span aria-hidden="true" className="size-3 rounded-full bg-[#febc2e]" />
                <span aria-hidden="true" className="size-3 rounded-full bg-[#28c840]" />
              </div>

              {/* Center Address Bar Pill */}
              <div className="flex-1 w-full flex items-center justify-center min-w-0">
                <div className="w-full min-w-0 flex items-center gap-2 pl-3 pr-1 sm:px-2 rounded-full sm:rounded-md bg-white/[0.08] sm:bg-[#343538] border border-white/[0.08] text-xs text-zinc-300">
                  <Lock size={12} className="text-zinc-400 shrink-0" />
                  <span className="truncate flex-1 text-center text-[13px] sm:font-mono sm:text-xs text-zinc-200">
                    {displayUrl}
                  </span>
                  <button
                    type="button"
                    onClick={refresh}
                    aria-label="Refresh preview"
                    title="Reload live website"
                    className="grid size-11 sm:size-6 shrink-0 place-items-center rounded-full sm:rounded text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <RotateCw size={13} className={isLoading ? 'animate-spin' : ''} />
                  </button>
                </div>
              </div>

              {/* Right Controls */}
              <div className="flex items-center sm:justify-end sm:gap-2 shrink-0">
                <a
                  href={normalizedLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open site in new tab"
                  className="inline-flex size-11 sm:size-auto items-center justify-center gap-1 sm:px-2.5 sm:py-1.5 rounded-full sm:rounded-lg text-xs font-medium text-zinc-200 hover:text-accent hover:bg-white/10 transition-colors"
                  title="Open site in new tab"
                >
                  <span className="hidden sm:inline">Open Site</span>
                  <ArrowUpRight size={14} />
                </a>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close live preview"
                  className="flex sm:hidden size-11 items-center justify-center rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

            </div>

            {/* 2px Navbar Loading Progress Line */}
            <div className="order-first sm:order-none h-[2px] w-full overflow-hidden bg-black/40 relative shrink-0" aria-hidden="true">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-accent shadow-[0_0_8px_var(--accent,#2dd4bf)]"
                style={{
                  transform: 'scaleX(0)',
                  opacity: 0,
                  willChange: 'transform, opacity',
                  transition: 'transform 120ms ease-out, opacity 200ms ease-out',
                }}
              />
            </div>
          </header>

          {/* Viewport Area */}
          <div className="min-h-0 flex-1 w-full h-full relative bg-[#090a0d] flex flex-col overflow-hidden">
            {!hasError ? (
              <iframe
                key={`${normalizedLiveUrl}:${iframeKey}`}
                src={normalizedLiveUrl}
                title={title || 'Live Website Preview'}
                onLoad={() => finish(false)}
                onError={() => finish(true)}
                className="w-full h-full flex-1 border-0 bg-white"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              /* Minimal Blocked Website Fallback */
              <div className="flex flex-col items-center justify-center h-full w-full p-6 text-center text-zinc-300 my-auto">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.05] border border-white/10 mb-4 text-accent">
                  <Globe size={24} />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-white mb-1.5">
                  Embedded viewing unavailable
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 max-w-sm mb-6 leading-relaxed">
                  The preview could not load. Try Reload or open the site in a new tab.
                </p>
                <a
                  href={normalizedLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-black font-semibold text-xs sm:text-sm hover:brightness-110 transition-all shadow-md shadow-accent/20"
                >
                  <span>Open Site</span>
                  <ArrowUpRight size={15} />
                </a>
              </div>
            )}
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
}

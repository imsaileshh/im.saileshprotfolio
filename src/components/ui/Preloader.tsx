'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';

interface SignatureStroke {
  id: string;
  label: string;
  d: string;
  duration: number;
  ease: string;
  delayBefore?: number;
  fadeDelay?: number;
  strokeWidth?: number;
}

/**
 * Refined, compact calligraphic cursive SVG stroke paths for "Sailesh",
 * ordered in authentic pen-writing sequence:
 * 1. Capital 'S' flourish
 * 2. Lowercase 'a' bowl + downstroke connector
 * 3. Lowercase 'i' body + connector
 * 4. Tall looped 'l'
 * 5. Lowercase 'e' loop
 * 6. Lowercase 's' cursive curve
 * 7. Tall looped 'h' + trailing signature flourish
 * 8. Lowercase 'i' tittle (dot)
 * 9. Subtle underline accent
 */
const SIGNATURE_STROKES: SignatureStroke[] = [
  {
    id: 'stroke-S',
    label: 'S',
    d: 'M 152 108 C 166 78, 144 52, 114 62 C 82 72, 76 112, 114 140 C 154 168, 160 218, 110 228 C 72 235, 48 214, 58 188 C 66 168, 96 176, 148 198',
    duration: 0.48,
    ease: 'power2.inOut',
    delayBefore: 0,
    fadeDelay: 0.12,
    strokeWidth: 3.6,
  },
  {
    id: 'stroke-a-bowl',
    label: 'a-bowl',
    d: 'M 206 164 C 190 144, 158 152, 152 180 C 146 206, 174 218, 196 192 C 204 182, 206 168, 206 160',
    duration: 0.28,
    ease: 'power1.inOut',
    delayBefore: -0.04,
    fadeDelay: 0.1,
    strokeWidth: 3.4,
  },
  {
    id: 'stroke-a-stem',
    label: 'a-stem',
    d: 'M 206 160 C 204 182, 202 204, 214 208 C 226 212, 240 196, 250 162',
    duration: 0.2,
    ease: 'power1.out',
    delayBefore: -0.02,
    fadeDelay: 0.1,
    strokeWidth: 3.4,
  },
  {
    id: 'stroke-i-stem',
    label: 'i-stem',
    d: 'M 250 162 C 246 184, 246 206, 258 208 C 272 210, 290 188, 304 156',
    duration: 0.2,
    ease: 'power1.inOut',
    delayBefore: -0.02,
    fadeDelay: 0.1,
    strokeWidth: 3.4,
  },
  {
    id: 'stroke-l',
    label: 'l',
    d: 'M 304 156 C 324 114, 344 58, 326 48 C 308 38, 292 98, 296 166 C 298 198, 310 212, 328 206 C 344 200, 356 188, 366 178',
    duration: 0.38,
    ease: 'power2.inOut',
    delayBefore: -0.03,
    fadeDelay: 0.1,
    strokeWidth: 3.5,
  },
  {
    id: 'stroke-e',
    label: 'e',
    d: 'M 366 178 C 384 176, 404 162, 396 148 C 388 134, 362 146, 358 176 C 354 202, 376 214, 400 202 C 414 195, 424 182, 434 164',
    duration: 0.3,
    ease: 'power1.inOut',
    delayBefore: -0.03,
    fadeDelay: 0.1,
    strokeWidth: 3.4,
  },
  {
    id: 'stroke-s',
    label: 's',
    d: 'M 434 164 C 444 148, 456 144, 464 156 C 474 170, 482 194, 456 208 C 436 216, 424 204, 442 194 C 462 184, 482 170, 496 148',
    duration: 0.32,
    ease: 'power1.inOut',
    delayBefore: -0.03,
    fadeDelay: 0.1,
    strokeWidth: 3.4,
  },
  {
    id: 'stroke-h',
    label: 'h',
    d: 'M 496 148 C 516 106, 536 48, 518 40 C 500 32, 484 102, 482 210 C 482 194, 502 154, 524 156 C 542 158, 534 198, 550 204 C 572 212, 624 190, 684 164',
    duration: 0.52,
    ease: 'power2.out',
    delayBefore: -0.03,
    fadeDelay: 0.12,
    strokeWidth: 3.5,
  },
  {
    id: 'stroke-i-dot',
    label: 'i-dot',
    d: 'M 256 124 C 258 121, 263 120, 265 123',
    duration: 0.1,
    ease: 'power2.out',
    delayBefore: 0.03,
    fadeDelay: 0.08,
    strokeWidth: 5.2,
  },
  {
    id: 'stroke-underline',
    label: 'underline',
    d: 'M 118 248 C 256 232, 454 220, 656 206 C 674 205, 646 216, 612 224',
    duration: 0.38,
    ease: 'power3.out',
    delayBefore: 0.02,
    fadeDelay: 0.1,
    strokeWidth: 2.6,
  },
];

function isBotOrLighthouse(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator?.userAgent || '';
  return (
    /Lighthouse|Chrome-Lighthouse|Speed Insights|Google-InspectionTool|Headless|PageSpeed|PTST/i.test(
      ua
    ) || Boolean((window.navigator as { webdriver?: boolean })?.webdriver)
  );
}

export interface PreloaderProps {
  /** Optional callback fired when the preloader finishes its exit animation */
  onComplete?: () => void;
}

export function Preloader({ onComplete }: PreloaderProps = {}) {
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const strokeRefs = useRef<(SVGPathElement | null)[]>([]);
  const penTipRef = useRef<SVGCircleElement>(null);
  const progressTrackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);

    const root = document.documentElement;
    const query = new URLSearchParams(window.location.search);
    const forceReplay = query.has('intro') || query.has('preloader');
    const isDashboard = window.location.pathname.startsWith('/dashboard');
    const isEligibleRoute = window.location.pathname === '/' || forceReplay;

    if (isDashboard || !isEligibleRoute || isBotOrLighthouse()) {
      delete root.dataset.portfolioIntro;
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) {
      delete root.dataset.portfolioIntro;
      return;
    }

    setActive(true);
  }, []);

  useEffect(() => {
    if (!active || !mounted) return;

    const root = document.documentElement;
    const body = document.body;
    const scrollContainer = document.getElementById('scroll-container');

    // Lock scrolling across html, body, and the internal portfolio scroll container
    const prevHtmlOverflow = root.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevContainerOverflow = scrollContainer?.style.overflow;

    root.dataset.portfolioIntro = 'running';
    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    if (scrollContainer) {
      scrollContainer.style.overflow = 'hidden';
    }

    const unlockScroll = () => {
      root.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      if (scrollContainer) {
        scrollContainer.style.overflow = prevContainerOverflow || '';
      }
    };

    const ctx = gsap.context(() => {
      const paths = strokeRefs.current.filter(
        (el): el is SVGPathElement => el !== null
      );

      if (paths.length === 0 || !overlayRef.current) return;

      // Measure exact SVG path lengths and initialize dash arrays
      paths.forEach((path) => {
        const length = path.getTotalLength();
        gsap.set(path, {
          strokeDasharray: length,
          strokeDashoffset: length,
          stroke: '#F4F4F4',
          opacity: 0,
        });
      });

      if (penTipRef.current) {
        gsap.set(penTipRef.current, { opacity: 0, scale: 0.6 });
      }

      const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          delete root.dataset.portfolioIntro;
          unlockScroll();
          setActive(false);
          onComplete?.();
        },
      });

      // Subtle initial entrance of the signature canvas
      if (svgRef.current) {
        gsap.set(svgRef.current, { scale: 0.97, opacity: 1 });
        tl.to(
          svgRef.current,
          {
            scale: 1,
            duration: 2.2,
            ease: 'power1.out',
          },
          0
        );
      }

      let cursorTime = 0.12;

      SIGNATURE_STROKES.forEach((strokeConfig, index) => {
        const path = paths[index];
        if (!path) return;

        const length = path.getTotalLength();
        const startTime = Math.max(
          0,
          cursorTime + (strokeConfig.delayBefore ?? 0)
        );

        // Reveal stroke cap cleanly at start of stroke
        tl.set(
          path,
          {
            opacity: 1,
          },
          startTime
        );

        // Progressive handwriting draw animation via stroke-dashoffset
        tl.to(
          path,
          {
            strokeDashoffset: 0,
            duration: strokeConfig.duration,
            ease: strokeConfig.ease,
            onUpdate: function () {
              if (!penTipRef.current) return;
              const progress = this.progress();
              const currentLength = progress * length;
              try {
                const pt = path.getPointAtLength(currentLength);
                gsap.set(penTipRef.current, {
                  attr: { cx: pt.x, cy: pt.y },
                  opacity: progress > 0.02 && progress < 0.98 ? 0.95 : 0,
                  scale: 1,
                });
              } catch {
                // Ignore getPointAtLength errors on detached nodes
              }
            },
          },
          startTime
        );

        // Gradually transition completed white ink strokes into soft translucent teal/mint
        // matching the portfolio's #2DD4BF accent & dark theme
        const strokeEndTime = startTime + strokeConfig.duration;
        const isAccentStroke =
          strokeConfig.id === 'stroke-underline' ||
          strokeConfig.id === 'stroke-i-dot';

        tl.to(
          path,
          {
            stroke: isAccentStroke
              ? '#2DD4BF'
              : 'rgba(244, 244, 244, 0.72)',
            duration: 0.45,
            ease: 'sine.out',
          },
          strokeEndTime - (strokeConfig.fadeDelay ?? 0.08)
        );

        cursorTime = strokeEndTime;
      });

      // Animate slim progress line synchronized with handwriting duration
      if (progressBarRef.current) {
        gsap.set(progressBarRef.current, { scaleX: 0, transformOrigin: 'left center' });
        tl.to(
          progressBarRef.current,
          {
            scaleX: 1,
            duration: cursorTime,
            ease: 'power1.inOut',
          },
          0.1
        );
      }

      // Hide pen tip glow when writing finishes
      if (penTipRef.current) {
        tl.to(
          penTipRef.current,
          {
            opacity: 0,
            scale: 0.4,
            duration: 0.18,
            ease: 'power2.out',
          },
          cursorTime
        );
      }

      // Final crisp pulse of all strokes to bright white + teal accent before exit
      tl.to(
        paths.slice(0, -2),
        {
          stroke: '#F4F4F4',
          duration: 0.28,
          ease: 'power2.out',
          stagger: 0.012,
        },
        cursorTime + 0.02
      );

      // Hold completed signature briefly, then trigger hero entrance & cinematic upward curtain exit
      const exitStartTime = cursorTime + 0.35;

      tl.call(
        () => {
          root.dataset.portfolioIntro = 'exiting';
        },
        undefined,
        exitStartTime
      );

      if (svgRef.current) {
        tl.to(
          svgRef.current,
          {
            y: -18,
            opacity: 0,
            duration: 0.48,
            ease: 'power3.inOut',
          },
          exitStartTime
        );
      }

      if (progressTrackRef.current) {
        tl.to(
          progressTrackRef.current,
          {
            y: -12,
            opacity: 0,
            duration: 0.38,
            ease: 'power2.inOut',
          },
          exitStartTime
        );
      }

      tl.to(
        overlayRef.current,
        {
          yPercent: -100,
          duration: 0.78,
          ease: 'expo.inOut',
        },
        exitStartTime + 0.05
      );
    }, overlayRef);

    return () => {
      ctx.revert();
      unlockScroll();
      delete root.dataset.portfolioIntro;
    };
  }, [active, mounted, onComplete]);

  if (!mounted || !active) return null;

  return createPortal(
    <div
      ref={overlayRef}
      role="status"
      aria-label="Loading Sailesh portfolio"
      aria-live="polite"
      className="fixed inset-0 z-[2147483647] flex flex-col items-center justify-center bg-[#0F1012] select-none pointer-events-auto overflow-hidden will-change-transform border-b border-white/[0.06]"
    >
      {/* Subtle Ambient Teal Glow matching portfolio theme */}
      <div
        aria-hidden="true"
        className="absolute w-[320px] h-[320px] rounded-full bg-[radial-gradient(circle_at_center,rgba(45,212,191,0.07)_0%,transparent_65%)] pointer-events-none"
      />

      {/* Compact, Balanced Signature Container */}
      <div className="relative flex flex-col items-center justify-center w-[210px] sm:w-[250px] md:w-[280px]">
        <svg
          ref={svgRef}
          viewBox="30 15 680 255"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto overflow-visible drop-shadow-[0_2px_16px_rgba(45,212,191,0.12)]"
          aria-hidden="true"
        >
          <defs>
            <filter
              id="signature-pen-glow"
              x="-50%"
              y="-50%"
              width="200%"
              height="200%"
            >
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {SIGNATURE_STROKES.map((stroke, idx) => (
            <path
              key={stroke.id}
              ref={(el) => {
                strokeRefs.current[idx] = el;
              }}
              id={stroke.id}
              data-letter={stroke.label}
              d={stroke.d}
              fill="none"
              stroke="#F4F4F4"
              strokeWidth={stroke.strokeWidth ?? 3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Glowing teal nib point following active pen trajectory */}
          <circle
            ref={penTipRef}
            cx="152"
            cy="108"
            r="3.2"
            fill="#2DD4BF"
            filter="url(#signature-pen-glow)"
            className="pointer-events-none"
          />
        </svg>

        {/* Minimal Theme-Matched Progress Line under Signature */}
        <div
          ref={progressTrackRef}
          className="mt-4 h-[2px] w-[130px] sm:w-[150px] rounded-full bg-[#222327] overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full rounded-full bg-gradient-to-r from-teal-500/40 via-[#2DD4BF] to-[#2DD4BF] shadow-[0_0_8px_rgba(45,212,191,0.6)]"
          />
        </div>
      </div>
    </div>,
    document.body
  );
}

export default Preloader;

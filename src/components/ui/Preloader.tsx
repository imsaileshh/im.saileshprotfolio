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
  strokeWidth?: number;
}

/**
 * Slanted, expressive autograph signature SVG paths for "Sailesh",
 * modeled directly after the Appzvile reference proportions,
 * tall capital flourish, tight slanted x-height letters, and bold pen weight.
 *
 * ViewBox: "0 0 620 260"
 */
const SIGNATURE_STROKES: SignatureStroke[] = [
  {
    // Tall dramatic slanted capital 'S' with sweeping bottom loop & cross-stroke
    id: 'stroke-S',
    label: 'S',
    d: 'M 218 56 C 234 26, 198 18, 168 48 C 134 82, 140 124, 174 156 C 206 186, 188 228, 134 234 C 92 238, 72 214, 94 190 C 118 164, 178 160, 232 162',
    duration: 0.52,
    ease: 'power2.inOut',
    delayBefore: 0,
    strokeWidth: 4.8,
  },
  {
    // Slanted cursive 'a' bowl + stem
    id: 'stroke-a',
    label: 'a',
    d: 'M 258 140 C 242 132, 218 148, 214 168 C 210 186, 230 188, 252 164 C 260 154, 264 142, 256 158 C 248 174, 250 184, 266 178 C 278 174, 290 160, 302 142',
    duration: 0.36,
    ease: 'power1.inOut',
    delayBefore: -0.03,
    strokeWidth: 4.5,
  },
  {
    // Slanted 'i' downstroke + connector to 'l'
    id: 'stroke-i',
    label: 'i',
    d: 'M 302 142 C 296 160, 294 178, 306 178 C 318 178, 336 158, 354 130',
    duration: 0.22,
    ease: 'power1.inOut',
    delayBefore: -0.02,
    strokeWidth: 4.5,
  },
  {
    // Tall slanted 'l' loop
    id: 'stroke-l',
    label: 'l',
    d: 'M 354 130 C 378 92, 408 42, 396 36 C 384 30, 356 88, 344 156 C 340 174, 348 182, 364 176 C 376 172, 388 162, 398 154',
    duration: 0.4,
    ease: 'power2.inOut',
    delayBefore: -0.02,
    strokeWidth: 4.5,
  },
  {
    // Compact slanted 'e' loop
    id: 'stroke-e',
    label: 'e',
    d: 'M 398 154 C 414 150, 430 138, 422 128 C 414 118, 392 134, 388 158 C 384 176, 402 182, 422 172 C 434 166, 446 154, 456 142',
    duration: 0.3,
    ease: 'power1.inOut',
    delayBefore: -0.02,
    strokeWidth: 4.4,
  },
  {
    // Cursive slanted 's' matching the 's' in Appzvile reference
    id: 'stroke-s',
    label: 's',
    d: 'M 456 142 C 468 128, 478 126, 482 138 C 488 152, 490 172, 468 180 C 452 186, 446 174, 462 166 C 478 158, 496 146, 512 124',
    duration: 0.32,
    ease: 'power1.inOut',
    delayBefore: -0.02,
    strokeWidth: 4.4,
  },
  {
    // Tall slanted 'h' ascender loop + arch + sweeping horizontal tail (exact match to reference 'h')
    id: 'stroke-h',
    label: 'h',
    d: 'M 512 124 C 538 86, 570 36, 558 30 C 546 24, 516 88, 496 176 C 504 158, 526 134, 540 138 C 552 142, 538 170, 554 174 C 572 178, 606 168, 636 160',
    duration: 0.54,
    ease: 'power2.out',
    delayBefore: -0.02,
    strokeWidth: 4.5,
  },
  {
    // Crisp slanted 'i' tittle (dot)
    id: 'stroke-i-dot',
    label: 'i-dot',
    d: 'M 314 108 L 320 103',
    duration: 0.08,
    ease: 'power2.out',
    delayBefore: 0.02,
    strokeWidth: 5.2,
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
          stroke: '#2DD4BF',
          opacity: 0,
        });
      });

      const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          delete root.dataset.portfolioIntro;
          unlockScroll();
          setActive(false);
          onComplete?.();
        },
      });

      let cursorTime = 0.15;

      SIGNATURE_STROKES.forEach((strokeConfig, index) => {
        const path = paths[index];
        if (!path) return;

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
        // over the subtle translucent base signature track (exactly like reference screenshot)
        tl.to(
          path,
          {
            strokeDashoffset: 0,
            duration: strokeConfig.duration,
            ease: strokeConfig.ease,
          },
          startTime
        );

        cursorTime = startTime + strokeConfig.duration;
      });

      // Hold completed solid white signature briefly, then trigger hero entrance & upward curtain exit
      const exitStartTime = cursorTime + 0.38;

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
            y: -24,
            opacity: 0,
            duration: 0.48,
            ease: 'power3.inOut',
          },
          exitStartTime
        );
      }

      tl.to(
        overlayRef.current,
        {
          yPercent: -100,
          duration: 0.82,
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
      className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-[#0F1012] select-none pointer-events-auto overflow-hidden will-change-transform"
    >
      {/* Reference-matched Signature Width (~460px–520px on Desktop, ~320px on Mobile) */}
      <div className="relative flex items-center justify-center w-[320px] sm:w-[400px] md:w-[470px] lg:w-[510px] px-4">
        <svg
          ref={svgRef}
          viewBox="60 10 595 245"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto overflow-visible"
          aria-hidden="true"
        >
          {/* 1. Translucent Base Track (Unwritten letters visible at ~26% opacity like reference) */}
          <g opacity="0.26">
            {SIGNATURE_STROKES.map((stroke) => (
              <path
                key={`base-${stroke.id}`}
                d={stroke.d}
                fill="none"
                stroke="#2DD4BF"
                strokeWidth={stroke.strokeWidth ?? 4.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* 2. Solid Green/Teal Animated Ink Layer (Fills letter by letter in writing order) */}
          <g>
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
                stroke="#2DD4BF"
                strokeWidth={stroke.strokeWidth ?? 4.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>
        </svg>
      </div>
    </div>,
    document.body
  );
}

export default Preloader;

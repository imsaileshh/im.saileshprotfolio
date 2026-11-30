'use client';

import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { SpecializingInSection } from './SpecializingInSection';

import type { HeroSectionConfig, SpecializingInSectionConfig } from '@/types/homepage-cms';

interface HomeHeroProps {
  heroContent?: Partial<HeroSectionConfig> | null;
  specializingIn?: Partial<SpecializingInSectionConfig> | null;
}

function renderHeadingWithHighlight(
  heading: string,
  highlight: string,
  highlightColor?: string
) {
  if (!highlight || !heading.includes(highlight)) {
    return <span>{heading}</span>;
  }
  const parts = heading.split(highlight);
  return (
    <>
      {parts[0]}
      <span
        className="text-accent"
        style={highlightColor ? { color: highlightColor } : undefined}
      >
        {highlight}
      </span>
      {parts.slice(1).join(highlight)}
    </>
  );
}

export function HomeHero({ heroContent, specializingIn }: HomeHeroProps) {
  const shouldReduceMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(false);

  // Content defaults conforming to the reference specification
  const content = {
    eyebrow: heroContent?.eyebrow || 'UI/UX DESIGNER · FRONTEND DEVELOPER',
    heading: heroContent?.heading || "Hey, I'm Sailesh P!",
    headingHighlight: heroContent?.headingHighlight || 'Sailesh P!',
    tagline: heroContent?.tagline || 'Designing experiences. Building digital products.',
    description:
      heroContent?.description ||
      heroContent?.description2 ||
      "I'm a UI/UX Designer and Frontend Developer focused on creating intuitive user experiences and high-performance web applications.",
    headingFontFamily: heroContent?.headingFontFamily || '"Helvetica Neue", Helvetica, Arial, sans-serif',
    headingFontWeight: heroContent?.headingFontWeight || '600',
    headingFontSize: 'clamp(28px, 3.2vw, 38px)',
    headingColor: heroContent?.headingColor || '',
    highlightColor: heroContent?.highlightColor || '',
    imageUrl: heroContent?.imageUrl || '/images/profile/IMG_0871.jpg',
    profileName: heroContent?.profileLabels || 'SAILESH P.',
  };

  const specializingInConfig = specializingIn || heroContent?.specializingIn;

  const [imgSrc, setImgSrc] = useState(content.imageUrl);
  useEffect(() => {
    setImgSrc(content.imageUrl);
  }, [content.imageUrl]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const updateDesktop = () => setIsDesktop(media.matches);
    updateDesktop();
    media.addEventListener('change', updateDesktop);
    return () => media.removeEventListener('change', updateDesktop);
  }, []);

  // Desktop subtle ambient cursor glow
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { damping: 30, stiffness: 200 });
  const springY = useSpring(mouseY, { damping: 30, stiffness: 200 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!isDesktop || shouldReduceMotion) return;
    mouseX.set(e.nativeEvent.offsetX);
    mouseY.set(e.nativeEvent.offsetY);
  };

  if (heroContent && heroContent.visible === false) {
    return null;
  }

  // Split eyebrow on divider if present so first part is accent green and second part is muted gray (like reference)
  const eyebrowParts = content.eyebrow.split(/\s*[·|•]\s*/);

  return (
    <section
      id="home"
      onMouseMove={handleMouseMove}
      className="relative w-full pt-5 sm:pt-8 lg:pt-14 pb-6 sm:pb-10 lg:pb-16 px-4 sm:px-6 md:px-10 lg:px-16 overflow-hidden flex flex-col justify-center min-h-0"
    >
      {/* ── Background Editorial Typographic Watermark ── */}
      <div
        aria-hidden="true"
        className="hero-watermark absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none w-full max-w-[1040px] flex justify-center items-center overflow-hidden -z-10"
      />

      {/* ── Desktop Ambient Cursor Radial Glow ── */}
      {isDesktop && !shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          className="absolute w-[500px] h-[500px] rounded-full pointer-events-none -z-10 opacity-50"
          style={{
            x: springX,
            y: springY,
            translateX: '-50%',
            translateY: '-50%',
            willChange: 'transform',
            background:
              'radial-gradient(circle 250px at center, rgba(45,212,191,0.08) 0%, rgba(45,212,191,0.03) 35%, transparent 70%)',
          }}
        />
      )}

      {/* ── Main Hero Composition Grid (Matched to Reference Proportions & Centering) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-8 xl:gap-10 items-center w-full max-w-[1000px] mx-auto">
        {/* ── LEFT: Main Content & Headline (Col 1-7 on Desktop, Order 2 on Mobile) ── */}
        <div className="lg:col-span-7 flex flex-col items-start text-left z-10 order-2 lg:order-1">
          {/* Eyebrow Label: Reference split accent + divider + muted uppercase style */}
          <div className="inline-flex flex-wrap items-center gap-2.5 mb-2.5 sm:mb-3">
            {eyebrowParts.length > 1 ? (
              <>
                <span className="font-helvetica text-[10px] sm:text-[11px] font-semibold text-accent tracking-[0.14em] uppercase">
                  {eyebrowParts[0]}
                </span>
                <span className="text-[var(--border)] text-xs select-none">|</span>
                <span className="font-helvetica text-[10px] sm:text-[11px] font-medium text-[var(--text-muted)] tracking-[0.14em] uppercase">
                  {eyebrowParts.slice(1).join(' · ')}
                </span>
              </>
            ) : (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                <span className="font-helvetica text-[10px] sm:text-[11px] font-medium text-[var(--text-muted)] tracking-[0.14em] uppercase">
                  {content.eyebrow}
                </span>
              </>
            )}
          </div>

          {/* Primary Headline: Matched to reference font size (~36px–38px on desktop) and tight leading */}
          <h1
            data-intro-hero="heading"
            style={{
              fontFamily: content.headingFontFamily,
              fontWeight: content.headingFontWeight,
              fontSize: content.headingFontSize,
              letterSpacing: '-0.03em',
              color: content.headingColor || undefined,
            }}
            className="text-left mb-3.5 sm:mb-4 text-foreground leading-[1.15] tracking-[-0.03em]"
          >
            {renderHeadingWithHighlight(content.heading, content.headingHighlight, content.highlightColor)}
          </h1>

          {/* Unified Bio / Description Block: Reference 15px–16px size, 1.65 line-height, ~500px max-width */}
          <p
            data-intro-hero="description"
            className="font-helvetica text-[14.5px] sm:text-[15.5px] md:text-[16px] font-normal text-[var(--text-secondary)] leading-[1.68] max-w-none lg:max-w-[500px] mb-7 sm:mb-8 lg:mb-10"
          >
            {content.tagline ? `${content.tagline} ` : ''}
            {content.description}
          </p>

          {/* Specializing In Section (Typography Wordmarks with Icon + Text) */}
          <SpecializingInSection
            config={specializingInConfig}
            className="w-full"
          />
        </div>

        {/* ── RIGHT: Editorial Portrait Card (Col 8-12 on Desktop, Order 1 on Mobile) ── */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center w-full z-10 mt-1 sm:mt-2 lg:mt-0 order-1 lg:order-2">
          <div className="relative w-full max-w-[235px] xs:max-w-[250px] sm:max-w-[265px] lg:max-w-[275px] mx-auto lg:ml-auto lg:mr-0 group">
            {/* Top Badge: Floating Animation */}
            <div className="hero-float-badge absolute top-3 -left-2 sm:top-4 sm:-left-4 z-20 inline-flex items-center gap-1.5 bg-[var(--card)]/90 backdrop-blur-md text-foreground text-[11px] sm:text-xs font-semibold px-2.5 py-1 rounded-lg border border-border shadow-lg shadow-black/10 dark:shadow-black/30 transition-all duration-300 group-hover:border-accent/40 group-hover:shadow-accent/10 select-none">
              <span className="text-accent font-bold text-xs animate-pulse">⚡</span>
              <span>UI/UX &amp; Frontend</span>
            </div>

            {/* Location Badge: Floating Animation */}
            <div className="hero-float-badge-alt absolute bottom-4 -right-2 sm:bottom-6 sm:-right-4 z-20 inline-flex items-center gap-1.5 bg-[var(--card)]/90 backdrop-blur-md text-foreground text-[11px] sm:text-xs font-semibold px-2.5 py-1 rounded-lg border border-border shadow-lg shadow-black/10 dark:shadow-black/30 transition-all duration-300 group-hover:border-accent/40 group-hover:shadow-accent/10 select-none">
              <span className="text-accent text-xs">📍</span>
              <span>Kerala, India</span>
            </div>

            {/* Double-layered Portrait Frame (matching reference recessed outer border + inner rounded portrait) */}
            <div className="p-2 rounded-[20px] bg-white/[0.015] border border-white/[0.06] shadow-[0_20px_50px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:border-accent/30">
              <div className="relative w-full aspect-[3/4] rounded-[14px] overflow-hidden border border-border bg-[var(--card)]">
                <Image
                  src={imgSrc}
                  alt={content.profileName || 'Sailesh P'}
                  fill
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 480px) 235px, (max-width: 768px) 265px, 275px"
                  quality={85}
                  unoptimized={imgSrc.startsWith('/uploads/')}
                  onError={() => {
                    if (imgSrc !== '/images/profile/IMG_0871.jpg') {
                      setImgSrc('/images/profile/IMG_0871.jpg');
                    }
                  }}
                  className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />

                {/* Subtle Bottom Fade Gradient */}
                <div className="absolute inset-x-0 bottom-0 h-[20%] bg-gradient-to-t from-black/40 to-transparent pointer-events-none z-10" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

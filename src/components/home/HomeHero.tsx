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
    headingFontSize: heroContent?.headingFontSize || 'clamp(34px, 4vw, 46px)',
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

  return (
    <section
      id="home"
      onMouseMove={handleMouseMove}
      className="relative w-full pt-5 sm:pt-8 lg:py-16 pb-6 sm:pb-10 px-4 sm:px-6 md:px-10 lg:px-14 overflow-hidden flex flex-col justify-center min-h-0 lg:min-h-[calc(100dvh-56px)]"
    >
      {/* ── Background Editorial Typographic Watermark ── */}
      <div
        aria-hidden="true"
        className="hero-watermark absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none w-full max-w-[1120px] flex justify-center items-center overflow-hidden -z-10"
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

      {/* ── Main Hero Composition Grid (Centered & Balanced like Reference) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 xl:gap-16 items-center w-full max-w-[1120px] mx-auto lg:px-6 xl:px-10">
        {/* ── LEFT: Main Content & Headline (Col 1-7 on Desktop, Order 2 on Mobile) ── */}
        <div className="lg:col-span-7 flex flex-col items-start text-left z-10 order-2 lg:order-1">
          {/* Eyebrow Label */}
          <div className="inline-flex items-center gap-2.5 mb-3 sm:mb-3.5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            <span className="font-helvetica text-[11px] sm:text-[12px] font-semibold text-[var(--text-muted)] tracking-[0.15em] uppercase">
              {content.eyebrow}
            </span>
          </div>

          {/* Primary Headline: Prominent 42px–46px desktop size matching reference */}
          <h1
            data-intro-hero="heading"
            style={{
              fontFamily: content.headingFontFamily,
              fontWeight: content.headingFontWeight,
              fontSize: content.headingFontSize,
              letterSpacing: '-0.03em',
              color: content.headingColor || undefined,
            }}
            className="text-left mb-4 sm:mb-5 text-foreground leading-[1.12] tracking-[-0.03em]"
          >
            {renderHeadingWithHighlight(content.heading, content.headingHighlight, content.highlightColor)}
          </h1>

          {/* Unified Bio / Description Block: Clean 3-line wrap at ~520px max-width, 16px–17px size */}
          <p
            data-intro-hero="description"
            className="font-helvetica text-[15px] sm:text-[16px] lg:text-[17px] font-normal text-[var(--text-secondary)] leading-[1.65] max-w-none lg:max-w-[530px] mb-8 sm:mb-9 lg:mb-11"
          >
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
          <div className="relative w-full max-w-[270px] xs:max-w-[290px] sm:max-w-[310px] lg:max-w-[330px] xl:max-w-[345px] mx-auto lg:ml-auto lg:mr-0 group">
            {/* Top Badge: Floating Animation */}
            <div className="hero-float-badge absolute top-4 -left-2 sm:top-5 sm:-left-4 z-20 inline-flex items-center gap-1.5 bg-[var(--card)]/90 backdrop-blur-md text-foreground text-xs sm:text-[12.5px] font-semibold px-3 py-1.5 rounded-lg border border-border shadow-lg shadow-black/10 dark:shadow-black/30 transition-all duration-300 group-hover:border-accent/40 group-hover:shadow-accent/10 select-none">
              <span className="text-accent font-bold text-xs sm:text-sm animate-pulse">⚡</span>
              <span>UI/UX &amp; Frontend</span>
            </div>

            {/* Location Badge: Floating Animation */}
            <div className="hero-float-badge-alt absolute bottom-5 -right-2 sm:bottom-7 sm:-right-4 z-20 inline-flex items-center gap-1.5 bg-[var(--card)]/90 backdrop-blur-md text-foreground text-xs sm:text-[12.5px] font-semibold px-3 py-1.5 rounded-lg border border-border shadow-lg shadow-black/10 dark:shadow-black/30 transition-all duration-300 group-hover:border-accent/40 group-hover:shadow-accent/10 select-none">
              <span className="text-accent text-xs sm:text-sm">📍</span>
              <span>Kerala, India</span>
            </div>

            {/* Double-layered Portrait Frame (matching reference recessed outer border + inner rounded portrait) */}
            <div className="p-2.5 rounded-[22px] bg-white/[0.015] border border-white/[0.06] shadow-[0_24px_60px_rgba(0,0,0,0.5)] transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:border-accent/30">
              <div className="relative w-full aspect-[4/5] rounded-[16px] overflow-hidden border border-border bg-[var(--card)]">
                <Image
                  src={imgSrc}
                  alt={content.profileName || 'Sailesh P'}
                  fill
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 480px) 270px, (max-width: 768px) 310px, 345px"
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

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
  variant = 'up',
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  variant?: 'up' | 'scale' | 'fade';
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -28px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const variantCls =
    variant === 'scale' ? 'reveal-scale' : variant === 'fade' ? 'reveal-fade' : '';

  return (
    <div
      ref={ref}
      className={`reveal-section ${variantCls} ${visible ? 'is-visible' : ''} ${className}`}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/**
 * Compositor-only top scroll progress bar rendered with transform: scaleX().
 */
export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        setProgress(docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      className="no-print fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none bg-transparent"
      aria-hidden="true"
    >
      <div
        className="h-full w-full origin-left bg-gradient-to-r from-[#0284C7] via-[#38BDF8] to-[#BAE6FD]"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

/**
 * Subtle floating back-to-top button appearing only after significant scroll.
 */
export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll back to top"
      className={`no-print btn-tactile fixed bottom-6 right-6 z-40 w-10 h-10 rounded-full bg-[#1E232B]/90 backdrop-blur-md border border-white/15 text-[#F3F6FA] hover:border-[#38BDF8]/60 hover:text-[#38BDF8] flex items-center justify-center cursor-pointer transition-all ${
        visible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
      }`}
    >
      <ArrowUp className="w-4 h-4" />
    </button>
  );
}

import { useEffect } from 'react';

/** Plays the "rise" animation once on each [data-reveal] element as it scrolls into view. */
export function useReveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const elements = [...document.querySelectorAll('[data-reveal]')].filter(
      (element) => element.getBoundingClientRect().top > window.innerHeight,
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, boundingClientRect, target } of entries) {
          // Also show anything a jump link has already scrolled past.
          if (!isIntersecting && boundingClientRect.top > 0) continue;
          target.classList.replace('waiting', 'rise');
          observer.unobserve(target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    elements.forEach((element) => {
      element.classList.add('waiting');
      observer.observe(element);
    });
    return () => {
      observer.disconnect();
      elements.forEach((element) => element.classList.remove('waiting'));
    };
  }, []);
}

import { useEffect } from 'react';
import { useSite } from '../lib/store';

/**
 * Browser-tab icon from Admin → Brand: the "Tab icon" if one is uploaded, otherwise the built-in /favicon.svg.
 * The image is fitted (not stretched) into a square, so a wide logo still looks right in the tab.
 * Falls back to the built-in /favicon.svg when neither is set or the image can't load.
 */
export function useFavicon() {
  const { settings } = useSite();
  // only a dedicated square icon replaces the built-in one (a wide logo is unreadable at tab size)
  const src = (settings.iconUrl || '').trim();
  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      let href = src;
      try {
        const size = 64;
        const c = document.createElement('canvas');
        c.width = c.height = size;
        const ctx = c.getContext('2d');
        if (ctx && img.naturalWidth && img.naturalHeight) {
          const k = Math.min(size / img.naturalWidth, size / img.naturalHeight);
          const w = img.naturalWidth * k;
          const h = img.naturalHeight * k;
          ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
          href = c.toDataURL('image/png');
        }
      } catch {
        /* keep the plain image URL */
      }
      for (const rel of ['icon', 'apple-touch-icon']) {
        document.head.querySelectorAll(`link[rel="${rel}"]`).forEach((l) => l.remove());
        const link = document.createElement('link');
        link.rel = rel;
        if (rel === 'icon') link.type = 'image/png';
        link.href = href;
        document.head.appendChild(link);
      }
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);
}

/**
 * Liquid glass, Apple style: the content *behind* an element is bent near its
 * rounded edges like light through a thick glass lens, with a slight colour
 * split, a light blur and a saturation boost.
 *
 * How it works
 *  1. For the element's size and corner radius we draw a displacement map on a
 *     <canvas>: inside a "bezel" band near the edge, each pixel stores which way
 *     (R = x, G = y; 128 = no shift) the background should be sampled from.
 *  2. That map feeds an SVG <filter> (feDisplacementMap ×3 with slightly
 *     different strengths for red/green/blue = chromatic aberration).
 *  3. The element gets `backdrop-filter: blur() url(#filter) saturate()`.
 *
 * SVG filters inside backdrop-filter only render in Chromium browsers
 * (Chrome, Edge, Samsung Internet, most Android phones). Elsewhere the element
 * keeps the plain CSS frosted-glass fallback from styles.css.
 */
import { useEffect, useId, type RefObject } from 'react';

export interface LiquidGlassOptions {
  /** Corner radius in CSS px; defaults to the element's computed border-radius. */
  radius?: number;
  /** Width of the refracting edge band in px. */
  bezel?: number;
  /** Maximum pixel shift at the very edge. */
  strength?: number;
  /** Background blur in px (keep small: real glass is mostly clear). */
  blur?: number;
  saturate?: number;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Chromium is the only engine that renders url() filters in backdrop-filter. */
export const supportsLiquidGlass = (() => {
  if (typeof navigator === 'undefined' || typeof CSS === 'undefined') return false;
  const chromium = 'userAgentData' in navigator; // Chromium-only API (absent in Safari/Firefox, incl. iOS Chrome)
  return chromium && CSS.supports('backdrop-filter', 'blur(1px)');
})();

/**
 * Rough "is this a low-end phone" check: few CPU cores or little memory.
 * Such devices get a lighter blur (see html.lg-lite in styles.css). The glass,
 * lens and animations stay; only the costliest part is scaled down.
 */
export const isLowEndDevice = (() => {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return cores <= 4 || memory <= 3;
})();

/**
 * Marks the page as "moving" (html.lg-moving) while anything scrolls, is swiped,
 * panned (maps) or wheeled, and for ~150ms after. CSS uses it to swap the
 * expensive refraction filter for a plain blur during movement, so scrolling
 * stays smooth. Installed once, with passive listeners only.
 */
let motionTrackerInstalled = false;
function installMotionTracker() {
  if (motionTrackerInstalled || typeof window === 'undefined') return;
  motionTrackerInstalled = true;
  const root = document.documentElement;
  if (isLowEndDevice) root.classList.add('lg-lite');
  let timer = 0;
  const onMove = () => {
    if (!root.classList.contains('lg-moving')) root.classList.add('lg-moving');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => root.classList.remove('lg-moving'), 150);
  };
  // capture: also catches scrolling inside containers (menu sheet, tables, maps).
  const opts = { passive: true, capture: true } as const;
  window.addEventListener('scroll', onMove, opts);
  window.addEventListener('wheel', onMove, opts);
  window.addEventListener('touchmove', onMove, opts);
}

/** Displacement maps are pure functions of size; reuse them (menu reopening, route changes). */
const mapCache = new Map<string, string>();
export function cachedDisplacementMap(w: number, h: number, r: number, bezel: number): string {
  const key = `${w}x${h}r${r.toFixed(1)}b${bezel.toFixed(1)}`;
  let url = mapCache.get(key);
  if (!url) {
    url = displacementMap(w, h, r, bezel);
    mapCache.set(key, url);
  }
  return url;
}

/** One hidden <svg> that holds every glass filter on the page. */
export function filterHost(): SVGSVGElement {
  let host = document.getElementById('liquid-glass-filters') as SVGSVGElement | null;
  if (!host) {
    host = document.createElementNS(SVG_NS, 'svg');
    host.id = 'liquid-glass-filters';
    host.setAttribute('aria-hidden', 'true');
    host.setAttribute('width', '0');
    host.setAttribute('height', '0');
    host.style.position = 'absolute';
    host.style.pointerEvents = 'none';
    document.body.appendChild(host);
  }
  return host;
}

/**
 * Draws the displacement map. The edge profile is convex (a squircle-ish
 * bevel): shift grows smoothly towards the rim, so straight lines behind the
 * glass curve inward near the edges — the "liquid" look.
 */
export function displacementMap(w: number, h: number, r: number, bezel: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const hx = w / 2;
  const hy = h / 2;
  const rr = Math.min(r, hx, hy);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Signed distance to the rounded rectangle (negative inside).
      const px = Math.abs(x + 0.5 - hx) - (hx - rr);
      const py = Math.abs(y + 0.5 - hy) - (hy - rr);
      const ox = Math.max(px, 0);
      const oy = Math.max(py, 0);
      const dist = Math.hypot(ox, oy) + Math.min(Math.max(px, py), 0) - rr;
      const depth = -dist; // distance in from the edge

      let dx = 0;
      let dy = 0;
      if (depth > 0 && depth < bezel) {
        // Outward normal of the nearest edge.
        let nx: number;
        let ny: number;
        if (px > 0 && py > 0) {
          const len = Math.hypot(ox, oy) || 1;
          nx = ox / len;
          ny = oy / len;
        } else if (px > py) {
          nx = 1;
          ny = 0;
        } else {
          nx = 0;
          ny = 1;
        }
        nx *= Math.sign(x + 0.5 - hx) || 1;
        ny *= Math.sign(y + 0.5 - hy) || 1;
        // Convex bevel: 0 at the inner end of the band, 1 at the rim.
        const t = 1 - depth / bezel;
        const mag = 1 - Math.sqrt(1 - t * t);
        // Sample from further inside → content near the rim is pulled inward.
        dx = -nx * mag;
        dy = -ny * mag;
      }
      const i = (y * w + x) * 4;
      img.data[i] = 128 + dx * 127;
      img.data[i + 1] = 128 + dy * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

/** Builds the SVG filter: three displaced copies (R, G, B at slightly different strengths) recombined. */
function buildFilter(id: string, w: number, h: number, map: string, strength: number): SVGFilterElement {
  const f = document.createElementNS(SVG_NS, 'filter');
  f.id = id;
  const attrs: Record<string, string> = {
    x: '0',
    y: '0',
    width: String(w),
    height: String(h),
    filterUnits: 'userSpaceOnUse',
    primitiveUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB',
  };
  Object.entries(attrs).forEach(([k, v]) => f.setAttribute(k, v));
  const channels: [string, number, string][] = [
    ['r', strength, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
    ['g', strength * 0.94, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
    ['b', strength * 0.88, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'],
  ];
  f.innerHTML =
    `<feImage href="${map}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>` +
    channels
      .map(
        ([c, s, m]) =>
          `<feDisplacementMap in="SourceGraphic" in2="map" scale="${s.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="${c}d"/>` +
          `<feColorMatrix in="${c}d" type="matrix" values="${m}" result="${c}"/>`,
      )
      .join('') +
    `<feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg"/>` +
    `<feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1"/>`;
  return f;
}

/**
 * Turns the referenced element into liquid glass (Chromium) and re-renders the
 * refraction map whenever its size changes. No-op on other browsers.
 */
export function useLiquidGlass(ref: RefObject<HTMLElement>, options: LiquidGlassOptions = {}) {
  const rawId = useId();
  const { radius, bezel = 14, strength = 22, blur = 3, saturate = 1.6 } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el || !supportsLiquidGlass) return;
    installMotionTracker();
    const id = `lg-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const host = filterHost();
    let lastKey = '';

    const render = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (w < 4 || h < 4) return;
      const r = radius ?? (parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
      const key = `${w}x${h}r${r}`;
      if (key === lastKey) return;
      lastKey = key;
      const map = cachedDisplacementMap(w, h, r, Math.min(bezel, w / 2, h / 2));
      host.querySelector(`#${id}`)?.remove();
      host.appendChild(buildFilter(id, w, h, map, strength));
      const value = `blur(${blur}px) url(#${id}) saturate(${saturate})`;
      el.style.backdropFilter = value;
      el.style.setProperty('-webkit-backdrop-filter', value);
      el.dataset.liquid = 'on';
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(el);
    return () => {
      ro.disconnect();
      host.querySelector(`#${id}`)?.remove();
      el.style.backdropFilter = '';
      el.style.removeProperty('-webkit-backdrop-filter');
      delete el.dataset.liquid;
    };
  }, [ref, rawId, radius, bezel, strength, blur, saturate]);
}

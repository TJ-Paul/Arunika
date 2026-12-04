/**
 * Liquid-glass building blocks used only for navigation and controls
 * (Apple-style: glass is for the layer that floats above content, never for
 * the content itself).
 */
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  cachedDisplacementMap,
  filterHost,
  supportsLiquidGlass,
  useLiquidGlass,
  type LiquidGlassOptions,
} from './useLiquidGlass';

/** Round/pill glass button for header actions (bulb, language). */
export function GlassButton({
  glass,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { glass?: LiquidGlassOptions }) {
  const ref = useRef<HTMLButtonElement>(null);
  useLiquidGlass(ref, { bezel: 10, strength: 14, ...glass });
  return <button ref={ref} type="button" className={`glass glass-button ${className}`} {...props} />;
}

/** A plain glass surface (menu sheet…). */
export function GlassPanel({
  className = '',
  glass,
  children,
  ...rest
}: { className?: string; glass?: LiquidGlassOptions; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  useLiquidGlass(ref, glass);
  return (
    <div ref={ref} className={`glass ${className}`} {...rest}>
      {children}
    </div>
  );
}

type Box = { x: number; y: number; w: number; h: number };

type Orientation = 'horizontal' | 'vertical';
type Lift = { growW: number; growH: number; mag: number };

/**
 * Lifted lens: grows past the bar (shape) and magnifies its content (uniformly).
 * Vertical lists have wide rows, so the lens there mostly grows in height.
 */
const LIFT: Record<Orientation, Lift> = {
  horizontal: { growW: 1.2, growH: 1.42, mag: 1.14 },
  vertical: { growW: 1.04, growH: 1.3, mag: 1.08 },
};
/** Horizontal magnification origin inside a vertical lens (≈ row padding). */
const VERTICAL_ORIGIN_X = 14;
const grow = (b: Box, l: Lift): Box => ({
  x: b.x - (b.w * (l.growW - 1)) / 2,
  y: b.y - (b.h * (l.growH - 1)) / 2,
  w: b.w * l.growW,
  h: b.h * l.growH,
});

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Glass pill of links with a liquid "lens" on the active one (iOS 26 style).
 *
 *  - At rest the lens is a soft pill behind the active item.
 *  - Press (or drag) and it *lifts*: it grows past the bar's edges, turns into
 *    clear glass and magnifies + bends the labels under it (a copy of the row
 *    rendered inside the lens, run through the refraction filter).
 *  - While lifted it follows the pointer; on release it snaps to the item
 *    under the pointer and opens it, then settles back into a pill.
 *  - On a normal click it lifts briefly while gliding to the new item.
 *  - `orientation="vertical"` does the same for a column of rows (menu sheet).
 */
export function GlassTabs({
  className = '',
  label,
  routeKey,
  orientation = 'horizontal',
  glass,
  id,
  children,
}: {
  className?: string;
  label: string;
  /** Changes when the active item may have changed (e.g. the pathname). */
  routeKey: string;
  orientation?: Orientation;
  /** Overrides for the container's glass (e.g. more blur for a sheet over busy content). */
  glass?: LiquidGlassOptions;
  id?: string;
  children: ReactNode;
}) {
  const vertical = orientation === 'vertical';
  const lift = LIFT[orientation];
  const barRef = useRef<HTMLElement>(null);
  const lensRef = useRef<HTMLSpanElement>(null);
  const cloneRef = useRef<HTMLSpanElement>(null);
  const [rest, setRest] = useState<Box | null>(null); // where the lens sits when idle
  const [drag, setDrag] = useState<Box | null>(null); // where it is while being dragged
  const [lifted, setLifted] = useState(false);
  const [rowStyle, setRowStyle] = useState<CSSProperties>({});
  useLiquidGlass(barRef, { bezel: 20, strength: 34, ...glass });
  // The lens bends the copied row inside it (a backdrop filter nested inside
  // the glass bar couldn't see the page).
  const filterId = useLensFilter(
    lensRef,
    cloneRef,
    rest ? grow(rest, lift) : null,
    lift.mag,
    lifted,
    vertical ? VERTICAL_ORIGIN_X : 'center',
  );

  const items = () => Array.from(barRef.current?.querySelectorAll<HTMLElement>(':scope > a, :scope > button') ?? []);
  const boxOf = (el: HTMLElement): Box => ({
    x: el.offsetLeft,
    y: el.offsetTop,
    w: el.offsetWidth,
    h: el.offsetHeight,
  });

  // Measure the active item (and the bar's row layout for the copy inside the lens).
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const measure = () => {
      const active = items().find((el) => el.classList.contains('active'));
      setRest(active ? boxOf(active) : null);
      const cs = getComputedStyle(bar);
      setRowStyle({
        width: bar.clientWidth,
        height: bar.clientHeight,
        display: cs.display,
        flexDirection: cs.flexDirection as CSSProperties['flexDirection'],
        gridTemplateColumns: cs.gridTemplateColumns,
        alignItems: cs.alignItems,
        justifyContent: cs.justifyContent,
        gap: cs.gap,
        padding: cs.padding,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [routeKey]);

  // Lift briefly whenever the lens glides to a new item (e.g. after a click).
  // (The timer lives in a ref so re-measures don't cancel it and leave the lens stuck lifted.)
  const lastRest = useRef<Box | null>(null);
  const glideTimer = useRef<number>();
  useEffect(() => {
    const prev = lastRest.current;
    lastRest.current = rest;
    if (!rest || !prev || (prev.x === rest.x && prev.y === rest.y) || drag || reducedMotion()) return;
    setLifted(true);
    window.clearTimeout(glideTimer.current);
    glideTimer.current = window.setTimeout(() => setLifted(false), 420);
  }, [rest, drag]);
  useEffect(() => () => window.clearTimeout(glideTimer.current), []);

  // The copy of the row inside the lens must never be focusable or announced.
  useEffect(() => {
    cloneRef.current?.setAttribute('inert', '');
  }, []);

  /** Lens box centred on the pointer (along the bar's axis), sized like the item under it. */
  const boxAt = (clientX: number, clientY: number): { box: Box; item?: HTMLElement } => {
    const bar = barRef.current!;
    const r = bar.getBoundingClientRect();
    const all = items();
    const first = all[0];
    const last = all[all.length - 1];
    if (vertical) {
      const y = clientY - r.top + bar.scrollTop;
      const item = all.find((el) => y >= el.offsetTop && y <= el.offsetTop + el.offsetHeight);
      const ref = item ?? first;
      const h = ref.offsetHeight;
      const top = Math.min(last.offsetTop + last.offsetHeight - h, Math.max(first.offsetTop, y - h / 2));
      return { box: { x: ref.offsetLeft, y: top, w: ref.offsetWidth, h }, item };
    }
    const x = clientX - r.left + bar.scrollLeft;
    const item = all.find((el) => x >= el.offsetLeft && x <= el.offsetLeft + el.offsetWidth);
    const ref = item ?? first;
    const w = ref.offsetWidth;
    const left = Math.min(last.offsetLeft + last.offsetWidth - w, Math.max(first.offsetLeft, x - w / 2));
    return { box: { x: left, y: ref.offsetTop, w, h: ref.offsetHeight }, item };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || reducedMotion() || !barRef.current || items().length === 0) return;
    // Only start on an item (not on padding, or the sheet's close button).
    if (!items().some((el) => el.contains(e.target as Node))) return;
    const start = vertical ? e.clientY : e.clientX;
    let moved = false;
    setLifted(true);
    // Pointer events can fire faster than the screen refreshes; apply at most
    // one lens update per animation frame.
    let frame = 0;
    let pending: { x: number; y: number } | null = null;
    const finish = () => {
      cancelAnimationFrame(frame);
      pending = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      setDrag(null);
      setLifted(false);
    };
    const move = (ev: PointerEvent) => {
      if (!moved && Math.abs((vertical ? ev.clientY : ev.clientX) - start) < 6) return;
      moved = true;
      const firstInFrame = !pending;
      pending = { x: ev.clientX, y: ev.clientY };
      if (firstInFrame) {
        frame = requestAnimationFrame(() => {
          if (pending) setDrag(boxAt(pending.x, pending.y).box);
          pending = null;
        });
      }
    };
    const up = (ev: PointerEvent) => {
      const { item } = boxAt(ev.clientX, ev.clientY);
      finish();
      // A drag that ends on another item opens it (a plain tap is a normal click).
      if (moved && item && !item.classList.contains('active')) item.click();
    };
    // The browser took over the gesture (e.g. to scroll): just settle, never navigate.
    const cancel = () => finish();
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  };

  const base = drag ?? rest;
  const box = base && lifted ? grow(base, lift) : base;
  const mag = lifted ? lift.mag : 1;
  // Copy of the row: shifted so it lines up with the real one, then magnified
  // about the lens centre (vertical lists: about the row's left padding, so the
  // left-aligned labels grow in place instead of sliding left).
  const ox = box ? (vertical ? VERTICAL_ORIGIN_X : box.w / 2) : 0;
  const rowTransform = box
    ? `translate(${ox}px, ${box.h / 2}px) scale(${mag}) translate(${-ox - box.x}px, ${-box.h / 2 - box.y}px)`
    : undefined;

  return (
    <nav
      ref={barRef}
      id={id}
      className={`glass glass-tabs ${vertical ? 'glass-tabs-vertical' : ''} ${className}`}
      aria-label={label}
      onPointerDown={onPointerDown}
    >
      {children}
      <span
        ref={lensRef}
        className={`glass-lens ${lifted ? 'lifted' : ''} ${drag ? 'dragging' : ''}`}
        aria-hidden="true"
        style={
          box
            ? ({
                width: box.w,
                height: box.h,
                transform: `translate(${box.x}px, ${box.y}px)`,
                opacity: 1,
                '--lens-filter': filterId ? `url(#${filterId})` : 'none',
              } as CSSProperties)
            : { opacity: 0 }
        }
      >
        {/* The same row again: the lens shows (and magnifies) exactly what is underneath it. */}
        <span ref={cloneRef} className="glass-lens-row" style={{ ...rowStyle, transform: rowTransform }}>
          {children}
        </span>
      </span>
    </nav>
  );
}

/**
 * Refraction filter for the copied row inside a lens. The copy is as wide as
 * the whole bar, so the lens-sized displacement map is placed over a neutral
 * grey field (= no shift) and moved to wherever the lens currently is — read
 * every animation frame while lifted, so it tracks springs and drags exactly.
 * Returns the filter id (Chromium only), or undefined.
 */
function useLensFilter(
  lensRef: RefObject<HTMLElement>,
  rowRef: RefObject<HTMLElement>,
  size: Box | null,
  mag: number,
  active: boolean,
  /** Where the magnification is anchored horizontally inside the lens. */
  originX: number | 'center' = 'center',
): string | undefined {
  const id = `lens-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const imgRef = useRef<SVGFEImageElement | null>(null);
  const w = size?.w ?? 0;
  const h = size?.h ?? 0;

  // (Re)build the filter when the lens size changes.
  useEffect(() => {
    if (!supportsLiquidGlass || w < 4 || h < 4) return;
    const host = filterHost();
    // Map is drawn for the lifted lens as seen in the (magnified) row's own coordinates.
    const mw = Math.round(w / mag);
    const mh = Math.round(h / mag);
    const map = cachedDisplacementMap(mw, mh, mh / 2, Math.min(mh * 0.32, 14));
    const f = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    f.id = id;
    for (const [k, v] of Object.entries({
      x: '-50%',
      y: '-50%',
      width: '200%',
      height: '200%',
      'color-interpolation-filters': 'sRGB',
    }))
      f.setAttribute(k, v);
    const s = 12; // max shift in px at the rim: enough to bend, not smear
    const ch = (c: string, scale: number, m: string) =>
      `<feDisplacementMap in="SourceGraphic" in2="field" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="${c}d"/>` +
      `<feColorMatrix in="${c}d" type="matrix" values="${m}" result="${c}"/>`;
    f.innerHTML =
      `<feFlood flood-color="rgb(128,128,128)" result="neutral"/>` +
      `<feImage href="${map}" x="0" y="0" width="${mw}" height="${mh}" preserveAspectRatio="none" result="map"/>` +
      `<feComposite in="map" in2="neutral" operator="over" result="field"/>` +
      ch('r', s, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0') +
      ch('g', s * 0.94, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0') +
      ch('b', s * 0.88, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0') +
      `<feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg"/>` +
      `<feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1"/>`;
    host.querySelector(`#${id}`)?.remove();
    host.appendChild(f);
    imgRef.current = f.querySelector('feImage');
    return () => {
      f.remove();
      imgRef.current = null;
    };
  }, [id, w, h, mag]);

  // While lifted, keep the map exactly under the lens: convert the lens's live
  // (animating) box into the copied row's coordinates, undoing the magnification.
  useEffect(() => {
    if (!active || !supportsLiquidGlass) return;
    let raf = 0;
    let last = '';
    const tick = () => {
      const lens = lensRef.current;
      const img = imgRef.current;
      const row = rowRef.current;
      if (lens && img && row) {
        const t = new DOMMatrixReadOnly(getComputedStyle(lens).transform);
        const k = new DOMMatrixReadOnly(getComputedStyle(row).transform).a || 1; // current magnification
        const W = lens.offsetWidth;
        const H = lens.offsetHeight;
        const ox = originX === 'center' ? W / 2 : originX;
        const x = (t.m41 + ox - ox / k).toFixed(1);
        const y = (t.m42 + H / 2 - H / (2 * k)).toFixed(1);
        const w = (W / k).toFixed(1);
        const h = (H / k).toFixed(1);
        // Touching the filter makes the browser re-render it: only do so when
        // the lens actually moved (a held, still lens costs nothing).
        const key = `${x},${y},${w},${h}`;
        if (key !== last) {
          last = key;
          img.setAttribute('x', x);
          img.setAttribute('y', y);
          img.setAttribute('width', w);
          img.setAttribute('height', h);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [active, lensRef, rowRef, originX]);

  return supportsLiquidGlass && w >= 4 ? id : undefined;
}

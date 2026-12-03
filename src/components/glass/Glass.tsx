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
  displacementMap,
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

/** Lifted lens: grows past the bar (shape) and magnifies its content (uniformly). */
const LIFT = { growW: 1.2, growH: 1.42, mag: 1.14 };
const grow = (b: Box): Box => ({
  x: b.x - (b.w * (LIFT.growW - 1)) / 2,
  y: b.y - (b.h * (LIFT.growH - 1)) / 2,
  w: b.w * LIFT.growW,
  h: b.h * LIFT.growH,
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
 */
export function GlassTabs({
  className = '',
  label,
  routeKey,
  children,
}: {
  className?: string;
  label: string;
  /** Changes when the active item may have changed (e.g. the pathname). */
  routeKey: string;
  children: ReactNode;
}) {
  const barRef = useRef<HTMLElement>(null);
  const lensRef = useRef<HTMLSpanElement>(null);
  const cloneRef = useRef<HTMLSpanElement>(null);
  const [rest, setRest] = useState<Box | null>(null); // where the lens sits when idle
  const [drag, setDrag] = useState<Box | null>(null); // where it is while being dragged
  const [lifted, setLifted] = useState(false);
  const [rowStyle, setRowStyle] = useState<CSSProperties>({});
  useLiquidGlass(barRef, { bezel: 20, strength: 34 });
  // The lens bends the copied row inside it (a backdrop filter nested inside
  // the glass bar couldn't see the page).
  const filterId = useLensFilter(lensRef, cloneRef, rest ? grow(rest) : null, lifted);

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
    if (!rest || !prev || prev.x === rest.x || drag || reducedMotion()) return;
    setLifted(true);
    window.clearTimeout(glideTimer.current);
    glideTimer.current = window.setTimeout(() => setLifted(false), 420);
  }, [rest, drag]);
  useEffect(() => () => window.clearTimeout(glideTimer.current), []);

  // The copy of the row inside the lens must never be focusable or announced.
  useEffect(() => {
    cloneRef.current?.setAttribute('inert', '');
  }, []);

  /** Lens box centred on pointer x, sized like the item under it. */
  const boxAt = (clientX: number): { box: Box; item?: HTMLElement } => {
    const bar = barRef.current!;
    const r = bar.getBoundingClientRect();
    const x = clientX - r.left + bar.scrollLeft;
    const all = items();
    const item = all.find((el) => x >= el.offsetLeft && x <= el.offsetLeft + el.offsetWidth) ?? undefined;
    const ref = item ?? all[0];
    const w = ref.offsetWidth;
    const min = all[0].offsetLeft;
    const max = all[all.length - 1].offsetLeft + all[all.length - 1].offsetWidth - w;
    return { box: { x: Math.min(max, Math.max(min, x - w / 2)), y: ref.offsetTop, w, h: ref.offsetHeight }, item };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || reducedMotion() || !barRef.current) return;
    const startX = e.clientX;
    let moved = false;
    setLifted(true);
    const move = (ev: PointerEvent) => {
      if (!moved && Math.abs(ev.clientX - startX) < 6) return;
      moved = true;
      setDrag(boxAt(ev.clientX).box);
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const { item } = boxAt(ev.clientX);
      setDrag(null);
      setLifted(false);
      // A drag that ends on another item opens it (a plain tap is a normal click).
      if (moved && item && !item.classList.contains('active')) item.click();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const base = drag ?? rest;
  const box = base && lifted ? grow(base) : base;
  const mag = lifted ? LIFT.mag : 1;
  // Copy of the row: shifted so it lines up with the real one, then magnified
  // about the lens centre.
  const rowTransform = box
    ? `translate(${box.w / 2}px, ${box.h / 2}px) scale(${mag}) translate(${-box.w / 2 - box.x}px, ${-box.h / 2 - box.y}px)`
    : undefined;

  return (
    <nav ref={barRef} className={`glass glass-tabs ${className}`} aria-label={label} onPointerDown={onPointerDown}>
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
  active: boolean,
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
    const mw = Math.round(w / LIFT.mag);
    const mh = Math.round(h / LIFT.mag);
    const map = displacementMap(mw, mh, mh / 2, Math.min(mh * 0.32, 14));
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
  }, [id, w, h]);

  // While lifted, keep the map exactly under the lens: convert the lens's live
  // (animating) box into the copied row's coordinates, undoing the magnification.
  useEffect(() => {
    if (!active || !supportsLiquidGlass) return;
    let raf = 0;
    const tick = () => {
      const lens = lensRef.current;
      const img = imgRef.current;
      const row = rowRef.current;
      if (lens && img && row) {
        const t = new DOMMatrixReadOnly(getComputedStyle(lens).transform);
        const k = new DOMMatrixReadOnly(getComputedStyle(row).transform).a || 1; // current magnification
        const W = lens.offsetWidth;
        const H = lens.offsetHeight;
        img.setAttribute('x', String(t.m41 + W / 2 - W / (2 * k)));
        img.setAttribute('y', String(t.m42 + H / 2 - H / (2 * k)));
        img.setAttribute('width', String(W / k));
        img.setAttribute('height', String(H / k));
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [active, lensRef, rowRef]);

  return supportsLiquidGlass && w >= 4 ? id : undefined;
}

/**
 * Home hero art: Bangladesh drawn as a living health network.
 *  - the real country + division outlines (public/geo, ~50 KB) with a liquid gradient fill
 *  - all 64 district centres as nodes, each linked to its nearest neighbours
 *  - a few pulsing "beacons" at divisional cities
 *  - a draggable liquid-glass lens (SVG refraction, see useLiquidGlass) that
 *    bends the map under it; plain frosted lens on non-Chromium browsers
 * Purely decorative: aria-hidden, no data meaning.
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { useLiquidGlass } from '@/components/glass/useLiquidGlass';
import type { FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import coordinates from '@/data/seed/coordinates.json';

type Shapes = FeatureCollection<Polygon | MultiPolygon>;

// Simple equirectangular projection framed on Bangladesh (lng 88–92.7, lat 20.6–26.7).
const W = 430;
const H = 610;
const project = ([lng, lat]: Position) => [((lng - 88) * 0.915 * W) / 4.3, ((26.7 - lat) * H) / 6.1] as const;

const rings = (fc: Shapes) =>
  fc.features.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));

/** GeoJSON polygons → one SVG path string. */
function toPath(fc: Shapes): string {
  return rings(fc)
    .flatMap((poly) =>
      poly.map(
        (ring) =>
          ring.map((p, i) => `${i ? 'L' : 'M'}${project(p)[0].toFixed(1)},${project(p)[1].toFixed(1)}`).join('') + 'Z',
      ),
    )
    .join('');
}

/** Cached across visits to Home in one session. */
let shapesCache: Promise<[Shapes, Shapes]> | undefined;
function loadShapes() {
  const get = (n: string) => fetch(`/geo/${n}.geojson`).then((r) => r.json() as Promise<Shapes>);
  shapesCache ??= Promise.all([get('country'), get('divisions')]).catch((e) => {
    shapesCache = undefined;
    throw e;
  });
  return shapesCache;
}

const BEACONS = ['Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Sylhet', 'Rangpur', 'Barishal', 'Mymensingh'];

export function HeroNetwork() {
  const [paths, setPaths] = useState<{ country: string; divisions: string }>();
  const stageRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const [lensPos, setLensPos] = useState({ x: 58, y: 44 }); // over Dhaka

  useEffect(() => {
    let active = true;
    loadShapes()
      .then(([c, d]) => active && setPaths({ country: toPath(c), divisions: toPath(d) }))
      .catch(() => undefined); // the nodes alone still look fine
    return () => {
      active = false;
    };
  }, []);

  // District nodes + links to the 2 nearest neighbours (computed once).
  const { nodes, links } = useMemo(() => {
    const entries = Object.entries(coordinates.districts as Record<string, { lat: number; lng: number }>);
    const pts = entries.map(([name, c]) => ({ name, xy: project([c.lng, c.lat]) }));
    const seen = new Set<string>();
    const ls: [number, number, number, number][] = [];
    pts.forEach((p, i) => {
      pts
        .map((q, j) => ({ j, d: Math.hypot(p.xy[0] - q.xy[0], p.xy[1] - q.xy[1]) }))
        .filter((o) => o.j !== i)
        .sort((a, b) => a.d - b.d)
        .slice(0, 2)
        .forEach(({ j }) => {
          const key = [i, j].sort().join('-');
          if (seen.has(key)) return;
          seen.add(key);
          ls.push([p.xy[0], p.xy[1], pts[j].xy[0], pts[j].xy[1]]);
        });
    });
    return { nodes: pts, links: ls };
  }, []);

  useLiquidGlass(lensRef, { bezel: 22, strength: 38, blur: 0, saturate: 1.7 });

  // Drag the lens with mouse or finger (position kept as % so it survives resizes).
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const move = (ev: globalThis.PointerEvent) => {
      const r = stage.getBoundingClientRect();
      setLensPos({
        x: Math.min(100, Math.max(0, ((ev.clientX - r.left) / r.width) * 100)),
        y: Math.min(100, Math.max(0, ((ev.clientY - r.top) / r.height) * 100)),
      });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <div className="hero-network" ref={stageRef} aria-hidden="true">
      <svg className="hero-map" viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <linearGradient id="bd-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2dd4bf" />
            <stop offset=".55" stopColor="#0f766e" />
            <stop offset="1" stopColor="#073b3a" />
          </linearGradient>
        </defs>
        {paths && (
          <>
            <path d={paths.country} fill="url(#bd-fill)" />
            <path d={paths.divisions} fill="none" stroke="#ffffff" strokeOpacity=".22" strokeWidth="1.2" />
            <path d={paths.country} fill="none" stroke="#ffffff" strokeOpacity=".55" strokeWidth="1.6" />
          </>
        )}
        <g stroke="#fde68a" strokeOpacity=".55" strokeWidth="1">
          {links.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
          ))}
        </g>
        {nodes.map((n) => (
          <circle key={n.name} cx={n.xy[0]} cy={n.xy[1]} r="3.2" fill="#fffbeb" />
        ))}
        {nodes
          .filter((n) => BEACONS.includes(n.name))
          .map((n) => (
            <circle key={n.name} cx={n.xy[0]} cy={n.xy[1]} r="5" fill="#f5a524" stroke="#fff" strokeWidth="2" />
          ))}
      </svg>
      {/* Pulsing rings as HTML layers (transform + opacity only), so the browser
          animates them on the GPU instead of repainting the whole map SVG every
          frame. Positions are % of the stage, matching the SVG's viewBox. */}
      {nodes
        .filter((n) => BEACONS.includes(n.name))
        .map((n, i) => (
          <span
            key={n.name}
            className="beacon-ring"
            style={{
              left: `${(n.xy[0] / W) * 100}%`,
              top: `${(n.xy[1] / H) * 100}%`,
              animationDelay: `${i * 0.35}s`,
            }}
          />
        ))}
      {/* Liquid-glass lens: drag it around the map. */}
      <div
        className="hero-lens"
        ref={lensRef}
        style={{ left: `${lensPos.x}%`, top: `${lensPos.y}%` }}
        onPointerDown={onPointerDown}
      />
    </div>
  );
}

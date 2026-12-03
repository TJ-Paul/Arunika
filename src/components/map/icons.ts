import { divIcon } from 'leaflet';

/**
 * A classic map pin (drawn in SVG, so no image assets are needed), with an
 * optional number inside — used to highlight the nearest places.
 */
export function pinIcon(color: string, label?: string | number) {
  const text = label === undefined ? '' : String(label);
  return divIcon({
    className: 'map-pin',
    iconSize: [30, 40],
    iconAnchor: [15, 40],
    popupAnchor: [0, -36],
    html: `
      <svg viewBox="0 0 30 40" width="30" height="40" aria-hidden="true">
        <path d="M15 0C6.7 0 0 6.7 0 15c0 11 15 25 15 25s15-14 15-25C30 6.7 23.3 0 15 0z"
              fill="${color}" stroke="#fff" stroke-width="2"/>
        <circle cx="15" cy="15" r="9" fill="#fff"/>
        <text x="15" y="19.5" text-anchor="middle" font-size="12" font-weight="700"
              font-family="system-ui, sans-serif" fill="${color}">${text}</text>
      </svg>`,
  });
}

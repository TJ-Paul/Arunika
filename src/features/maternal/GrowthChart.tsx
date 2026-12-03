import { MAX_MONTHS, referenceCurve, weightBand } from '@/domain/maternal/growth';
import type { Sex } from '@/domain/maternal/types';
import { localDigits } from '@/i18n/digits';
import { useLanguage } from '@/i18n/LanguageContext';

export interface GrowthPoint {
  months: number;
  weightKg: number;
}

const W = 640;
const H = 320;
const PAD = { left: 40, right: 16, top: 12, bottom: 32 };
const MAX_KG = 16;

const x = (months: number) => PAD.left + (months / MAX_MONTHS) * (W - PAD.left - PAD.right);
const y = (kg: number) => H - PAD.bottom - (kg / MAX_KG) * (H - PAD.top - PAD.bottom);

const path = (pts: [number, number][]) =>
  pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ');

const BAND_COLOR = { normal: '#15803d', underweight: '#b45309', 'severely-underweight': '#b91c1c' } as const;

/**
 * Weight-for-age chart, 0–24 months, against WHO reference lines
 * (median, −2 SD = underweight line, −3 SD = severely underweight line).
 */
export function GrowthChart({ sex, points }: { sex: Sex; points: GrowthPoint[] }) {
  const { t, language } = useLanguage();
  const ref = referenceCurve(sex);
  const line = (key: 'median' | 'minus2' | 'minus3') => path(ref.map((r) => [x(r.month), y(r[key])]));
  // Shaded "healthy" band between −2 SD and the median+ area (kept simple: −2 SD up to chart top).
  const healthyArea =
    path(ref.map((r) => [x(r.month), y(r.minus2)])) + ` L${x(MAX_MONTHS)},${y(MAX_KG)} L${x(0)},${y(MAX_KG)} Z`;
  const sorted = [...points].filter((p) => p.months <= MAX_MONTHS).sort((a, b) => a.months - b.months);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="growth-chart" role="img" aria-label={t('maternal.chart.aria')}>
      <path d={healthyArea} fill="#dcfce7" opacity={0.6} />
      {/* grid */}
      {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((m) => (
        <g key={m}>
          <line x1={x(m)} x2={x(m)} y1={y(0)} y2={y(MAX_KG)} stroke="#e5e7eb" />
          <text x={x(m)} y={H - 12} textAnchor="middle" fontSize="11" fill="#6b7280">
            {localDigits(m, language)}
          </text>
        </g>
      ))}
      {[0, 4, 8, 12, 16].map((kg) => (
        <g key={kg}>
          <line x1={x(0)} x2={x(MAX_MONTHS)} y1={y(kg)} y2={y(kg)} stroke="#e5e7eb" />
          <text x={PAD.left - 6} y={y(kg) + 4} textAnchor="end" fontSize="11" fill="#6b7280">
            {localDigits(kg, language)}
          </text>
        </g>
      ))}
      <text x={W / 2} y={H - 0} textAnchor="middle" fontSize="11" fill="#6b7280">
        {t('maternal.chart.xAxis')}
      </text>
      <text x={10} y={PAD.top + 8} fontSize="11" fill="#6b7280">
        {t('maternal.chart.yAxis')}
      </text>

      {/* reference lines */}
      <path d={line('median')} fill="none" stroke="#15803d" strokeWidth={1.5} />
      <path d={line('minus2')} fill="none" stroke="#b45309" strokeWidth={1.5} strokeDasharray="5 4" />
      <path d={line('minus3')} fill="none" stroke="#b91c1c" strokeWidth={1.5} strokeDasharray="2 3" />

      {/* child's measurements */}
      {sorted.length > 1 && (
        <path d={path(sorted.map((p) => [x(p.months), y(p.weightKg)]))} fill="none" stroke="#1d4ed8" strokeWidth={2} />
      )}
      {sorted.map((p, i) => (
        <circle
          key={i}
          cx={x(p.months)}
          cy={y(p.weightKg)}
          r={4.5}
          fill={BAND_COLOR[weightBand(sex, p.months, p.weightKg)]}
          stroke="#fff"
          strokeWidth={1.5}
        >
          <title>
            {t('maternal.chart.point', { kg: p.weightKg, months: localDigits(p.months.toFixed(1), language) })}
          </title>
        </circle>
      ))}
    </svg>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/ui';
import { NEWBORN_DANGER_SIGNS, PREGNANCY_DANGER_SIGNS, type DangerSign } from '@/domain/maternal/dangerSigns';
import { EMERGENCY_NUMBERS } from '@/features/emergency/emergencyNumbers';

type Who = 'pregnancy' | 'newborn';

const LISTS: Record<Who, { title: string; signs: DangerSign[]; specialty: string }> = {
  pregnancy: { title: 'Mother (pregnancy or after birth)', signs: PREGNANCY_DANGER_SIGNS, specialty: 'gynae' },
  newborn: { title: 'Newborn baby', signs: NEWBORN_DANGER_SIGNS, specialty: 'paediatrics' },
};

/**
 * Bilingual danger-sign checklist. Ticking ANY sign shows an urgent
 * "go to hospital now" panel with emergency numbers and the nearest hospitals.
 * Pure rules — no AI, no diagnosis.
 */
export function DangerSignsPage() {
  const [who, setWho] = useState<Who>('pregnancy');
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const list = LISTS[who];
  const anyChecked = checked.size > 0;

  const toggle = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <PageHeader title="Danger signs · বিপদ চিহ্ন" subtitle="If you see ANY of these, go to a hospital immediately" />

      <div className="tabs">
        {(Object.keys(LISTS) as Who[]).map((w) => (
          <button
            key={w}
            className={w === who ? 'active' : ''}
            onClick={() => {
              setWho(w);
              setChecked(new Set());
            }}
          >
            {LISTS[w].title}
          </button>
        ))}
      </div>

      {anyChecked && (
        <section className="alert alert-bad urgent">
          <h2>Go to a hospital now · এখনই হাসপাতালে যান</h2>
          <p>Do not wait. Take someone with you, and bring any medical papers.</p>
          <div className="row">
            {EMERGENCY_NUMBERS.slice(0, 2).map((n) => (
              <a key={n.number} href={`tel:${n.number}`} className="button">
                📞 {n.number} — {n.name}
              </a>
            ))}
            <Link to={`/nearby?emergency=1&specialty=${list.specialty}`} className="button">
              🏥 Nearest hospitals
            </Link>
          </div>
        </section>
      )}

      <ul className="checklist">
        {list.signs.map((s) => (
          <li key={s.id}>
            <label>
              <input type="checkbox" checked={checked.has(s.id)} onChange={() => toggle(s.id)} />
              <span>
                <strong>{s.bn}</strong>
                <span className="muted">{s.en}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>

      <p className="muted">Based on WHO and UNICEF danger-sign guidance used in Bangladesh. This is not a diagnosis.</p>
    </>
  );
}

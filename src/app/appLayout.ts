import { useEffect, useState } from 'react';
import { useProfile } from '@/app/ProfileContext';
import type { IconName } from '@/components/icons';
import type { MessageKey } from '@/i18n/en';
import { services } from '@/services/container';

/** Every main service, and where it can be placed: the bar, Home, or hidden. */
export interface Destination {
  key: string;
  to: string;
  label: MessageKey;
  icon: IconName;
  tone: string;
}

export const DESTINATIONS: Destination[] = [
  { key: 'nearby', to: '/nearby', label: 'nav.tabNearby', icon: 'pin', tone: 'teal' },
  { key: 'doctors', to: '/doctors', label: 'nav.doctors', icon: 'doctor', tone: 'sky' },
  { key: 'health', to: '/health', label: 'health.nav', icon: 'heart', tone: 'coral' },
  { key: 'fitness', to: '/health/fitness', label: 'home.fitness.title', icon: 'fitness', tone: 'violet' },
  { key: 'family', to: '/family', label: 'home.family.title', icon: 'family', tone: 'teal' },
  { key: 'pregnancy', to: '/mother', label: 'home.pregnancy.title', icon: 'mother', tone: 'coral' },
  { key: 'baby', to: '/baby', label: 'home.baby.title', icon: 'baby', tone: 'gold' },
  { key: 'hospitals', to: '/hospitals', label: 'home.hospitals.title', icon: 'hospital', tone: 'aqua' },
  { key: 'diagnostics', to: '/diagnostics', label: 'home.diagnostics.title', icon: 'lab', tone: 'sky' },
  { key: 'appointments', to: '/appointments', label: 'home.appointments.title', icon: 'calendar', tone: 'aqua' },
  { key: 'availability', to: '/availability', label: 'home.availability.title', icon: 'clock', tone: 'teal' },
  { key: 'meds', to: '/health/meds', label: 'health.tab.meds', icon: 'pill', tone: 'teal' },
  { key: 'checkups', to: '/health/checkups', label: 'health.tab.checkups', icon: 'calendar', tone: 'sky' },
  { key: 'records', to: '/health/records', label: 'health.tab.records', icon: 'doc', tone: 'aqua' },
  { key: 'body', to: '/health/lifestyle', label: 'health.tab.body', icon: 'heart', tone: 'coral' },
  { key: 'mind', to: '/health/mind', label: 'health.tab.mind', icon: 'mind', tone: 'violet' },
  { key: 'tips', to: '/health/tips', label: 'health.tab.tips', icon: 'bulb', tone: 'gold' },
];

/** The phone bar has Home plus this many slots. */
export const BAR_MAX = 4;

export interface AppLayout {
  bar: string[];
  home: string[];
}

export const DEFAULT_LAYOUT: AppLayout = {
  bar: ['nearby', 'doctors', 'health', 'fitness'],
  home: ['family', 'pregnancy', 'baby', 'hospitals', 'diagnostics', 'appointments'],
};

const EVENT = 'arunika:layout';

/** Saves a layout and tells every open screen to redraw. */
export function saveLayout(owner: string, layout: AppLayout) {
  services.homeLayout.save(owner, layout);
  window.dispatchEvent(new Event(EVENT));
}

export function resetLayout(owner: string) {
  services.homeLayout.reset(owner);
  window.dispatchEvent(new Event(EVENT));
}

/** The signed-in person's bar and Home buttons; pregnancy is hidden for men. */
export function useAppLayout() {
  const { profile } = useProfile();
  const owner = profile?.id ?? 'guest';
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const on = () => setTick((n) => n + 1);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  void tick;
  const saved = services.homeLayout.get(owner);
  const layout = saved ?? DEFAULT_LAYOUT;
  const allowed = (k: string) => profile?.gender !== 'male' || k !== 'pregnancy';
  const pick = (keys: string[]) =>
    keys.filter(allowed).map((k) => DESTINATIONS.find((d) => d.key === k)).filter((d): d is Destination => !!d);
  return { owner, layout, bar: pick(layout.bar), home: pick(layout.home), allowed };
}

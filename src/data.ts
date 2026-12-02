/** Business facts collected from the pharmacy's Instagram posts and Google Business profile (nov/2026). */
export const BUSINESS = {
  name: 'FarmaSousa',
  phoneDisplay: '(83) 98856-8654',
  phoneE164: '5583988568654',
  address: 'Av. 04 de Junho, 237 – Centro, Cabaceiras – PB',
  instagram: 'https://www.instagram.com/farmaciafarmasousacabaceiras/',
  facebook: 'https://www.facebook.com/people/farmasouzacabaceiras/100070269153716/',
  maps: 'https://www.google.com/maps/place/FarmaSousa+cabaceiras/data=!4m2!3m1!1s0x7a935c3059298b5:0x651428010d13a42e',
  timeZone: 'America/Fortaleza',
};

export const waLink = (msg = 'Olá, FarmaSousa! Vim pelo site e gostaria de atendimento.') =>
  `https://wa.me/${BUSINESS.phoneE164}?text=${encodeURIComponent(msg)}`;

/** Opening hours as published by the pharmacy on Instagram. 0 = domingo. [open, close] in minutes. */
export const HOURS: Record<number, [number, number]> = {
  0: [8 * 60, 12 * 60],
  1: [8 * 60, 20 * 60],
  2: [8 * 60, 20 * 60],
  3: [8 * 60, 20 * 60],
  4: [8 * 60, 20 * 60],
  5: [8 * 60, 20 * 60],
  6: [8 * 60, 19 * 60],
};

export const DAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
/** Compact hour for the nav status: 8h, 20h, 19h30. */
const fmtShort = (m: number) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
export const fmtRange = (d: number) => `${fmt(HOURS[d][0])} às ${fmt(HOURS[d][1])}`;

/** Current day/minute in Cabaceiras, independent of the visitor's timezone. */
export function nowInCabaceiras(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BUSINESS.timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0';
  const idx = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  const day = idx >= 0 ? idx : date.getDay(); // defensive fallback, never index HOURS with -1
  const minutes = (parseInt(get('hour'), 10) % 24) * 60 + parseInt(get('minute'), 10);
  return { day, minutes };
}

export function openStatus(date = new Date()) {
  const { day, minutes } = nowInCabaceiras(date);
  const [o, c] = HOURS[day];
  if (minutes >= o && minutes < c) {
    return { open: true, label: `Aberto agora · fecha às ${fmt(c)}`, short: `Aberto · fecha ${fmtShort(c)}`, day };
  }
  if (minutes < o) return { open: false, label: `Fechado · abre hoje às ${fmt(o)}`, short: `Fechado · abre ${fmtShort(o)}`, day };
  const next = (day + 1) % 7;
  return {
    open: false,
    label: `Fechado · abre ${next === 0 ? 'domingo' : 'amanhã'} às ${fmt(HOURS[next][0])}`,
    short: `Fechado · abre ${next === 0 ? 'dom.' : 'amanhã'} ${fmtShort(HOURS[next][0])}`,
    day,
  };
}

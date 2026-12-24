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
  1: [8 * 60, 19 * 60],
  2: [8 * 60, 19 * 60],
  3: [8 * 60, 19 * 60],
  4: [8 * 60, 19 * 60],
  5: [8 * 60, 19 * 60],
  6: [8 * 60, 19 * 60],
};

/**
 * Datas com horário especial (AAAA-MM-DD). `null` = fechado o dia todo.
 * O aviso da seção de horário aparece até o fim de `until` e some sozinho.
 */
export const SPECIAL_HOURS: Record<string, [number, number] | null> = {
  '2026-12-25': null,
};
export const SPECIAL_NOTICE = {
  title: 'Horário de Natal',
  dates: ['2026-12-25', '2026-12-26'],
  closing: 'Feliz Natal!',
  until: '2026-12-26',
};

export const DAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
/** Compact hour for the nav status: 8h, 19h, 19h30. */
const fmtShort = (m: number) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
export const fmtRange = (d: number) => `${fmt(HOURS[d][0])} às ${fmt(HOURS[d][1])}`;

export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const weekdayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();
/** Horário que vale numa data, já com as exceções. `null` = fechado. */
export const hoursOn = (iso: string) => (iso in SPECIAL_HOURS ? SPECIAL_HOURS[iso] : HOURS[weekdayOf(iso)]);
export const fmtHoursOn = (iso: string) => {
  const h = hoursOn(iso);
  return h ? `${fmt(h[0])} às ${fmt(h[1])}` : 'Fechado';
};

/** Current date/day/minute in Cabaceiras, independent of the visitor's timezone. */
export function nowInCabaceiras(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BUSINESS.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0';
  const iso = `${get('year')}-${get('month')}-${get('day')}`;
  const day = weekdayOf(iso);
  const minutes = (parseInt(get('hour'), 10) % 24) * 60 + parseInt(get('minute'), 10);
  return { iso, day, minutes };
}

export function openStatus(date = new Date()) {
  const { iso, day, minutes } = nowInCabaceiras(date);
  const today = hoursOn(iso);
  if (today && minutes >= today[0] && minutes < today[1]) {
    return { open: true, label: `Aberto agora | fecha às ${fmt(today[1])}`, short: `Aberto | fecha ${fmtShort(today[1])}`, day };
  }
  if (today && minutes < today[0]) {
    return { open: false, label: `Fechado | abre hoje às ${fmt(today[0])}`, short: `Fechado | abre ${fmtShort(today[0])}`, day };
  }
  // Próximo dia que abre, pulando feriados fechados
  let ahead = 1;
  while (ahead < 14 && !hoursOn(addDays(iso, ahead))) ahead++;
  const nextIso = addDays(iso, ahead);
  const next = weekdayOf(nextIso);
  const [o] = hoursOn(nextIso) ?? HOURS[next];
  const name = DAY_NAMES[next].toLowerCase();
  // Na versão curta, o dia só entra quando "abre 8h" daria a entender o dia errado
  const shortDay = !today || ahead > 1 ? `${name.slice(0, 3)} ` : '';
  return {
    open: false,
    label: `Fechado | abre ${ahead > 1 || next === 0 ? name : 'amanhã'} às ${fmt(o)}`,
    short: `Fechado | abre ${shortDay}${fmtShort(o)}`,
    day,
  };
}

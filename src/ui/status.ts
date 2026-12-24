import { BUSINESS, DAY_NAMES, HOURS, SPECIAL_NOTICE, addDays, fmtHoursOn, fmtRange, hoursOn, nowInCabaceiras, openStatus, weekdayOf } from '../data';
import { $, $$ } from '../lib/dom';

const WEEK = [1, 2, 3, 4, 5, 6, 0];
const LETTER = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const clockFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: BUSINESS.timeZone, hour: '2-digit', minute: '2-digit', hour12: false });

/** Status aberto/fechado no fuso de Cabaceiras: rótulos, relógio, semana, linha do dia, lista de horários e fachada. */
export function initStatus() {
  const hoursList = $('[data-hours]');
  const special = $('[data-special]');
  const week = $('[data-week]');
  const scene = $('[data-scene]');
  const dayOpen = $('[data-dayline-open]');
  const dayNow = $('[data-dayline-now]');
  let lastLabel = '';
  let lastDay = '';

  const render = () => {
    const st = openStatus();
    const { iso, day, minutes } = nowInCabaceiras();
    $$('[data-clock-time]').forEach((el) => (el.textContent = clockFmt.format(new Date())));

    if (st.label !== lastLabel) {
      lastLabel = st.label;
      $$('[data-status]').forEach((el) => (el.dataset.open = String(st.open)));
      $$('[data-status-label]').forEach((el) => (el.textContent = st.label));
      $$('[data-status-short]').forEach((el) => (el.textContent = st.short));
      if (scene) scene.dataset.night = String(!st.open);
      $$('[data-sign]').forEach((el) => (el.textContent = st.open ? 'ABERTO' : 'FECHADO'));
    }

    if (iso !== lastDay) {
      lastDay = iso;
      if (hoursList) {
        // Cada linha vale para a próxima vez que aquele dia cai, então o feriado aparece na semana certa
        hoursList.innerHTML = WEEK.map(
          (d) =>
            `<li class="${d === day ? 'is-today' : ''}"${d === day ? ' aria-current="date"' : ''}><span>${DAY_NAMES[d]}</span><span>${fmtHoursOn(addDays(iso, (d - day + 7) % 7))}</span></li>`,
        ).join('');
      }
      if (special) {
        const { title, dates, closing, until } = SPECIAL_NOTICE;
        special.hidden = iso > until;
        special.innerHTML = special.hidden
          ? ''
          : `<h3 class="special__title">${title}</h3><ul class="special__list">${dates
              .map((d) => {
                const [, m, dd] = d.split('-');
                return `<li><span>${DAY_NAMES[weekdayOf(d)]}, ${dd}/${m}</span><b>${fmtHoursOn(d)}</b></li>`;
              })
              .join('')}</ul><p class="special__closing">${closing}</p>`;
      }
      if (week) {
        week.innerHTML = WEEK.map(
          (d) =>
            `<li class="${d === day ? 'is-today' : ''}${HOURS[d][1] - HOURS[d][0] < 6 * 60 ? ' is-short' : ''}" aria-label="${DAY_NAMES[d]}: ${fmtRange(d)}"><i></i><span aria-hidden="true">${LETTER[d]}</span></li>`,
        ).join('');
      }
      if (dayOpen) {
        const [o, c] = hoursOn(iso) ?? [0, 0];
        dayOpen.style.left = `${(o / 1440) * 100}%`;
        dayOpen.style.width = `${((c - o) / 1440) * 100}%`;
      }
    }
    if (dayNow) dayNow.style.left = `${(minutes / 1440) * 100}%`;
  };

  render();
  setInterval(render, 20_000);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && render());
}

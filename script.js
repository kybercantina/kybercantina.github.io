// Mobile menu
const toggle = document.querySelector('.nav-toggle');
const links = document.querySelector('.nav-links');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
});
links.addEventListener('click', e => {
  if (e.target.tagName === 'A') {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

document.getElementById('year').textContent = new Date().getFullYear();

// ---------- Photo viewer (gallery page) ----------
const viewer = document.querySelector('.viewer');
if (viewer) {
  const photos = [...document.querySelectorAll('.gallery a')];
  let at = 0;
  const show = i => {
    at = (i + photos.length) % photos.length;
    const img = viewer.querySelector('img');
    img.src = photos[at].href;
    img.alt = photos[at].querySelector('img').alt;
    viewer.querySelector('p').textContent = photos[at].querySelector('span').textContent;
  };
  photos.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); show(i); viewer.showModal(); }));
  viewer.querySelector('.viewer-prev').addEventListener('click', () => show(at - 1));
  viewer.querySelector('.viewer-next').addEventListener('click', () => show(at + 1));
  viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
}

// ---------- Donation tracker ----------
// Numbers and the yearly link live in fundraising.js.
function renderTracker(f) {
  document.querySelectorAll('.btn-donate').forEach(a => { a.href = f.link; });
  const box = document.getElementById('tracker');
  if (!box || !(f.goal > 0)) return;
  const money = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const part = s => box.querySelector('.tracker-' + s);
  const percent = Math.floor(f.raised / f.goal * 100);
  const fill = Math.min(100, f.raised / f.goal * 100);
  const [y, m, d] = f.asOf.split('-').map(Number);
  const asOf = new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  part('amount').textContent = money(f.raised);
  part('goal').textContent = `raised of our ${money(f.goal)} goal for ${f.year}`;
  part('percent').textContent = percent >= 100 ? 'Goal reached!' : `${percent}%`;
  part('fill').style.width = fill + '%';
  part('bar').setAttribute('aria-valuenow', Math.floor(fill));
  part('bar').setAttribute('aria-label', `${f.year} fundraising progress`);
  part('note').textContent = (f.raised > 0 ? '' : `Be the first to donate in ${f.year}! `) + `Updated ${asOf}.`;

  // Mark last year's total on the bar as a target to beat.
  const last = f.past.find(p => p.year === f.year - 1);
  const showLast = Boolean(last);
  part('last').hidden = !showLast;
  part('mark').hidden = !showLast || last.raised >= f.goal;
  if (showLast) {
    part('last').textContent = `${last.year} total: ${money(last.raised)}`;
    part('mark').style.left = last.raised / f.goal * 100 + '%';
  }
  box.hidden = false;
}
if (typeof FUNDRAISING !== 'undefined') renderTracker(FUNDRAISING);

// ---------- Calendar ----------
const TYPE_LABEL = { home: 'Home game', store: 'Game store', con: 'Convention' };
// Event text comes from Google Calendar, so escape it before putting it in the page.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const parseDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const events = (typeof EVENTS !== 'undefined' ? EVENTS : [])
  .map(e => ({ ...e, d: parseDate(e.date), last: parseDate(e.end || e.date) }))
  .sort((a, b) => a.d - b.d);

// Multi-day events (like conventions) count on every day from first to last.
const isOn = (e, date) => e.d <= date && date <= e.last;

const today = new Date(); today.setHours(0, 0, 0, 0);
let view = new Date(today.getFullYear(), today.getMonth(), 1);
// If nothing is scheduled this month, open on the month of the next game.
const next = events.find(e => e.last >= today);
const monthEnd = new Date(view.getFullYear(), view.getMonth() + 1, 0);
if (next && !events.some(e => e.d <= monthEnd && e.last >= view)) {
  view = new Date(next.d.getFullYear(), next.d.getMonth(), 1);
}

const grid = document.querySelector('.cal-grid');
const title = document.querySelector('.cal-title');
const list = document.querySelector('.event-list');
const listTitle = document.querySelector('.upcoming-title');
let selected = null;

function renderCalendar() {
  title.textContent = view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  grid.innerHTML = '';
  ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(d => {
    const el = document.createElement('div');
    el.className = 'cal-dow';
    el.textContent = d;
    grid.appendChild(el);
  });
  const first = view.getDay();
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  for (let i = 0; i < first; i++) grid.appendChild(document.createElement('div'));
  for (let day = 1; day <= days; day++) {
    const date = new Date(view.getFullYear(), view.getMonth(), day);
    const dayEvents = events.filter(e => isOn(e, date));
    const el = document.createElement(dayEvents.length ? 'button' : 'div');
    el.className = 'cal-day';
    if (sameDay(date, today)) el.classList.add('today');
    if (date < today) el.classList.add('past');
    if (selected && sameDay(date, selected)) el.classList.add('selected');
    el.textContent = day;
    if (dayEvents.length) {
      el.classList.add('has-event', 'type-' + dayEvents[0].type);
      el.setAttribute('aria-label', `${date.toDateString()}: ${dayEvents.map(e => e.title).join(', ')}`);
      el.addEventListener('click', () => {
        selected = selected && sameDay(selected, date) ? null : date;
        renderCalendar();
        renderList();
      });
    }
    grid.appendChild(el);
  }
}

// Date block and weekday text for a card. Multi-day events show the whole range, like May 28–30.
function eventDates(e) {
  const month = d => d.toLocaleDateString('en-US', { month: 'short' });
  const weekday = (d, style) => d.toLocaleDateString('en-US', { weekday: style });
  if (sameDay(e.d, e.last)) {
    return { block: `<span class="m">${month(e.d)}</span><span class="d">${e.d.getDate()}</span>`, days: weekday(e.d, 'long') };
  }
  const sameMonth = e.d.getMonth() === e.last.getMonth() && e.d.getFullYear() === e.last.getFullYear();
  return {
    block: sameMonth
      ? `<span class="m">${month(e.d)}</span><span class="d">${e.d.getDate()}–${e.last.getDate()}</span>`
      : `<span class="span">${month(e.d)} ${e.d.getDate()} –<br>${month(e.last)} ${e.last.getDate()}</span>`,
    days: `${weekday(e.d, 'short')}–${weekday(e.last, 'short')}`,
  };
}

function renderList() {
  let shown;
  if (selected) {
    shown = events.filter(e => isOn(e, selected));
    listTitle.textContent = selected.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  } else {
    shown = events.filter(e => e.last >= today).slice(0, Number(list.dataset.limit) || 6);
    if (listTitle) listTitle.textContent = 'Upcoming games';
  }
  list.innerHTML = '';
  if (!shown.length) {
    list.innerHTML = '<li class="empty">No games posted yet. Check the Discord for the latest.</li>';
    return;
  }
  // Keep titles lined up when some cards have a wider date range.
  list.classList.toggle('has-ranges', shown.some(e => !sameDay(e.d, e.last)));
  shown.forEach(e => {
    const { block, days } = eventDates(e);
    // The card already shows the last day, so drop it from the time.
    const time = String(e.time ?? '').replace(/^All day, through .*/, 'All day');
    const li = document.createElement('li');
    li.className = 'event type-' + e.type;
    li.innerHTML = `
      <div class="event-date">
        ${block}
      </div>
      <div class="event-info">
        <h4>${esc(e.title)}${e.sample ? ' <em class="tag">Sample</em>' : ''}</h4>
        <p>${days} · ${esc(time)}</p>
        <p>${esc(e.location)} <span class="type">${TYPE_LABEL[e.type] || ''}</span></p>
      </div>`;
    list.appendChild(li);
  });
}

document.querySelectorAll('.cal-nav').forEach(btn =>
  btn.addEventListener('click', () => {
    view = new Date(view.getFullYear(), view.getMonth() + Number(btn.dataset.dir), 1);
    renderCalendar();
  })
);

// The schedule page has the calendar and list; the home page has only the list.
if (grid) renderCalendar();
if (list) renderList();

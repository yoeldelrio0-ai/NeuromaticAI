// Hero background: a live-looking dashboard, built in code.
// Leads arrive, get a reply, get booked; the counters and chart move with them.
// Illustrative data only. With reduced motion it renders once and stays still.
(function () {
  const root = document.getElementById('dash');
  if (!root) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const NAMES = ['Maria G.', 'James T.', 'Priya S.', 'Carlos R.', 'Ashley M.', 'Devon K.', 'Linda P.', 'Marcus B.',
    'Sofia L.', 'Ryan O.', 'Nina V.', 'Tom H.', 'Grace W.', 'Andre D.', 'Kelly F.', 'Omar A.'];
  const SOURCES = ['Website', 'Google ad', 'Phone call', 'Facebook', 'Referral', 'Instagram'];
  const ASKS = ['Estimate request', 'Consultation', 'Service call', 'Quote request', 'New customer', 'Follow-up visit'];
  const SLOTS = ['8:30 AM', '9:15 AM', '10:00 AM', '11:30 AM', '1:00 PM', '2:45 PM', '3:30 PM', '4:15 PM'];

  const $ = sel => root.querySelector(sel);
  const leadsEl = $('[data-leads]');
  const jobsEl = $('[data-jobs]');
  const bars = [...root.querySelectorAll('[data-bar]')];
  const kpi = {
    leads: $('[data-kpi="leads"]'), booked: $('[data-kpi="booked"]'),
    quotes: $('[data-kpi="quotes"]'), hours: $('[data-kpi="hours"]')
  };
  const state = { leads: 14, booked: 9, quotes: 6, hours: 18.5, n: 0, minute: 7 * 60 + 2 };

  const pick = (arr, i) => arr[i % arr.length];
  function clock(min) {
    let h = Math.floor(min / 60) % 24, m = min % 60;
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + String(m).padStart(2, '0') + ' ' + ap;
  }
  function pill(status) {
    return '<em class="pill ' + status.toLowerCase() + '">' + status + '</em>';
  }
  function leadRow(i, status, time) {
    const li = document.createElement('li');
    li.innerHTML = '<span class="who"><i>' + pick(NAMES, i)[0] + '</i><b>' + pick(NAMES, i) + '</b></span>' +
      '<span>' + pick(ASKS, i * 5) + '</span><span>' + pick(SOURCES, i * 7) + '</span>' +
      '<time>' + time + '</time>' + pill(status);
    li.dataset.i = i;
    return li;
  }
  function jobRow(i) {
    const li = document.createElement('li');
    li.innerHTML = '<time>' + pick(SLOTS, i * 3) + '</time><span><b>' + pick(NAMES, i) + '</b>' + pick(ASKS, i * 5) + '</span>';
    return li;
  }
  function setStatus(li, status) {
    const em = li.querySelector('em');
    em.className = 'pill ' + status.toLowerCase();
    em.textContent = status;
    li.dataset.status = status;
  }
  function renderKpis() {
    kpi.leads.textContent = state.leads;
    kpi.booked.textContent = state.booked;
    kpi.quotes.textContent = state.quotes;
    kpi.hours.textContent = state.hours.toFixed(1);
  }
  function bump(el) {
    if (reduce) return;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }

  // Starting state
  const seed = ['Booked', 'Replied', 'Booked', 'Booked', 'Replied', 'Booked', 'Booked'];
  seed.forEach((s, k) => {
    const li = leadRow(100 + k, s, clock(state.minute - 14 - k * 23));
    li.dataset.status = s;
    leadsEl.appendChild(li);
  });
  for (let k = 0; k < 5; k++) jobsEl.appendChild(jobRow(200 + k));
  const heights = [38, 52, 46, 64, 58, 72, 30];
  bars.forEach((b, k) => b.style.setProperty('--h', heights[k] + '%'));
  renderKpis();
  if (reduce) return;

  const MAX_ROWS = 7;
  function tick() {
    state.n++;
    state.minute += 9 + (state.n % 3) * 4;

    // The newest lead from last tick got a reply
    const prev = leadsEl.querySelector('li[data-status="New"]');
    if (prev) setStatus(prev, 'Replied');

    // A new lead arrives
    const li = leadRow(state.n, 'New', clock(state.minute));
    li.dataset.status = 'New';
    li.classList.add('enter');
    leadsEl.prepend(li);
    requestAnimationFrame(() => requestAnimationFrame(() => li.classList.remove('enter')));
    const rows = leadsEl.children;
    if (rows.length > MAX_ROWS) {
      const last = rows[rows.length - 1];
      last.classList.add('leave');
      setTimeout(() => last.remove(), 500);
    }
    state.leads++;
    bump(kpi.leads);

    // Every other tick, an earlier lead gets booked and lands on the schedule
    if (state.n % 2 === 0) {
      const replied = [...leadsEl.querySelectorAll('li[data-status="Replied"]')].pop();
      if (replied) {
        setStatus(replied, 'Booked');
        state.booked++;
        bump(kpi.booked);
        const job = jobRow(+replied.dataset.i);
        job.classList.add('enter');
        jobsEl.prepend(job);
        requestAnimationFrame(() => requestAnimationFrame(() => job.classList.remove('enter')));
        if (jobsEl.children.length > 5) jobsEl.lastElementChild.remove();
      }
    }
    if (state.n % 3 === 0) { state.quotes++; bump(kpi.quotes); }
    state.hours += 0.25;
    renderKpis();

    // Today's bar grows; after a while the week rolls over
    const today = bars[bars.length - 1];
    const h = Math.min(92, parseFloat(today.style.getPropertyValue('--h')) + 4);
    today.style.setProperty('--h', h + '%');
    if (h >= 92) {
      heights.push(heights.shift());
      heights[heights.length - 1] = 24;
      bars.forEach((b, k) => b.style.setProperty('--h', heights[k] + '%'));
    } else {
      heights[heights.length - 1] = h;
    }
  }

  let timer = null;
  function start() { if (!timer) timer = setInterval(tick, 2600); }
  function stop() { clearInterval(timer); timer = null; }
  // Only run while the hero is on screen and the tab is visible
  let onScreen = true;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; onScreen && !document.hidden ? start() : stop(); })
    .observe(root);
  document.addEventListener('visibilitychange', () => { onScreen && !document.hidden ? start() : stop(); });
  setTimeout(tick, 900);
})();

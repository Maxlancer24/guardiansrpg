(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const es = document.documentElement.lang === 'es';
  const t = (en, spanish) => es ? spanish : en;
  const format = new Intl.NumberFormat(es ? 'es-AR' : 'en-US');
  const num = n => format.format(n);
  const {curve, medals} = JSON.parse($('asc-rules').textContent);
  const starts = [0, 0];
  function requirement(level) {
    const base = Math.floor(level ** curve.GLOBAL_XP_BASE_EXP * curve.GLOBAL_XP_BASE_MULT);
    if (level <= curve.GLOBAL_XP_SCALE_START_LEVEL) return base;
    return Math.floor(base * (level / curve.GLOBAL_XP_SCALE_START_LEVEL) ** curve.GLOBAL_XP_SCALE_EXP);
  }
  function historicalXP(level, partial) {
    for (let n = starts.length; n <= level; n++) {
      const next = starts[n - 1] + requirement(n - 1);
      if (!Number.isSafeInteger(next)) throw new Error(tooLarge);
      starts.push(next);
    }
    const max = requirement(level) - 1;
    if (partial > max) throw new Error(t('XP within this level must be at most ', 'La XP dentro de este nivel debe ser como máximo ') + num(max) + '.');
    return safe(starts[level] + partial);
  }
  const tooLarge = t('This number is outside the calculator’s precision.', 'Este valor supera la precisión de la calculadora.');
  function safe(n) {
    if (!Number.isSafeInteger(n)) throw new Error(tooLarge);
    return n;
  }
  function read(id, min = 0) {
    const input = $(id);
    if (input.validity.badInput || input.value === '' || !Number.isInteger(input.valueAsNumber) || input.valueAsNumber < min) {
      throw new Error(t('Enter a whole number in ', 'Introduce un número entero en ') + input.labels[0].textContent.trim() + t(' (minimum ', ' (mínimo ') + min + ').');
    }
    return safe(input.valueAsNumber);
  }
  const entries = [...document.querySelectorAll('[data-item]')].map(row => ({
    row, id: row.dataset.item, name: row.querySelector('h4').textContent,
    cost: Number(row.dataset.price), kind: row.dataset.kind, add: row.querySelector('[data-add]'), count: 0
  }));
  let budget = null;
  function updateEstimate() {
    const first = $('period').value === 'first';
    $('first-period').disabled = $('first-period').hidden = !first;
    $('later-period').disabled = $('later-period').hidden = first;
    try {
      const xp = first ? historicalXP(read('level', 1), read('partial')) : read('personal');
      const earned = Math.floor(Math.sqrt(Math.floor(xp / 100)));
      const fromMedals = first ? Object.entries(medals).reduce((s, [id, value]) => safe(s + read(id) * value), 0) : 0;
      const fromLiberation = first ? read('liberation') : 0;
      budget = safe(earned + fromMedals + fromLiberation);
      $('payout').textContent = num(budget);
      $('breakdown').textContent = num(earned) + t(' from XP', ' por XP') + (first ? ' · ' + num(fromMedals) + t(' from season medals', ' por medallas') + ' · ' + num(fromLiberation) + t(' from liberations', ' por liberaciones') : '');
      $('validation').textContent = '';
    } catch (err) {
      budget = null;
      $('payout').textContent = '—';
      $('breakdown').textContent = '';
      $('validation').textContent = err.message;
    }
    renderPlan();
  }
  function renderPlan() {
    const spent = entries.reduce((s, e) => s + e.count * e.cost, 0);
    const left = budget === null ? null : budget - spent;
    const cart = $('selection');
    cart.replaceChildren();
    for (const e of entries) {
      const available = left !== null && e.cost <= left && !(e.kind === 'UNLOCKS' && e.count);
      e.add.disabled = !available;
      e.add.hidden = false;
      e.row.hidden = ($('category').value !== 'all' && $('category').value !== e.kind) || ($('affordable').checked && !available);
      if (!e.count) continue;
      const item = document.createElement('li');
      const details = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = e.name;
      details.append(title);
      const {effect, base, step} = e.row.dataset;
      const cost = num(e.count * e.cost) + ' pts';
      const meta = document.createElement('small');
      meta.textContent = cost;
      if (effect) {
        const total = Number(base) + (e.count - 1) * Number(step);
        const benefit = document.createElement('span');
        benefit.textContent = effect.replace('{}', num(total));
        details.append(benefit);
        if (e.kind !== 'EXCHANGES') meta.textContent = t('Rank ', 'Rango ') + num(e.count) + ' · ' + cost;
      }
      details.append(meta);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '−';
      remove.dataset.remove = e.id;
      remove.setAttribute('aria-label', t('Remove one ', 'Quitar uno de ') + e.name);
      item.append(details, remove);
      cart.append(item);
    }
    const shelves = [...document.querySelectorAll('[data-group]')];
    for (const shelf of shelves) shelf.hidden = !shelf.querySelector('[data-item]:not([hidden])');
    $('empty').hidden = shelves.some(s => !s.hidden);
    $('plan-empty').hidden = !!spent;
    $('balance').textContent = num(spent) + t(' pts planned', ' pts en el plan') + (left === null ? '' : ' · ' + (left < 0 ? t('Short by ', 'Te faltan ') + num(-left) + ' pts' : num(left) + t(' pts left', ' pts disponibles')));
  }
  $('estimate').addEventListener('submit', e => e.preventDefault());
  $('estimate').addEventListener('input', updateEstimate);
  $('period').addEventListener('change', updateEstimate);
  $('category').addEventListener('change', renderPlan);
  $('affordable').addEventListener('change', renderPlan);
  for (const e of entries) e.add.addEventListener('click', () => { e.count++; renderPlan(); });
  $('selection').addEventListener('click', event => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    const e = entries.find(item => item.id === button.dataset.remove);
    e.count--;
    renderPlan();
    const nextFocus = $('selection').querySelector('[data-remove="' + e.id + '"]') || $('selection').querySelector('button') || $('category');
    nextFocus.focus({preventScroll: true});
  });
  $('planner').hidden = $('filters').hidden = false;
  updateEstimate();
})();

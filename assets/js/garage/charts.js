/* =========================================================================
   EAU DE PÉTROLE — Instruments du cockpit (SVG, sans bibliothèque)
   Cadrans façon tableau de bord d'époque, compteurs kilométriques,
   courbes, barres, histogrammes et radar.
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const U = EDP.util;
  const CH = {};
  const pol = (cx, cy, r, deg) => { const a = (deg * Math.PI) / 180; return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; };
  const arc = (cx, cy, r, a0, a1) => { const [x0, y0] = pol(cx, cy, r, a0); const [x1, y1] = pol(cx, cy, r, a1); return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; };
  const niceMax = (v) => { if (v <= 5) return 5; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };

  /* Cadran : l'aiguille balaie à l'ouverture, comme au contact */
  CH.gauge = ({ value, max, label, sub = '', id, pointerValue, fixedMax = false, scaleUnit = '' }) => {
    const m = fixedMax ? Math.max(1, Number(max) || 1) : Math.max(niceMax(max || value || 1), value);
    const A0 = -125; const A1 = 125; const cx = 110; const cy = 110;
    const ang = A0 + ((A1 - A0) * Math.min(pointerValue === undefined ? value : pointerValue, m)) / m;
    let ticks = '';
    for (let i = 0; i <= 20; i += 1) {
      const a = A0 + ((A1 - A0) * i) / 20; const major = i % 5 === 0;
      const [x0, y0] = pol(cx, cy, major ? 74 : 79, a); const [x1, y1] = pol(cx, cy, 86, a);
      ticks += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" class="${major ? 'g-major' : 'g-minor'}"/>`;
      if (major) { const [tx, ty] = pol(cx, cy, 60, a); ticks += `<text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" class="g-num">${Math.round((m * i) / 20)}${scaleUnit}</text>`; }
    }
    return `<figure class="gauge" data-gauge="${ang.toFixed(1)}" id="${id || U.uid('g')}">
      <svg viewBox="0 0 220 222" role="img" aria-label="${U.esc(`${label} : ${value}`)}">
        <circle cx="${cx}" cy="${cy}" r="102" class="g-bezel"/><circle cx="${cx}" cy="${cy}" r="94" class="g-face"/>
        ${ticks}
        <g class="g-needle" style="transform: rotate(${A0}deg)"><path d="M${cx - 3} ${cy + 14}L${cx} ${cy - 82}L${cx + 3} ${cy + 14}Z"/></g>
        <circle cx="${cx}" cy="${cy}" r="9" class="g-cap"/>
        <text x="${cx}" y="${cy + 44}" class="g-value">${U.fmtNum(value)}</text>
      </svg>
      <figcaption><strong>${U.esc(label)}</strong>${sub ? `<span>${U.esc(sub)}</span>` : ''}</figcaption></figure>`;
  };
  /* Lance le balayage des aiguilles après insertion dans la page */
  CH.sweep = (root) => {
    U.$$('[data-gauge]', root).forEach((g, i) => {
      const n = g.querySelector('.g-needle'); const target = g.dataset.gauge;
      if (U.reducedMotion()) { n.style.transform = `rotate(${target}deg)`; return; }
      setTimeout(() => { n.style.transform = `rotate(125deg)`; setTimeout(() => { n.style.transform = `rotate(${target}deg)`; }, 520); }, 80 + i * 90);
    });
  };

  /* Compteur à rouleaux */
  CH.odometer = (value, label, hint = '') => {
    const digits = String(Math.max(0, Math.round(value))).padStart(4, '0').split('');
    return `<div class="odo"><span class="odo__drums" aria-hidden="true">${digits.map((d) => `<i>${d}</i>`).join('')}</span>
      <span class="odo__bottom"><span class="odo__label">${U.esc(label)}</span>${hint ? `<details class="odo__help"><summary aria-label="${U.esc(label + ' — information')}">i</summary><p>${U.esc(hint)}</p></details>` : ''}</span>
      <span class="visually-hidden">${U.esc(`${label} : ${value}`)}</span></div>`;
  };

  /* Courbes temporelles */
  CH.line = ({ labels, series, fmtLabel }) => {
    const W = 640; const H = 220; const P = { l: 34, r: 12, t: 12, b: 28 };
    const all = series.flatMap((s) => s.values); const max = niceMax(Math.max(1, ...all));
    const x = (i) => P.l + ((W - P.l - P.r) * i) / Math.max(1, labels.length - 1);
    const y = (v) => H - P.b - ((H - P.t - P.b) * v) / max;
    let grid = '';
    for (let k = 0; k <= 4; k += 1) { const v = (max * k) / 4; grid += `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" class="c-grid"/><text x="${P.l - 6}" y="${y(v) + 4}" class="c-axis" text-anchor="end">${Math.round(v)}</text>`; }
    const every = Math.ceil(labels.length / 6);
    const xl = labels.map((l, i) => (i % every === 0 ? `<text x="${x(i)}" y="${H - 8}" class="c-axis" text-anchor="middle">${U.esc(fmtLabel(l))}</text>` : '')).join('');
    const paths = series.map((s, si) => {
      const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
      const dots = s.values.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3" class="c-dot c-s${si}"><title>${U.esc(`${s.name}, ${fmtLabel(labels[i])} : ${v}`)}</title></circle>`).join('');
      return `<path d="${d}" class="c-line c-s${si}"/>${dots}`;
    }).join('');
    const legend = series.map((s, si) => `<span class="legend__item"><i class="c-s${si}"></i>${U.esc(s.name)}</span>`).join('');
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${U.esc(series.map((s) => `${s.name} : ${s.values.reduce((a, b) => a + b, 0)}`).join(', '))}">${grid}${xl}${paths}</svg><div class="legend">${legend}</div></div>`;
  };

  /* Barres horizontales accessibles (HTML) */
  CH.bars = (items, { max, fmt = (v) => U.fmtNum(v) } = {}) => {
    const m = max || Math.max(1, ...items.map((i) => i.value));
    return `<ol class="hbars">${items.map((i) => `<li class="${i.flag ? 'is-flag' : ''}"><span class="hbars__label">${U.esc(i.label)}</span>
      <span class="hbars__track"><span class="hbars__fill" style="width:${((i.value / m) * 100).toFixed(1)}%"></span></span><span class="hbars__val">${fmt(i.value)}</span>${i.note ? `<span class="hbars__note">${U.esc(i.note)}</span>` : ''}</li>`).join('')}</ol>`;
  };

  /* Histogramme vertical */
  CH.histogram = (buckets) => {
    const m = Math.max(1, ...buckets.map((b) => b.value));
    return `<div class="histo" role="img" aria-label="${U.esc(buckets.map((b) => `${b.label} : ${b.value}`).join(', '))}">${buckets.map((b) => `<div class="histo__col"><span class="histo__val">${b.value}</span><span class="histo__bar" style="height:${((b.value / m) * 100).toFixed(1)}%"></span><span class="histo__label">${U.esc(b.label)}</span></div>`).join('')}</div>`;
  };

  /* Radar : plus un point est proche du centre, plus la demande est forte */
  CH.radar = (groups) => {
    const S = 440; const c = S / 2; const R = 190;
    const top = groups.slice(0, 14); const maxScore = Math.max(1, ...top.map((g) => g.score));
    const golden = 137.508;
    const blips = top.map((g, i) => {
      const dist = 62 + Math.pow(1 - g.score / maxScore, 0.8) * (R - 78);
      const [x, y] = pol(c, c, dist, (i * golden + 20) % 360);
      const right = x >= c;
      const r = 5 + Math.min(10, g.persons * 1.6);
      const cls = g.inStock > 0 ? 'b-stock' : g.reserved > 0 ? 'b-reserved' : 'b-missing';
      const label = `${g.make} ${g.model}`;
      return `<g class="blip ${cls}" tabindex="0" role="button" data-blip="${U.esc(g.key)}" aria-label="${U.esc(label)}">
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r + 9).toFixed(1)}" class="blip__halo"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" class="blip__dot"/>
        ${i < 7 ? `<text x="${(right ? x + r + 6 : x - r - 6).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${right ? 'start' : 'end'}" class="blip__label">${U.esc(label)}</text>` : ''}</g>`;
    }).join('');
    const rings = [R, R * 0.66, R * 0.33].map((r) => `<circle cx="${c}" cy="${c}" r="${r.toFixed(1)}" class="r-ring"/>`).join('');
    return `<svg class="radar" viewBox="-80 0 ${S + 160} ${S}" aria-labelledby="radar-desc">
      <defs><linearGradient id="sweepGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="sw0"/><stop offset="1" class="sw1"/></linearGradient></defs>
      <circle cx="${c}" cy="${c}" r="${R + 14}" class="r-bezel"/>${rings}
      <line x1="${c - R}" y1="${c}" x2="${c + R}" y2="${c}" class="r-cross"/><line x1="${c}" y1="${c - R}" x2="${c}" y2="${c + R}" class="r-cross"/>
      <g class="r-sweep"><path d="M${c} ${c}L${c} ${c - R}A${R} ${R} 0 0 1 ${pol(c, c, R, 50).map((v) => v.toFixed(1)).join(' ')}Z" fill="url(#sweepGrad)"/></g>
      ${blips}<circle cx="${c}" cy="${c}" r="4" class="r-center"/></svg>`;
  };

  EDP.charts = CH;
})(window.EDP);

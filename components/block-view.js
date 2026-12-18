/* Просмотр технологического блока (слайды 2, 3) · данные из data/blocks.json.
   Один рендерер: зона-карточка → плитки оборудования с пиктограммой → люди (оранжевые кружки). */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const DATA = (window.GLP && window.GLP.blocks) || (window.GLP = { blocks: JSON.parse(document.getElementById('blocks-data').textContent) }).blocks;
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const CLS = { A: 'a', B: 'b', C: 'c', D: 'd' };
  const EXTRA = { wfi: '<path d="M16 4c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z"/><path d="M4 27h24"/>', hvac: '<circle cx="16" cy="16" r="10"/><path d="M16 16c0-5 4-7 6-5M16 16c5 0 7 4 5 6M16 16c0 5-4 7-6 5M16 16c-5 0-7-4-5-6"/>', micro: '<rect x="5" y="7" width="22" height="18" rx="3"/><circle cx="12" cy="16" r="3"/><circle cx="20" cy="13" r="2"/><circle cx="20" cy="20" r="1.5"/>', cabinet: '<rect x="6" y="4" width="20" height="24" rx="2"/><path d="M6 12h20M6 20h20M14 8h4M14 16h4M14 24h4"/>' };
  let NUM = {}, SC = 55, DOTS = false, SCHEM = false;
  const IC_TOOL = '<svg class="h-ic" viewBox="0 0 24 24" aria-hidden="true"><path d=\"M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z\"/></svg>', IC_USERS = '<svg class="h-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx=\"9\" cy=\"8\" r=\"3\"/><path d=\"M3 19c0-3.3 2.7-5 6-5s6 1.7 6 5\"/><circle cx=\"17\" cy=\"9\" r=\"2.3\"/><path d=\"M16.5 14c2.8 0 4.5 1.4 4.5 4\"/></svg>';
  const TW = 118, TH = 82, CH = 46, CG = 8, GAP = 10, PAD = 14;

  /* пиктограммы 32×32, единый штрих */
  const ICON = {
    laf: '<rect x="4" y="6" width="24" height="9" rx="1.5"/><path d="M8 10h16M8 12.5h16"/><path d="M6 15v10h20V15"/><rect x="12" y="19" width="8" height="4" rx="1"/>',
    washer: '<rect x="5" y="8" width="22" height="18" rx="3"/><path d="M10 16q3-3 6 0t6 0M10 21q3-3 6 0t6 0"/>',
    tunnel: '<rect x="3" y="10" width="26" height="12" rx="6"/><path d="M8 16h16M20 13l4 3-4 3"/>',
    vessel: '<path d="M8 6h16v14l-5 6h-6l-5-6z"/><path d="M16 6v12M12 18h8"/>',
    filter: '<path d="M6 7h20l-7 9v9l-6-3v-6z"/>',
    meter: '<circle cx="16" cy="16" r="10"/><path d="M16 16l5-5M9 20h14"/>',
    rabs: '<rect x="3" y="8" width="26" height="16" rx="2"/><path d="M3 16h26M9 8v16M23 8v16"/><circle cx="16" cy="12" r="1.6"/>',
    inspect: '<rect x="5" y="8" width="22" height="16" rx="2"/><circle cx="16" cy="16" r="4.5"/><path d="M19.5 19.5L24 24"/>',
    assembler: '<rect x="4" y="19" width="24" height="6" rx="1.5"/><path d="M9 19v-9h6v9M19 19v-6h5v6"/>',
    label: '<rect x="6" y="9" width="20" height="14" rx="2"/><path d="M10 14h12M10 18h7"/><path d="M21 17h3v3h-3z"/>',
    carton: '<path d="M5 11l11-5 11 5v12l-11 5-11-5z"/><path d="M5 11l11 5 11-5M16 16v12"/>',
    shrink: '<rect x="4" y="12" width="24" height="12" rx="2"/><path d="M8 12V8h16v4M9 18h14"/>',
    conveyor: '<rect x="3" y="16" width="26" height="6" rx="3"/><circle cx="8" cy="19" r="1.5"/><circle cx="24" cy="19" r="1.5"/><rect x="10" y="9" width="5" height="7"/><rect x="18" y="11" width="5" height="5"/>',
    spps: '<rect x="5" y="6" width="22" height="20" rx="2"/><path d="M10 11h12M10 16h12M10 21h12"/><circle cx="8" cy="11" r=".8"/><circle cx="8" cy="16" r=".8"/><circle cx="8" cy="21" r=".8"/>',
    tank: '<path d="M7 9a9 3 0 0 1 18 0v14a9 3 0 0 1-18 0z"/><path d="M7 9a9 3 0 0 0 18 0"/>',
    scrubber: '<rect x="10" y="4" width="12" height="24" rx="3"/><path d="M10 11h12M10 17h12M10 23h12"/>',
    dryer: '<rect x="5" y="8" width="22" height="16" rx="3"/><path d="M11 15c0-3 5-3 5 0s5 3 5 0"/>',
    hplc: '<rect x="12" y="3" width="8" height="26" rx="2"/><path d="M12 9h8M12 23h8"/><path d="M5 12h7M20 20h7"/>',
    evap: '<circle cx="14" cy="19" r="8"/><path d="M14 11V5h9l3 4"/><path d="M10 19h8"/>',
    lyo: '<rect x="5" y="5" width="22" height="22" rx="2"/><path d="M9 11h14M9 16h14M9 21h14"/>',
    titrator: '<path d="M16 4c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z"/><path d="M13 18a3 3 0 0 0 3 3"/>'
  };
  EXTRA.garment = '<path d="M11 5l-7 4 3 5 3-1.5V27h12V12.5l3 1.5 3-5-7-4c-1 2-2.5 3-5 3s-4-1-5-3z"/>'; EXTRA.hands = '<path d="M9 16V8a1.5 1.5 0 0 1 3 0v6M12 14V6a1.5 1.5 0 0 1 3 0v8M15 14V7a1.5 1.5 0 0 1 3 0v8M18 15v-5a1.5 1.5 0 0 1 3 0v8c0 5-3 8-7 8s-6-2-8-6l-1-2a1.5 1.5 0 0 1 3-1l2 3"/>'; EXTRA.door = '<rect x="8" y="4" width="16" height="24" rx="1.5"/><circle cx="20" cy="16" r="1.2"/><path d="M4 28h24"/>';
  Object.assign(ICON, EXTRA);
  const icon = k => `<g class="bv-ic" transform="scale(1)">${ICON[k] || '<rect x="6" y="6" width="20" height="20" rx="3"/>'}</g>`;
  const initials = n => n.replace(/[^А-Яа-яA-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
  const f1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');

  function tile(e, x, y, w, compact) {
    const fit = (t, f, ww) => Math.max(6.5, Math.min(f, (ww - 12) / (Math.max(1, t.length) * 0.58)));
    const n = NUM[e.id];
    if (compact) {
      const tw = w - 52;
      return `<g transform="translate(${x},${y})" class="bv-tile" data-eq="${e.id}"><title>${esc(e.name)} · ${esc(e.full || e.sub)}</title><g class="bv-in">
      <rect width="${w}" height="${CH}" rx="9" class="bv-tile-bg"/><g transform="translate(8,${(CH - 32) / 2})">${icon(e.kind)}</g>
      <text x="48" y="19" class="bv-tn" style="font-size:${fit(e.name, 10.5, tw + 20)}px">${esc(e.name)}</text>
      <text x="48" y="33" class="bv-ts" style="font-size:${fit(e.sub, 8.5, tw + 20)}px">${esc(e.sub)}</text>
      <text x="${w - 8}" y="12" text-anchor="end" class="bv-num">${n}</text></g></g>`;
    }
    return `<g transform="translate(${x},${y})" class="bv-tile" data-eq="${e.id}"><title>${esc(e.name)} · ${esc(e.full || e.sub)}</title><g class="bv-in">
      <rect width="${w}" height="${TH}" rx="9" class="bv-tile-bg"/>
      <text x="${w - 8}" y="14" text-anchor="end" class="bv-num">${n}</text>
      <g transform="translate(${w / 2 - 16},10)">${icon(e.kind)}</g>
      <text x="${w / 2}" y="54" text-anchor="middle" class="bv-tn" style="font-size:${fit(e.name, 10.5, w)}px">${esc(e.name)}</text>
      <text x="${w / 2}" y="69" text-anchor="middle" class="bv-ts" style="font-size:${fit(e.sub, 8.5, w)}px">${esc(e.sub)}</text></g></g>`;
  }
  /* линия розлива в RABS: зона A внутри зоны B */
  function rabsA(z, x, y, w, h, e) {
    const n = NUM[e.id], cx = x + w / 2;
    let s = `<g data-eq="${e.id}" class="bv-abox"><title>${esc(e.orig || e.name)} · ${esc(e.full || e.sub)}</title>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" class="bv-abg" fill="var(--cls-a-bg)" stroke="var(--cls-a-stroke)"/>
      <g transform="translate(${x + 10},${y + 10})"><rect width="18" height="18" rx="5" fill="var(--cls-a-stroke)"/><text x="9" y="12.8" text-anchor="middle" class="bv-badge">A</text></g>
      <text x="${x + 34}" y="${y + 23}" class="bv-zn" fill="var(--cls-a-text)" style="font-size:10.5px">${esc(z.inner.name.toUpperCase())}</text>
      <text x="${x + 10}" y="${y + 42}" class="bv-za">A · ${f1(w * h / (SC * SC))} м² · ${esc(z.inner.note)}</text>
      <text x="${x + w - 8}" y="${y + 14}" text-anchor="end" class="bv-num">${n}</text>`;
    const hx = x + 14, hw = w - 28, hy = y + 52;
    s += `<rect x="${hx}" y="${hy}" width="${hw}" height="9" rx="2" class="bv-hepa"/><text x="${cx}" y="${hy + 7}" text-anchor="middle" class="bv-hl-t">HEPA H14 · потолочный массив</text>`;
    for (let k = 0; k < 3; k++) { const px = x + w * (0.22 + 0.28 * k); s += `<path d="M${px - 14},${hy + 14} v${h * 0.12}" class="bv-lam"/><path d="M${px},${hy + 14} v${h * 0.12}" class="bv-lam"/><path d="M${px + 14},${hy + 14} v${h * 0.12}" class="bv-lam"/>`; }
    const by = y + h - 56;
    for (let k = 0; k < 3; k++) { const px = x + w * (0.22 + 0.28 * k); s += `<rect x="${px - 9}" y="${by - 30}" width="18" height="12" rx="2" class="bv-head"/><path d="M${px},${by - 18} v10" class="bv-needle"/>`; }
    s += `<rect x="${hx}" y="${by}" width="${hw}" height="22" rx="4" class="bv-belt"/>`;
    const cnt = Math.floor((hw - 12) / 15);
    for (let k = 0; k < cnt; k++) s += `<rect x="${hx + 8 + k * 15}" y="${by + 4}" width="6" height="14" rx="1.5" class="bv-cart"/>`;
    s += `<rect x="${hx - 4}" y="${hy - 4}" width="${hw + 8}" height="${by + 30 - hy}" rx="6" class="bv-glass"/>`;
    s += `<text x="${cx}" y="${y + h - 8}" text-anchor="middle" class="bv-tn" style="font-size:9.5px">Линия розлива O-RABS · Marya</text></g>`;
    return s;
  }
  function person(p, x, y) {
    return `<g transform="translate(${x},${y})" class="bv-person" data-person="${esc(p.key || p.name)}"><title>${esc(p.name)} · ${esc(p.salary)}</title><g class="bv-in"><circle r="26" fill="transparent" cy="10"/>
      <circle r="11" class="bv-pc"/><text y="3.6" text-anchor="middle" class="bv-pi">${esc(initials(p.name))}</text>
      <text y="25" text-anchor="middle" class="bv-pn">${esc(p.name)}</text><text y="36" text-anchor="middle" class="bv-ps">${esc(p.salary)}</text></g></g>`;
  }
  function zone(z, scale) {
    const c = CLS[z.class] || 'd', area = z.w * z.h / (scale * scale);
    let h = `<g class="bv-zone" data-zid="${z.id}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="14" class="bv-zbg" fill="var(--cls-${c}-bg)" stroke="var(--cls-${c}-stroke)"/>`;
    if (z.class) h += `<g transform="translate(${z.x + 14},${z.y + 14})"><rect width="18" height="18" rx="5" fill="var(--cls-${c}-stroke)"/><text x="9" y="12.8" text-anchor="middle" class="bv-badge">${z.class}</text></g>`;
    h += `<text x="${z.x + (z.class ? 40 : 14)}" y="${z.y + 27}" class="bv-zn" fill="var(--cls-${c}-text)">${esc(z.name.toUpperCase())}</text>`;
    h += `<text x="${z.x + 14}" y="${z.y + 48}" class="bv-za">${SCHEM ? (z.class ? 'класс ' + z.class : 'CNC · коридор') : (z.class ? z.class + ' · ' : '') + f1(area) + ' м² · ' + f1(z.w / scale) + '×' + f1(z.h / scale) + ' м' + (z.note ? ' · ' + esc(z.note) : '')}</text>`;
    if (z.pressure) h += `<g transform="translate(${z.x + z.w - 66},${z.y + (SCHEM ? 36 : 12)})"><rect width="54" height="18" rx="9" fill="#fff" stroke="var(--cls-${c}-stroke)" stroke-width=".8"/><text x="27" y="12.4" text-anchor="middle" class="bv-pr">${z.pressure}</text></g>`;
    // оборудование: плитки сеткой; если не влезает — компактный список; зона A внутри B — отдельная рамка
    const pc = z.people.length, dcols = Math.max(1, Math.floor((z.w - 2 * PAD) / 28)), drows = Math.ceil(pc / dcols), peopleH = pc ? (DOTS ? drows * 28 + 12 : 56) : 0, topY = z.y + 60, availH = z.h - 60 - peopleH - 8;
    const aw = z.w - 2 * PAD;
    let list = z.equipment, y = topY;
    if (z.inner) {
      const e = z.equipment.find(q => q.id === z.inner.eq);
      list = z.equipment.filter(q => q !== e);
      h += rabsA(z, z.x + 14, topY - 6, z.w - 28, availH + 6, e); y = z.y + z.h - peopleH;
    }
    if (list.length) {
      const n = list.length;
      let cols = Math.max(1, Math.floor((aw + GAP) / (TW + GAP))); cols = Math.min(cols, n);
      let rows = Math.ceil(n / cols), compact = false;
      if (rows * (TH + GAP) - GAP > availH) { compact = true; cols = 1; rows = n; if (rows * (CH + 6) - 6 > availH) cols = 2, rows = Math.ceil(n / 2); }
      const th = compact ? CH : TH, gp = compact ? 6 : GAP;
      const tw = compact ? (aw - GAP * (cols - 1)) / cols : (n === 1 ? Math.min(aw, 200) : Math.max(TW, Math.min(TW + 30, (aw - GAP * (cols - 1)) / cols)));
      list.forEach((e, i) => {
        const r = Math.floor(i / cols), k = i % cols, inRow = Math.min(cols, n - r * cols);
        const rowW = inRow * tw + (inRow - 1) * GAP, x0 = z.x + (z.w - rowW) / 2;
        h += tile(e, x0 + k * (tw + GAP), topY + r * (th + gp), tw, compact);
      });
      y = topY + rows * (th + gp) - gp + 8;
    }
    // люди — оранжевые кружки внизу зоны
    if (pc && DOTS) { z.people.forEach((p, i) => { const r = Math.floor(i / dcols), k = i % dcols, inRow = Math.min(dcols, pc - r * dcols), x0 = z.x + z.w / 2 - (inRow * 28) / 2; h += `<g transform="translate(${x0 + k * 28 + 14},${z.y + z.h - 14 - (drows - 1 - r) * 28 - 4})" class="bv-person"><title>${esc(p.name)} · ${esc(p.zone || '')}</title><circle r="10" class="bv-pc"/><text y="3" text-anchor="middle" class="bv-pi" style="font-size:7.5px">${esc(initials(p.name))}</text></g>`; }); }
    else if (pc) {
      const step = Math.min(120, (z.w - 2 * PAD) / pc), py = z.y + z.h - 52, tot = step * (pc - 1), px0 = z.x + z.w / 2 - tot / 2;
      z.people.forEach((p, i) => { h += person(p, px0 + i * step, py); });
    }
    const need = y + peopleH, have = z.y + z.h;
    if (need > have + 4) h += `<text x="${z.x + z.w - 14}" y="${z.y + z.h - 8}" text-anchor="end" class="bv-warn">не помещается</text>`;
    return h + '</g>';
  }
  function edge(a, b) {
    if (a.x + a.w < b.x || b.x + b.w < a.x) if (a.y + a.h < b.y) { const x1 = a.x + a.w / 2, x2 = b.x + b.w / 2, my = (a.y + a.h + b.y) / 2; return `M${x1},${a.y + a.h} L${x1},${my} L${x2},${my} L${x2},${b.y}`; }
    const ac = [a.x + a.w / 2, a.y + a.h / 2], bc = [b.x + b.w / 2, b.y + b.h / 2];
    const dx = bc[0] - ac[0], dy = bc[1] - ac[1];
    if (Math.abs(dx) / (a.w + b.w) >= Math.abs(dy) / (a.h + b.h)) {
      const s = dx > 0 ? 1 : -1, y = Math.max(a.y + 20, b.y + 20, Math.min(a.y + a.h, b.y + b.h) > Math.max(a.y, b.y) ? (Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) / 2 : ac[1]);
      return `M${s > 0 ? a.x + a.w : a.x},${y} L${s > 0 ? b.x : b.x + b.w},${y}`;
    }
    const s = dy > 0 ? 1 : -1, x = (Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2;
    const xx = Math.min(a.x + a.w, b.x + b.w) > Math.max(a.x, b.x) ? x : ac[0];
    return `M${xx},${s > 0 ? a.y + a.h : a.y} L${xx},${s > 0 ? b.y : b.y + b.h}`;
  }
  const DCOL = { people: 'var(--ds-accent)', material: 'var(--flow-material)', waste: '#8B5A3C' };
  function doorsSVG(B) {
    const x0 = 30, y0 = 30, w = B.w - 60, h = B.h - 60; let o = '';
    (B.doors || []).forEach(d => { const c = DCOL[d.type] || '#888', hz = d.side === 'n' || d.side === 's', L = 44;
      const cx = hz ? x0 + d.t * w : (d.side === 'w' ? x0 : x0 + w), cy = hz ? (d.side === 'n' ? y0 : y0 + h) : y0 + d.t * h;
      const sx = hz ? cx - L / 2 : cx, sy = hz ? cy : cy - L / 2, ex = hz ? cx + L / 2 : cx, ey = hz ? cy : cy + L / 2;
      const lx = hz ? cx : (d.side === 'w' ? cx - 9 : cx + 9), ly = hz ? (d.side === 'n' ? cy - 10 : cy + 19) : cy;
      o += `<g class="bv-door"><title>${esc(d.label)}</title><line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="#fff" stroke-width="7"/><line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`
        + `<text x="${lx}" y="${ly}" text-anchor="middle" class="bv-dl" fill="${c}" ${hz ? '' : `transform="rotate(-90 ${lx} ${ly})"`}>${esc(d.label)}</text></g>`; });
    return o;
  }
  function render(svg, B, st) {
    SC = B.scale;
    DOTS = !!B.dots; SCHEM = !!B.schematic; NUM = {}; let c = 0; B.zones.forEach(z => z.equipment.forEach(e => { NUM[e.id] = ++c; }));
    if (B.corridor) B.corridor.w = Math.max(S_MIN, B.w - 45 - B.corridor.x);
    svg.setAttribute('viewBox', `0 0 ${B.w} ${B.h}`);
    let h = `<defs><marker id="bv-arrp-${svg.dataset.block}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--flow-personnel)"/></marker><marker id="bv-arr-${svg.dataset.block}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--flow-material)"/></marker>
      <pattern id="bv-dots-${svg.dataset.block}" width="55" height="55" patternUnits="userSpaceOnUse"><circle cx="0" cy="0" r="1" fill="#D0D4DD"/></pattern></defs>
      <rect x="30" y="30" width="${B.w - 60}" height="${B.h - 60}" rx="14" fill="url(#bv-dots-${svg.dataset.block})" stroke="var(--ds-ink-4)" stroke-width="1"/>`;
    if (B.corridor) { const c = B.corridor; h += `<g data-zid="corridor" class="bv-cg"><rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" class="bv-corr"/><text x="${c.x + c.w / 2}" y="${c.y + 24}" text-anchor="middle" class="bv-ct">↔ ${esc(c.label)}</text></g>`; }
    const Z = {}; B.zones.forEach(z => Z[z.id] = z);
    B.zones.forEach(z => { h += zone(z, B.scale); });
    h += doorsSVG(B);
    B.flows.forEach(f => { const pers = f[2] === 'personnel'; h += `<path d="${edge(Z[f[0]], Z[f[1]])}" class="bv-flow ${pers ? 'bv-fp' : ''}" ${f[3] ? 'stroke-dasharray="5 4"' : ''} marker-end="url(#bv-arr${pers ? 'p' : ''}-${svg.dataset.block})"/>`; });
    if (st && st.sel) h += overlay(B, st);
    svg.innerHTML = h;
  }
  const ALL = B => B.zones.concat(B.corridor ? [Object.assign(B.corridor, { id: 'corridor', name: 'Коридор' })] : []);
  const rectOf = (B, id) => ALL(B).find(z => z.id === id);
  /* размеры выбранной секции + расстояние до коридора + ручки */
  function overlay(B, st) {
    const r = rectOf(B, st.sel); if (!r) return ''; const S = B.scale, m = v => f1(v / S);
    let o = `<g class="bv-ov" pointer-events="none"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="14" class="bv-selrect"/>`;
    const lbl = (x, y, t) => `<g transform="translate(${x},${y})"><rect x="-26" y="-8" width="52" height="15" rx="7" fill="#fff" stroke="var(--ds-accent)" stroke-width=".8"/><text y="3" text-anchor="middle" class="bv-dim">${t}</text></g>`;
    o += `<path d="M${r.x},${r.y - 12} H${r.x + r.w} M${r.x},${r.y - 16} v8 M${r.x + r.w},${r.y - 16} v8" class="bv-dl"/>${lbl(r.x + r.w / 2, r.y - 12, m(r.w) + ' м')}`;
    o += `<path d="M${r.x + r.w + 12},${r.y} V${r.y + r.h} M${r.x + r.w + 8},${r.y} h8 M${r.x + r.w + 8},${r.y + r.h} h8" class="bv-dl"/>${lbl(r.x + r.w + 12, r.y + r.h / 2, m(r.h) + ' м')}`;
    const c = B.corridor;
    if (c && r.id !== 'corridor' && r.x < c.x + c.w && c.x < r.x + r.w) {
      const cx = Math.max(r.x, c.x) + Math.min(r.w, c.w) / 2 * 0 + (Math.min(r.x + r.w, c.x + c.w) - Math.max(r.x, c.x)) / 2;
      if (r.y + r.h <= c.y) o += `<path d="M${cx},${r.y + r.h} V${c.y}" class="bv-dl dash"/>${lbl(cx, (r.y + r.h + c.y) / 2, m(c.y - r.y - r.h) + ' м')}`;
      else if (c.y + c.h <= r.y) o += `<path d="M${cx},${c.y + c.h} V${r.y}" class="bv-dl dash"/>${lbl(cx, (c.y + c.h + r.y) / 2, m(r.y - c.y - c.h) + ' м')}`;
    }
    o += '</g>';
    if (st.edit) {
      const xs = [r.x, r.x + r.w / 2, r.x + r.w], ys = [r.y, r.y + r.h / 2, r.y + r.h], D = { nw: [0, 0], n: [1, 0], ne: [2, 0], e: [2, 1], se: [2, 2], s: [1, 2], sw: [0, 2], w: [0, 1] };
      o += Object.keys(D).map(d => `<circle class="bv-h bv-h-${d}" data-h="${d}" cx="${xs[D[d][0]]}" cy="${ys[D[d][1]]}" r="4"/>`).join('');
    }
    return o;
  }
  const HDRM = 1.1, S_MIN = 100;
  function zoneOK(z, w, h) {
    const hh = h - HDRM - (z.people.length ? 1 : 0), es = z.equipment || [];
    if (w < 2 || hh < 1) return false;
    for (const e of es) { const a = e.size[0], b = e.size[1]; if (!((w >= a + 1 && hh >= b + 1) || (w >= b + 1 && hh >= a + 1))) return false; }
    return w * h >= es.reduce((s, e) => s + e.size[0] * e.size[1], 0) * 2 + HDRM * 3;
  }
  function why(z, w, h) {
    const hh = h - HDRM - (z.people.length ? 1 : 0), es = z.equipment || [], m = zoneMin(z), f = q => (Math.round(q * 10) / 10).toString().replace('.', ',');
    for (const e of es) { const a = e.size[0], b = e.size[1]; if (!((w >= a + 1 && hh >= b + 1) || (w >= b + 1 && hh >= a + 1))) return `«${e.name}» ${f(a)}×${f(b)} м с проходами по 0,5 м не помещается · минимум ${f(m.w)} × ${f(m.h)} м`; }
    if (w < m.w || h < m.h) return `меньше минимума ${f(m.w)} × ${f(m.h)} м (заголовок, проходы${z.people.length ? ', люди' : ''})`;
    return `площадь меньше минимума ${f(m.a)} м² (2× оборудование + заголовок) · сейчас ${f(w * h)} м²`;
  }
  function zoneMin(z) {
    const es = z.equipment || [], side = es.reduce((m, e) => Math.max(m, Math.min(e.size[0], e.size[1])), 0.5);
    return { w: Math.max(2, side + 1), h: side + 1 + HDRM + (z.people.length ? 1 : 0), a: es.reduce((s, e) => s + e.size[0] * e.size[1], 0) * 2 + HDRM * 3 };
  }
  (window.GLP = window.GLP || {}).zoneOK = zoneOK; window.GLP.zoneMin = zoneMin; window.GLP.zoneWhy = why;
  const overlaps = B => { const z = B.zones, bad = new Set(), e = 0.5; for (let a = 0; a < z.length; a++) for (let b = a + 1; b < z.length; b++) { const p = z[a], q = z[b]; if (p.x + p.w - e > q.x && q.x + q.w - e > p.x && p.y + p.h - e > q.y && q.y + q.h - e > p.y) { bad.add(p.id); bad.add(q.id); } } return bad; };

  /* правая панель, если её нет в разметке слайда */
  function autoPanel(svg, B) {
    const pan = svg.closest('.slide').querySelector('.side-panel'); if (!pan || pan.children.length) return;
    let h = '', ne = 0, np = 0;
    B.zones.forEach(z => { if (z.equipment.length) { ne += z.equipment.length; h += `<div class="sp-group"><div class="sp-group-title">${esc(z.name)}</div>${z.equipment.map(e => `<div class="sp-item dot-${CLS[z.class] || 'd'}"><span class="dot"></span><div><span class="name">${esc(e.orig || e.name)}</span><div class="meta">${esc(e.full || e.sub)}</div></div></div>`).join('')}</div>`; } });
    let ph = ''; B.zones.forEach(z => z.people.forEach(p => { np++; ph += `<div class="sp-item"><span class="dot" style="background:var(--accent);"></span><div><span class="name">${esc(p.key || p.name)}</span><div class="meta">${esc(z.name)}${p.salary ? ' · ' + esc(p.salary) : ''}</div></div></div>`; }));
    pan.innerHTML = (ne ? `<h3>${IC_TOOL}Оборудование · ${ne} ед.</h3>${h}` : '') + `<h3 style="margin-top:${ne ? 20 : 0}px;">${IC_USERS}Люди · ${np} чел</h3>${ph}`;
  }
  /* связка схема ⇄ список справа (делегирование: схема перерисовывается) */
  function link(svg, B) {
    const slide = svg.closest('.slide'), items = [...slide.querySelectorAll('.side-panel .sp-item')];
    const byName = {}; B.zones.forEach(z => z.equipment.forEach(e => { byName[(e.orig || e.name).trim()] = e; }));
    const emap = {}, pmap = {}; let matched = 0, pm = 0, ptot = 0, total = 0;
    B.zones.forEach(z => { total += z.equipment.length; ptot += z.people.length; });
    items.forEach(it => {
      const nm = it.querySelector('.name'); if (!nm) return; const k = nm.textContent.trim(), e = byName[k];
      if (e) { matched++; it.dataset.eq = e.id; emap[e.id] = it; nm.insertAdjacentHTML('afterbegin', `<span class="bv-pn-n">${NUM[e.id]}</span>`); }
      else if (B.zones.some(z => z.people.some(p => (p.key || p.name) === k))) { it.dataset.person = k; pmap[k] = it; pm += B.zones.reduce((s, z) => s + z.people.filter(p => (p.key || p.name) === k).length, 0); }
    });
    const hl = (kind, id, on) => { svg.querySelectorAll(`[data-${kind}="${CSS.escape(id)}"]`).forEach(g => g.classList.toggle('bv-hl', on)); const m = (kind === 'eq' ? emap : pmap)[id]; if (m) m.classList.toggle('bv-hl', on); };
    const over = (e, on) => { const t = e.target.closest ? e.target.closest('[data-eq],[data-person]') : null; if (t) hl(t.dataset.eq ? 'eq' : 'person', t.dataset.eq || t.dataset.person, on); };
    svg.addEventListener('mouseover', e => over(e, true)); svg.addEventListener('mouseout', e => over(e, false));
    items.forEach(it => { const kind = it.dataset.eq ? 'eq' : it.dataset.person ? 'person' : null; if (!kind) return; const id = it.dataset.eq || it.dataset.person; it.addEventListener('mouseenter', () => hl(kind, id, true)); it.addEventListener('mouseleave', () => hl(kind, id, false)); });
    const tb = slide.querySelector('.canvas-toolbar');
    if (tb) tb.insertAdjacentHTML('beforeend', `<span>Люди · <b>${ptot}</b>${pm !== ptot ? ` · в списке <b>${pm}</b>` : ''}</span><span>Оборудование · <b>${total}</b>${matched !== total ? ` · в списке <b>${matched}</b>` : ''}</span>`);
  }

  /* редактор блока: перетаскивание, 8 ручек, размеры в метрах, коридор */
  function editor(svg, B) {
    const id = svg.dataset.block, KEY = 'glp1-block-' + id, S = B.scale, MINP = 2 * S; let STEP = (window.GLP.step || 0.5) * S;
    const base = JSON.parse(JSON.stringify({ w: B.w, h: B.h, z: B.zones.map(z => [z.id, z.x, z.y, z.w, z.h]), c: B.corridor ? [B.corridor.x, B.corridor.y, B.corridor.w, B.corridor.h] : null }));
    const snapshot = () => ({ w: B.w, h: B.h, z: B.zones.map(z => [z.id, z.x, z.y, z.w, z.h]), c: B.corridor ? [B.corridor.x, B.corridor.y, B.corridor.w, B.corridor.h] : null });
    const apply = s => { B.w = s.w; B.h = s.h; s.z.forEach(a => { const z = B.zones.find(q => q.id === a[0]); if (z) { z.x = a[1]; z.y = a[2]; z.w = a[3]; z.h = a[4]; } }); if (s.c && B.corridor) { [B.corridor.x, B.corridor.y, B.corridor.w, B.corridor.h] = s.c; } };
    const st = { edit: false, sel: null, hist: [], hi: -1, saved: null, drag: null };
    try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.z && s.z.length === base.z.length) apply(s); } catch (e) {}
    st.hist = [snapshot()]; st.hi = 0;
    const host = svg.parentNode;
    const bar = document.createElement('div'); bar.className = 'plan-toolbar bv-bar';
    const secs = document.createElement('div'); secs.className = 'plan-stats bv-secs';
    host.insertBefore(bar, svg); host.insertBefore(secs, svg);
    const snapG = v => 30 + Math.round((v - 30) / STEP) * STEP;
    const save = () => { st.saved = new Date(); try { localStorage.setItem(KEY, JSON.stringify(snapshot())); } catch (e) {} };
    const commit = () => { st.hist = st.hist.slice(0, st.hi + 1); st.hist.push(snapshot()); st.hi = st.hist.length - 1; save(); };
    const go = d => { const i = st.hi + d; if (i < 0 || i >= st.hist.length) return; st.hi = i; apply(JSON.parse(JSON.stringify(st.hist[i]))); save(); draw(); };
    function select(sid) { st.sel = sid; draw(); }
    function drawBar() {
      const r = st.sel && rectOf(B, st.sel), mm = v => Math.round(v / S * 100) / 100;
      bar.innerHTML = `<button class="pe-btn ${st.edit ? 'on' : ''}" data-a="edit">${st.edit ? 'Режим правки' : 'Править раскладку'}</button>`
        + (st.edit ? `<span class="pe-sep"></span><label class="pe-f">Сетка<select data-a="step">${[0.25, 0.5, 1].map(q => `<option value="${q}" ${q === STEP / S ? 'selected' : ''}>${q} м</option>`).join('')}</select></label><span class="pe-f">Модуль <input type="number" step="0.5" min="10" data-a="mw" value="${mm(B.w - 60)}"> × <input type="number" step="0.5" min="6" data-a="mh" value="${mm(B.h - 60)}"> м</span><button class="pe-btn" data-a="pack" title="Сдвинуть секции вплотную к левому верхнему углу и сжать модуль">Уплотнить</button><button class="pe-btn" data-a="fit" title="Сжать модуль до габарита секций">Ужать модуль</button>`
        + (r ? `<span class="pe-sep"></span><span class="pe-f">${esc(r.name)} <input type="number" step="0.5" min="2" data-a="sw" value="${mm(r.w)}"> × <input type="number" step="0.5" min="2" data-a="sh" value="${mm(r.h)}"> м</span>` : '<span class="pe-hint">выберите секцию на схеме</span>')
        + `<span class="pe-sep"></span><button class="pe-btn" data-a="undo" ${st.hi > 0 ? '' : 'disabled'}>↶</button><button class="pe-btn" data-a="redo" ${st.hi < st.hist.length - 1 ? '' : 'disabled'}>↷</button><button class="pe-btn" data-a="reset">Сбросить</button>` : '<span class="pe-hint">Двигайте секции и меняйте размеры, площади пересчитываются</span>')
        + (st.hint ? `<span class="pe-hint pe-warn">${esc(st.hint)}</span>` : '')
        + (st.saved ? `<span class="pe-saved">СОХРАНЕНО ${String(st.saved.getHours()).padStart(2, '0')}:${String(st.saved.getMinutes()).padStart(2, '0')}</span>` : '');
    }
    function drawSecs() {
      const tot = B.zones.reduce((s, z) => s + z.w * z.h / (S * S), 0), bad = overlaps(B);
      secs.innerHTML = `<div class="ps-grid bv-g"><div class="ps-cell"><div class="ps-l">Модуль</div><div class="ps-v">${f1((B.w - 60) * (B.h - 60) / (S * S))} м²</div><div class="ps-s">${f1((B.w - 60) / S)} × ${f1((B.h - 60) / S)} м</div></div><div class="ps-cell"><div class="ps-l">Секции Σ</div><div class="ps-v">${f1(tot)} м²</div><div class="ps-s">${B.zones.length} секций · ${Math.round(tot / ((B.w - 60) * (B.h - 60) / (S * S)) * 100)}% модуля</div></div></div>`
        + `<div class="ps-list">${B.zones.map(z => `<button class="ps-row bv-sec ${st.sel === z.id ? 'on' : ''}" data-zone="${z.id}"><span>${esc(z.name)}</span><b>${f1(z.w / S)}×${f1(z.h / S)}</b><i>${f1(z.w * z.h / (S * S))} м²</i></button>`).join('')}</div>`
        + (bad.size ? `<div class="ps-warn">Секции пересекаются: ${[...bad].map(i => esc(rectOf(B, i).name)).join(', ')}</div>` : '');
      const sl = svg.closest('.slide'), tb = sl.querySelector('.canvas-toolbar');
      if (tb) [...tb.querySelectorAll('span')].forEach(sp => { if (/^Площадь/.test(sp.textContent.trim())) sp.innerHTML = `Площадь · <b>${f1(tot)} м²</b>`; });
    }
    function draw() { render(svg, B, st); drawBar(); drawSecs(); svg.classList.toggle('bv-edit', st.edit); window.dispatchEvent(new Event('glp:blocks')); }
    (window.GLP.api = window.GLP.api || {})[id] = { pack() { return fitPack(true); }, setModule(wm, hm) { const mr = Math.max(...B.zones.map(z => z.x + z.w)), mb = Math.max(...B.zones.map(z => z.y + z.h), B.corridor ? B.corridor.y + B.corridor.h : 0); B.w = Math.max(Math.round(wm * S) + 60, mr + 30); B.h = Math.max(Math.round(hm * S) + 60, mb + 30); commit(); draw(); } };
    const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    svg.addEventListener('pointerdown', e => {
      if (!st.edit) return; const h = e.target.closest('[data-h]'), g = e.target.closest('[data-zid]');
      if (!h && !g) { select(null); return; }
      const sid = h ? st.sel : g.dataset.zid; if (!h && st.sel !== sid) { st.sel = sid; draw(); }
      const r = rectOf(B, sid); st.drag = { id: sid, mode: h ? h.dataset.h : 'move', p0: pt(e), r0: { x: r.x, y: r.y, w: r.w, h: r.h }, moved: false };
      try { svg.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
      const d = st.drag; if (!d) return; const p = pt(e), dx = p.x - d.p0.x, dy = p.y - d.p0.y, r = rectOf(B, d.id), o = d.r0, fx = 30, fy = 30, fw = B.w - 30, fh = B.h - 30;
      let L = o.x, T = o.y, R = o.x + o.w, Bt = o.y + o.h;
      if (d.mode === 'move') { const nx = Math.max(snapG(o.x + dx), fx), ny = Math.max(snapG(o.y + dy), fy); L = nx; T = ny; R = nx + o.w; Bt = ny + o.h; }
      else { if (d.mode.includes('w')) L = Math.min(snapG(o.x + dx), R - MINP); if (d.mode.includes('e')) R = Math.max(snapG(o.x + o.w + dx), L + MINP); if (d.mode.includes('n')) T = Math.min(snapG(o.y + dy), Bt - MINP); if (d.mode.includes('s')) Bt = Math.max(snapG(o.y + o.h + dy), T + MINP); L = Math.max(L, fx); T = Math.max(T, fy); if (!zoneOK(r, (R - L) / S, (Bt - T) / S)) { const hn = window.GLP.zoneWhy(r, (R - L) / S, (Bt - T) / S); if (st.hint !== hn) { st.hint = hn; drawBar(); } return; } }
      if (st.hint) { st.hint = null; drawBar(); }
      if (R + 30 > B.w) B.w = R + 30; if (Bt + 30 > B.h) B.h = Bt + 30;
      if (L !== r.x || T !== r.y || R - L !== r.w || Bt - T !== r.h) { r.x = L; r.y = T; r.w = R - L; r.h = Bt - T; d.moved = true; draw(); }
    });
    const end = () => { const d = st.drag; st.drag = null; if (d && d.moved) { commit(); draw(); } };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    function fitPack(pk) {
        if (pk && overlaps(B).size) { st.hint = 'сначала уберите наложение секций, затем «Уплотнить»'; draw(); return false; }
        if (pk) { const G = Math.round(0.4 * S), M = 40, fixed = B.corridor ? [B.corridor] : [], placed = fixed.slice(), ov = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;
          [...B.zones].sort((a, b) => a.x - b.x || a.y - b.y).forEach(z => { let nx = M; placed.forEach(p => { if (ov(z.y, z.y + z.h, p.y, p.y + p.h) && p.x + p.w <= z.x + 1) nx = Math.max(nx, p.x + p.w + G); }); z.x = Math.min(z.x, nx); placed.push(z); });
          const pl2 = fixed.slice(); [...B.zones].sort((a, b) => a.y - b.y || a.x - b.x).forEach(z => { let ny = M; pl2.forEach(p => { if (ov(z.x, z.x + z.w, p.x, p.x + p.w) && p.y + p.h <= z.y + 1) ny = Math.max(ny, p.y + p.h + G); }); z.y = Math.min(z.y, ny); pl2.push(z); }); }
        B.w = Math.max(...B.zones.map(z => z.x + z.w)) + 40; B.h = Math.max(...B.zones.map(z => z.y + z.h), B.corridor ? B.corridor.y + B.corridor.h : 0) + 40; commit(); draw();
      return true; }
    bar.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
      if (k === 'edit') { st.edit = !st.edit; if (!st.edit) st.sel = null; draw(); }
      else if (k === 'fit' || k === 'pack') fitPack(k === 'pack');
      else if (k === 'undo') go(-1); else if (k === 'redo') go(1);
      else if (k === 'reset') { apply(JSON.parse(JSON.stringify(base))); st.sel = null; commit(); draw(); } });
    bar.addEventListener('change', e => { const a = e.target.dataset.a, v = parseFloat(e.target.value); if (!(v > 0)) return;
      if (a === 'step') { STEP = v * S; window.GLP.step = v; try { localStorage.setItem('glp1-step', v); } catch (x) {} drawBar(); return; }
      const mr = Math.max(...B.zones.map(z => z.x + z.w)) + 30, mb = Math.max(...B.zones.map(z => z.y + z.h), B.corridor ? B.corridor.y + B.corridor.h : 0) + 30;
      if (a === 'mw') B.w = Math.max(Math.round(v * S) + 60, mr); else if (a === 'mh') B.h = Math.max(Math.round(v * S) + 60, mb);
      else if (a === 'sw' || a === 'sh') { const r = rectOf(B, st.sel); if (!r) return; const nw = a === 'sw' ? Math.round(v * S) : r.w, nh = a === 'sh' ? Math.round(v * S) : r.h; if (!zoneOK(r, nw / S, nh / S)) { st.hint = window.GLP.zoneWhy(r, nw / S, nh / S); draw(); return; } st.hint = null; if (r.x + nw + 30 > B.w) B.w = r.x + nw + 30; if (r.y + nh + 30 > B.h) B.h = r.y + nh + 30; r.w = nw; r.h = nh; }
      commit(); draw(); });
    secs.addEventListener('click', e => { const b = e.target.closest('.bv-sec'); if (b) { st.sel = b.dataset.zone; draw(); } });
    secs.addEventListener('mouseover', e => { const b = e.target.closest('.bv-sec'); if (b) svg.querySelectorAll(`.bv-zone[data-zid="${b.dataset.zone}"]`).forEach(n => n.classList.add('bv-zhl')); });
    secs.addEventListener('mouseout', e => { const b = e.target.closest('.bv-sec'); if (b) svg.querySelectorAll('.bv-zhl').forEach(n => n.classList.remove('bv-zhl')); });
    draw();
  }
  function derive(B) {
    const map = { null: 's1', D: 's2', C: 's3', B: 's4', A: 's5' }, Z = {}; B.zones.forEach(z => { Z[z.id] = z; z.people = []; });
    ['fill', 'synth', 'lab', 'office', 'tech'].forEach(b => DATA[b].zones.forEach(z => z.people.forEach(p => { const t = Z[map[z.class || null]]; if (t) t.people.push({ name: p.name, salary: p.salary, zone: DATA[b].title + ' · ' + z.name }); })));
  }
  document.querySelectorAll('svg[data-block]').forEach(s => { const B = DATA[s.dataset.block]; if (B.derive) derive(B); if (B.schematic) { render(s, B, null); return; } let c = 0; B.zones.forEach(z => z.equipment.forEach(e => { NUM[e.id] = ++c; })); autoPanel(s, B); link(s, B); editor(s, B); });
})();

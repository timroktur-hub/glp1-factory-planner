/* Редактор раскладки завода · слайд 1
   Источник правды — layout (data/layout.json → localStorage). Метры, 1 м = 30 px.
   Паттерн по BoardCanvas / useDraggableResizable: drag за тело, 8 ручек resize,
   живая правка DOM во время жеста, commit на отпускании, фокус = наверх по z. */
(function () {
  const svg = document.getElementById('plan-svg');
  if (!svg) return;
  const S = 30, X0 = 50, Y0 = 50, MIN = 1, KEY = 'glp1-plan-layout-v1';
  const NS = 'http://www.w3.org/2000/svg';
  const PRESS = { A: '+25 Па', B: '+20 Па', C: '+10 Па', D: '+5 Па' };
  const GLP = (window.GLP = window.GLP || {}); GLP.blocks = GLP.blocks || JSON.parse(document.getElementById('blocks-data').textContent);
  const HDR_M = 1.2, BSC = 55;
  const base = JSON.parse(document.getElementById('plan-layout').textContent);
  let layout = clone(base);
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.version === base.version) layout = s; } catch (e) {}
  layout.items.forEach(i => { delete i.icon; }); // без эмодзи, в том числе в ранее сохранённых раскладках
  const wrap = document.getElementById('plan-wrap'), bar = document.getElementById('plan-toolbar'), stats = document.getElementById('plan-stats');
  const state = { edit: false, sel: null, savedAt: null, hist: [], hi: -1 };
  const nodes = {}; // id -> {g, art}
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  const f1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
  GLP.getLayout = () => layout;
  const byId = id => layout.items.find(i => i.id === id);
  const snap = v => Math.round(v / layout.snap_m) * layout.snap_m;
  const r2 = v => Math.round(v * 100) / 100;
  const bounds = () => ({ w: Math.max(...layout.items.map(i => i.x + i.w)) + 0.3, h: Math.max(...layout.items.map(i => i.y + i.h)) + 0.3 });

  /* ───── статический каркас (defs, фон, оси, слои) ───── */
  const L = {};
  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function buildFrame() {
    svg.innerHTML = '';
    const defs = el('defs', {}, svg);
    defs.innerHTML = `<pattern id="pl-dots" width="${S}" height="${S}" patternUnits="userSpaceOnUse"><circle cx="0" cy="0" r="0.8" fill="#D0D4DD" opacity="0.7"/></pattern>
      <marker id="pl-arr-m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--flow-material)"/></marker>
      <marker id="pl-arr-w" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8B5A3C"/></marker>
      <marker id="pl-arr-p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--flow-personnel)"/></marker>`;
    L.plant = el('g', {}, svg); L.ticks = el('g', { fill: 'var(--ds-ink-3)', 'font-size': 10, 'font-weight': 600, style: 'font-family:var(--ds-font-label)' }, svg);
    L.items = el('g', {}, svg); L.corner = el('g', {}, svg); L.flows = el('g', { 'pointer-events': 'none' }, svg); L.labels = el('g', { 'pointer-events': 'none' }, svg); svg.appendChild(L.corner);
  }
  function drawPlant() {
    const W = layout.plant.w_m * S, H = layout.plant.h_m * S;
    svg.setAttribute('viewBox', `0 0 ${W + 100} ${H + 140}`);
    L.plant.innerHTML = `<rect x="${X0}" y="${Y0}" width="${W}" height="${H}" rx="16" fill="#fff"/><rect x="${X0}" y="${Y0}" width="${W}" height="${H}" rx="16" fill="url(#pl-dots)" stroke="var(--ds-border-strong)" stroke-width="1.2"/>`;
    let t = ''; for (let m = 0; m <= layout.plant.w_m; m += 5) t += `<text x="${X0 + m * S}" y="40" text-anchor="middle">${m}м</text>`;
    for (let m = 5; m <= layout.plant.h_m; m += 5) t += `<text x="40" y="${Y0 + m * S + 3}" text-anchor="end">${m}м</text>`;
    L.ticks.innerHTML = t;
    L.corner.innerHTML = state.edit ? `<circle class="ph pl-corner" cx="${X0 + W}" cy="${Y0 + H}" r="5"><title>Потяните, чтобы изменить размер завода</title></circle>` : '';
    L.labels.innerHTML = (layout.labels || []).map(l => { const col = l.kind === 'personnel' ? 'var(--flow-personnel)' : l.kind === 'waste' ? '#8B5A3C' : 'var(--flow-material)'; return `<text x="${X0 + l.x * S}" y="${Y0 + l.y * S}" text-anchor="${l.anchor || 'start'}" style="font-size:10px;font-weight:700;fill:${col};">${l.text}</text>`; }).join('');
  }

  /* ───── связь с блоками (синтез, розлив, лаборатория, офис, техзона) ───── */
  const linked = i => i.block && GLP.blocks[i.block];
  function modSize(i) { const B = GLP.blocks[i.block]; return { w: r2((B.w - 60) / B.scale), h: r2((B.h - 60) / B.scale + HDR_M) }; }
  function syncLinked() { let ch = false; layout.items.forEach(i => { if (!linked(i)) return; const m = modSize(i); if (Math.abs(m.w - i.w) > 0.001 || Math.abs(m.h - i.h) > 0.001) { i.w = m.w; i.h = m.h; ch = true; if (nodes[i.id]) paint(i); } }); return ch; }
  function pushLinked() { layout.items.forEach(i => { if (!linked(i)) return; const m = modSize(i); if ((Math.abs(m.w - i.w) > 0.001 || Math.abs(m.h - i.h) > 0.001) && GLP.api && GLP.api[i.block]) GLP.api[i.block].setModule(i.w, i.h - HDR_M); }); const bad = layout.items.filter(i => linked(i) && (modSize(i).w > i.w + 0.001 || modSize(i).h > i.h + 0.001)); syncLinked(); if (bad.length) state.hint = `«${bad[0].name}» нельзя сжать меньше габарита его секций (${f1(bad[0].w)} × ${f1(bad[0].h)} м). Уменьшите секции на вкладке блока или нажмите «Уплотнить завод».`; }
  window.addEventListener('glp:blocks', () => { if (!svg.__ready) return; syncLinked(); layout.items.forEach(i => { if (linked(i) && nodes[i.id]) paint(i); }); refresh(); });
  const CLSC = { A: 'a', B: 'b', C: 'c', D: 'd' };
  function groupHTML(i) {
    const B = GLP.blocks[i.block], k = S / B.scale, oy = HDR_M * S; let h = '';
    if (B.corridor) { const c = B.corridor; h += `<rect x="${(c.x - 30) * k}" y="${oy + (c.y - 30) * k}" width="${c.w * k}" height="${c.h * k}" rx="4" fill="#fff" fill-opacity=".7" stroke="var(--ds-ink-4)" stroke-dasharray="3 3"/>`; }
    B.zones.forEach(z => {
      const x = (z.x - 30) * k, y = oy + (z.y - 30) * k, w = z.w * k, hh = z.h * k, c = CLSC[z.class] || null;
      const fill = c ? `var(--cls-${c}-bg)` : '#fff', stk = c ? `var(--cls-${c}-stroke)` : 'var(--ds-ink-4)', tx = c ? `var(--cls-${c}-text)` : 'var(--ds-ink-1)';
      h += `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="6" fill="${fill}" stroke="${stk}" stroke-width=".9" stroke-opacity=".7"/>`;
      const words = z.name.split(' '), lines = []; let cur = '';
      words.forEach(wd => { if ((cur + ' ' + wd).trim().length * 5.6 > w - 12 && cur) { lines.push(cur); cur = wd; } else cur = (cur + ' ' + wd).trim(); }); lines.push(cur);
      lines.slice(0, 3).forEach((l, n) => { h += `<text x="${x + 6}" y="${y + 13 + n * 10}" style="font-family:var(--ds-font-ui);font-weight:600;font-size:8.5px;fill:${tx};">${l}</text>`; });
      const ly = y + 13 + Math.min(3, lines.length) * 10 + 2;
      if (hh > ly - y + 12) h += `<text x="${x + 6}" y="${ly + 4}" style="font-family:var(--ds-font-label);font-size:8px;fill:var(--ds-ink-3);">${f1(z.w * z.h / (B.scale * B.scale))} м² · ${f1(z.w / B.scale)}×${f1(z.h / B.scale)}</text>`;
      if (z.inner && hh > 90) h += `<rect x="${x + 6}" y="${y + hh * 0.42}" width="${w - 12}" height="${hh * 0.26}" rx="4" fill="var(--cls-a-bg)" stroke="var(--cls-a-stroke)" stroke-width=".9"/><text x="${x + 11}" y="${y + hh * 0.42 + 11}" style="font-family:var(--ds-font-ui);font-weight:700;font-size:8px;fill:var(--cls-a-text);">A · RABS</text>`;
    });
    const DC = { people: 'var(--ds-accent)', material: 'var(--flow-material)', waste: '#8B5A3C' }, fw = (B.w - 60) * k, fh = (B.h - 60) * k;
    (B.doors || []).forEach(d => { const c = DC[d.type] || '#888', hz = d.side === 'n' || d.side === 's', L = 18, cx = hz ? d.t * fw : (d.side === 'w' ? 0 : fw), cy = oy + (hz ? (d.side === 'n' ? 0 : fh) : d.t * fh);
      const x1 = hz ? cx - L / 2 : cx, y1 = hz ? cy : cy - L / 2, x2 = hz ? cx + L / 2 : cx, y2 = hz ? cy : cy + L / 2;
      h += `<g><title>${d.label}</title><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="5"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="3" stroke-linecap="round"/></g>`; });
    return { html: h, fits: true };
  }
  function blockSections() { const out = []; layout.items.forEach(i => { if (!linked(i)) return; const B = GLP.blocks[i.block], s2 = B.scale * B.scale; B.zones.forEach(z => { let a = z.w * z.h / s2; if (z.inner) { const pc = z.people.length ? 56 : 0, ia = (z.w - 28) * (z.h - 60 - pc - 8 + 6) / s2; out.push({ cls: 'A', a: ia }); a -= ia; } out.push({ cls: z.class || null, a }); }); }); return out; }

  /* ───── зоны ───── */
  const area = i => i.w * i.h;
  function headHTML(i) {
    if (i.block) { const W = i.w * S; return `<text x="12" y="23" style="font-family:var(--ds-font-ui);font-weight:600;font-size:11px;letter-spacing:.02em;fill:var(--ds-ink-1);">${i.name}</text><text x="${W - 12}" y="23" text-anchor="end" style="font-family:var(--ds-font-label);font-size:9.5px;fill:var(--ds-ink-3);">${f1(area(i))} м² · ${f1(i.w)}×${f1(i.h - HDR_M)} м</text>`; }
    const W = i.w * S, H = i.h * S, st = i.style, a = f1(area(i)) + ' м²';
    const ff = 'font-family:var(--ds-font-ui);font-weight:600;', fm = 'font-family:var(--ds-font-label);';
    const icon = i.icon ? i.icon + ' ' : '';
    if (i.type === 'corridor') {
      const vert = H > W;
      return vert ? `<text transform="translate(${W / 2},${H / 2}) rotate(-90)" text-anchor="middle" style="${fm}font-size:9px;letter-spacing:.08em;fill:var(--ds-ink-3);">${i.name}</text>`
        : `<text x="${W / 2}" y="${H / 2 + 3}" text-anchor="middle" style="${fm}font-size:10px;letter-spacing:.08em;fill:var(--ds-ink-3);">${i.name} · ${a}</text>`;
    }
    if (H <= 45) return `<text x="${W / 2}" y="${H / 2 + 3}" text-anchor="middle" style="${ff}font-size:9px;fill:${st.text};">${icon}${i.name} · ${a}${i.note && W > 240 ? ' · ' + i.note : ''}</text>`;
    const badge = ['A', 'B', 'C', 'D'].includes(i.class);
    if (H <= 75) return `<text x="${W / 2}" y="19" text-anchor="middle" style="${ff}font-size:9px;fill:${st.text};">${icon}${i.name}</text>`
      + `<text x="${W / 2}" y="32" text-anchor="middle" style="${fm}font-size:8px;fill:var(--ds-ink-3);">${i.class ? i.class + ' · ' : ''}${a}${i.note && W > 90 ? ' · ' + i.note : ''}</text>`;
    if (W < 130) {
      const bc = ['A', 'B', 'C', 'D'].includes(i.class) ? i.class.toLowerCase() : null;
      const words = i.name.split(' '), lines = []; let cur = '';
      words.forEach(w => { if ((cur + ' ' + w).trim().length * 6.2 > W - 16 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); lines.push(cur);
      let hn = bc ? `<g transform="translate(8,8)"><rect width="16" height="16" rx="5" fill="var(--cls-${bc}-stroke)"/><text x="8" y="11.5" text-anchor="middle" fill="#fff" style="font-family:var(--ds-font-ui);font-size:9px;font-weight:700;">${i.class}</text></g>` : '';
      hn += `<text x="${bc ? 30 : 8}" y="20" style="${fm}font-size:8.5px;fill:var(--ds-ink-3);">${a}</text>`;
      lines.forEach((l, k) => { hn += `<text x="8" y="${38 + k * 11}" style="${ff}font-size:9px;fill:${st.text};">${l}</text>`; });
      return hn;
    }
    let h = '';
    const meta = `${i.class ? i.class + ' · ' : ''}${a}${i.note ? ' · ' + i.note : ''}`;
    if (badge) {
      h += `<g transform="translate(10,10)"><rect width="18" height="18" rx="5" fill="var(--cls-${i.class.toLowerCase()}-stroke)"/><text x="9" y="13" text-anchor="middle" fill="#fff" style="font-family:var(--ds-font-ui);font-size:10px;font-weight:700;">${i.class}</text></g>`;
      h += `<text x="38" y="23" style="${ff}font-size:11px;letter-spacing:.02em;fill:${st.text};">${i.name}</text><text x="38" y="36" style="${fm}font-size:9px;fill:var(--ds-ink-3);">${meta}</text>`;
      if (W >= 240) h += `<g transform="translate(${W - 66},11)"><rect width="56" height="16" rx="8" fill="#fff" stroke="var(--cls-${i.class.toLowerCase()}-stroke)" stroke-opacity=".5"/><circle cx="9" cy="8" r="2.5" fill="var(--cls-${i.class.toLowerCase()}-stroke)"/><text x="16" y="11.5" style="${fm}font-size:8.5px;font-weight:600;fill:var(--cls-${i.class.toLowerCase()}-text);">${PRESS[i.class]}</text></g>`;
    } else {
      h += `<text x="${W / 2}" y="25" text-anchor="middle" style="${ff}font-size:11px;letter-spacing:.02em;fill:${st.text};">${icon}${i.name}</text><text x="${W / 2}" y="40" text-anchor="middle" style="${fm}font-size:9px;fill:var(--ds-ink-3);">${meta}</text>`;
    }
    return h;
  }

  /* ───── содержимое зоны: авто-раскладка по размеру ───── */
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function chipHTML(p, x, y, w, cls) {
    const c = cls && cls !== 'CNC' ? cls.toLowerCase() : 'cnc';
    return `<g transform="translate(${x},${y})"><rect width="${w}" height="28" rx="14" fill="#fff" stroke="var(--ds-border-strong)" filter="url(#ms-soft-shadow)"/><circle cx="14" cy="14" r="10" fill="var(--cls-${c}-stroke)"/><text x="14" y="18" text-anchor="middle" fill="#fff" style="font-family:var(--ds-font-ui);font-size:11px;font-weight:700;">${esc(p.name[0].toUpperCase())}</text><text x="30" y="${p.salary ? 13 : 18}" style="font-family:var(--ds-font-content);font-size:11px;font-weight:600;fill:var(--ds-ink-1);">${esc(p.name)}</text>${p.salary ? `<text x="30" y="24" style="font-family:var(--ds-font-label);font-size:9px;fill:var(--ds-ink-3);">${esc(p.salary)}</text>` : ''}</g>`;
  }
  const TILE_H = 34, GAP = 6, PAD = 8;
  // возвращает {html, need, have, fits}
  function contentHTML(i) {
    if (i.block) return groupHTML(i);
    const c = i.contents; if (!c || i.type !== 'zone') return { html: '', fits: true };
    const W = i.w * S, H = i.h * S, hh = H <= 45 ? 0 : H <= 75 ? 38 : W < 130 ? 38 + 11 * Math.ceil(i.name.length * 6.2 / (W - 16)) : ['A', 'B', 'C', 'D'].includes(i.class) ? 40 : 46;
    const aw = W - PAD * 2, top = hh + 2, have = H - top - PAD;
    let y = top, h = '';
    const eq = c.equipment || [];
    if (eq.length) {
      const wide = eq.some(e => e.wide);
      const cols = Math.max(1, Math.min(eq.length, Math.floor((aw + GAP) / (wide ? 150 : 64 + GAP))));
      const tw = (aw - GAP * (cols - 1)) / cols;
      eq.forEach((e, k) => {
        const cx = PAD + (k % cols) * (tw + GAP), cy = top + Math.floor(k / cols) * (TILE_H + GAP);
        const fit = (t, f) => Math.max(6, Math.min(f, (tw - 10) / (Math.max(1, t.length) * 0.6)));
        const fn = fit(e.name, tw < 80 ? 8.5 : 9), fsb = fit(e.sub || '', 8);
        h += `<g transform="translate(${cx},${cy})"><rect width="${tw}" height="${TILE_H}" rx="6" fill="#fff" stroke="var(--ds-ink-4)" stroke-width="0.8" ${e.dashed ? 'stroke-dasharray="3 2"' : ''}/><circle cx="7" cy="7" r="2" fill="var(--ds-positive)"/><text x="${tw / 2}" y="${e.sub ? 15 : 21}" text-anchor="middle" style="font-family:var(--ds-font-content);font-size:${fn}px;font-weight:600;fill:var(--ds-ink-1);">${esc(e.name)}</text>${e.sub ? `<text x="${tw / 2}" y="27" text-anchor="middle" style="font-family:var(--ds-font-label);font-size:${fsb}px;fill:var(--ds-ink-3);">${esc(e.sub)}</text>` : ''}</g>`;
      });
      y = top + Math.ceil(eq.length / cols) * (TILE_H + GAP);
    }
    const pp = layout.show_people ? (c.people || []) : [];
    if (pp.length) {
      let x = PAD, cy = y + 2;
      pp.forEach(p => {
        const w = Math.min(aw, Math.max(78, Math.round(38 + p.name.length * 6)));
        if (x > PAD && x + w > PAD + aw) { x = PAD; cy += 28 + GAP; }
        h += chipHTML(p, x, cy, w, i.class); x += w + GAP;
      });
      y = cy + 28 + GAP;
    }
    const need = y - top - GAP;
    return { html: h, need, have, fits: need <= have + 0.5 };
  }
  const DIRS = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  function handlesHTML(i) {
    const W = i.w * S, H = i.h * S, pos = { nw: [0, 0], n: [W / 2, 0], ne: [W, 0], e: [W, H / 2], se: [W, H], s: [W / 2, H], sw: [0, H], w: [0, H / 2] };
    return DIRS.map(d => `<circle class="ph ph-${d}" data-dir="${d}" cx="${pos[d][0]}" cy="${pos[d][1]}" r="3.5"/>`).join('');
  }
  function paint(i) {
    const n = nodes[i.id], W = i.w * S, H = i.h * S, st = i.style;
    n.g.setAttribute('transform', `translate(${X0 + i.x * S},${Y0 + i.y * S})`);
    n.bg.setAttribute('width', W); n.bg.setAttribute('height', H);
    n.clip.setAttribute('width', W); n.clip.setAttribute('height', H);
    n.head.innerHTML = headHTML(i); n.content.innerHTML = contentHTML(i).html;
    n.handles.innerHTML = state.edit && state.sel === i.id ? handlesHTML(i) : '';
    n.g.classList.toggle('sel', state.sel === i.id);
  }
  function build() {
    buildFrame(); drawPlant();
    layout.items.forEach(i => {
      const g = el('g', { class: 'pz pz-' + i.type, 'data-id': i.id }, L.items);
      const cp = el('clipPath', { id: 'pc-' + i.id }, g); const clip = el('rect', { rx: 12 }, cp);
      const bg = el('rect', { class: 'pz-bg', rx: i.type === 'corridor' ? 6 : 12, fill: i.style.fill, stroke: i.style.stroke, 'stroke-width': i.style.sw, 'stroke-dasharray': i.style.dash || null }, g);
      const clipG = el('g', { 'clip-path': `url(#pc-${i.id})`, 'pointer-events': 'none' }, g);
      const head = el('g', { 'pointer-events': 'none' }, g), handles = el('g', { class: 'pz-handles' }, g);
      nodes[i.id] = { g, bg, clip, head, handles, content: clipG }; paint(i);
    });
    refresh();
  }

  /* ───── потоки: связи между зонами ───── */
  const rectPx = i => ({ x: X0 + i.x * S, y: Y0 + i.y * S, w: i.w * S, h: i.h * S });
  function edge(a, b) { // точка на границе a в сторону центра b
    const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const dx = cb.x - ca.x, dy = cb.y - ca.y; if (!dx && !dy) return ca;
    const s = Math.min(dx ? a.w / 2 / Math.abs(dx) : 1e9, dy ? a.h / 2 / Math.abs(dy) : 1e9);
    return { x: ca.x + dx * s, y: ca.y + dy * s };
  }
  function drawFlows() {
    let h = '';
    layout.flows.forEach(f => {
      const a = byId(f.from), b = byId(f.to); if (!a || !b) return;
      const ra = rectPx(a), rb = rectPx(b); let p, q;
      const ox0 = Math.max(ra.x, rb.x), ox1 = Math.min(ra.x + ra.w, rb.x + rb.w), oy0 = Math.max(ra.y, rb.y), oy1 = Math.min(ra.y + ra.h, rb.y + rb.h);
      if (ox1 > ox0 && (ra.y + ra.h <= rb.y + 0.5 || rb.y + rb.h <= ra.y + 0.5)) { const x = (ox0 + ox1) / 2; if (ra.y < rb.y) { p = { x, y: ra.y + ra.h }; q = { x, y: rb.y }; } else { p = { x, y: ra.y }; q = { x, y: rb.y + rb.h }; } }
      else if (oy1 > oy0 && (ra.x + ra.w <= rb.x + 0.5 || rb.x + rb.w <= ra.x + 0.5)) { const y = (oy0 + oy1) / 2; if (ra.x < rb.x) { p = { x: ra.x + ra.w, y }; q = { x: rb.x, y }; } else { p = { x: ra.x, y }; q = { x: rb.x + rb.w, y }; } }
      else { p = edge(ra, rb); q = edge(rb, ra); }
      if (Math.hypot(q.x - p.x, q.y - p.y) < 6) return;
      const pers = f.kind === 'personnel', waste = f.kind === 'waste', col = pers ? 'var(--flow-personnel)' : waste ? '#8B5A3C' : 'var(--flow-material)';
      h += `<path d="M ${p.x} ${p.y} L ${q.x} ${q.y}" stroke="${col}" stroke-width="2" fill="none" ${f.dash ? 'stroke-dasharray="4 3"' : ''} opacity="${f.kind === 'material' ? 1 : .75}" marker-end="url(#${pers ? 'pl-arr-p' : waste ? 'pl-arr-w' : 'pl-arr-m'})"/>`;
    });
    L.flows.innerHTML = h;
  }

  /* ───── проверки и площади ───── */
  const zones = () => layout.items.filter(i => i.type === 'zone');
  function overlaps() {
    const bad = new Set(), z = layout.items.filter(i => i.type === 'zone'), e = 0.001;
    const W = layout.plant.w_m, H = layout.plant.h_m;
    z.forEach(i => { if (i.x < -e || i.y < -e || i.x + i.w > W + e || i.y + i.h > H + e) bad.add(i.id); });
    for (let a = 0; a < z.length; a++) for (let b = a + 1; b < z.length; b++) {
      const p = z[a], q = z[b];
      if (p.parent === q.id || q.parent === p.id) continue;
      if (p.x + p.w - e > q.x && q.x + q.w - e > p.x && p.y + p.h - e > q.y && q.y + q.h - e > p.y) { bad.add(p.id); bad.add(q.id); }
    }
    return bad;
  }
  function refresh() {
    drawFlows();
    const bad = overlaps();
    const tight = new Set(zones().filter(i => !contentHTML(i).fits).map(i => i.id));
    Object.keys(nodes).forEach(id => { nodes[id].g.classList.toggle('bad', bad.has(id)); nodes[id].g.classList.toggle('tight', tight.has(id)); });
    drawStats(bad, tight); drawBar();
  }
  function drawStats(bad, tight) {
    const net = i => area(i) - zones().filter(k => k.parent === i.id).reduce((s, k) => s + area(k), 0);
    const bs = blockSections();
    const sum = c => zones().filter(i => !i.block && (i.class || null) === c).reduce((s, i) => s + net(i), 0) + bs.filter(x => x.cls === c).reduce((s, x) => s + x.a, 0);
    const setT = (id, t) => { const n = document.getElementById(id); if (n) n.textContent = t; };
    setT('hero-area', f1(layout.plant.w_m * layout.plant.h_m)); setT('hero-area-sub', f1(layout.plant.w_m) + ' × ' + f1(layout.plant.h_m) + ' м · зоны ' + f1(zones().reduce((s, i) => s + net(i), 0)) + ' м²'); setT('s1-dims', f1(layout.plant.w_m) + ' × ' + f1(layout.plant.h_m) + ' м');
    const zt = zones().reduce((s, i) => s + net(i), 0), ct = layout.items.filter(i => i.type === 'corridor').reduce((s, i) => s + area(i), 0);
    const pa = layout.plant.w_m * layout.plant.h_m, free = pa - zt - ct;
    const cell = (l, v, s, cls) => `<div class="ps-cell ${cls || ''}"><div class="ps-l">${l}</div><div class="ps-v">${v}</div><div class="ps-s">${s || ''}</div></div>`;
    let h = '<div class="ps-grid">'
      + cell('Завод', f1(pa) + ' м²', f1(layout.plant.w_m) + ' × ' + f1(layout.plant.h_m) + ' м')
      + cell('Зоны Σ', f1(zt) + ' м²', Math.round(zt / pa * 100) + '% площади')
      + cell('Коридоры', f1(ct) + ' м²', '')
      + cell('Свободно', f1(free) + ' м²', free < 0 ? 'не хватает места' : 'резерв', free < 0 ? 'neg' : '')
      + ['A', 'B', 'C', 'D', 'CNC'].map(c => cell(c === 'CNC' ? 'CNC' : 'Класс ' + c, f1(sum(c)) + ' м²', '', 'k-' + c.toLowerCase())).join('')
      + cell('Прочее', f1(zt - ['A', 'B', 'C', 'D', 'CNC'].reduce((s, c) => s + sum(c), 0)) + ' м²', 'без класса и проходы') + '</div>';
    h += '<div class="ps-list">' + zones().map(i => `<button class="ps-row ${state.sel === i.id ? 'on' : ''} ${bad.has(i.id) ? 'bad' : ''} ${tight && tight.has(i.id) ? 'tight' : ''}" data-id="${i.id}"><span>${i.icon ? i.icon + ' ' : ''}${i.name}</span><b>${f1(i.w)}×${f1(i.h)}</b><i>${f1(area(i))} м²</i></button>`).join('') + '</div>';
    if (bad.size) h += `<div class="ps-warn">Пересечения или выход за контур завода: ${[...bad].map(id => byId(id).name).join(', ')}</div>`;
    if (tight && tight.size) h += `<div class="ps-warn ps-tight">Содержимое не помещается, увеличьте зону: ${[...tight].map(id => byId(id).name).join(', ')}</div>`;
    stats.innerHTML = h;
  }

  /* ───── панель управления ───── */
  function drawBar() {
    const t = state.savedAt ? `СОХРАНЕНО ${String(state.savedAt.getHours()).padStart(2, '0')}:${String(state.savedAt.getMinutes()).padStart(2, '0')}` : '';
    const sel = byId(state.sel);
    bar.innerHTML = `<button class="pe-btn ${state.edit ? 'on' : ''}" data-act="edit">${state.edit ? 'Режим правки' : 'Править раскладку'}</button>`
      + (state.edit ? `<span class="pe-sep"></span><label class="pe-f">Сетка<select data-act="snap">${[0.25, 0.5, 1].map(v => `<option value="${v}" ${v === layout.snap_m ? 'selected' : ''}>${v} м</option>`).join('')}</select></label>`
        + `<label class="pe-f">Завод<input type="number" step="0.5" min="10" data-act="pw" value="${layout.plant.w_m}"> × <input type="number" step="0.5" min="8" data-act="ph" value="${layout.plant.h_m}"> м</label><button class="pe-btn" data-act="fit" title="Ужать контур завода до габарита зон">Ужать завод</button><button class="pe-btn" data-act="packall" title="Уплотнить секции в блоках, сдвинуть зоны вплотную и ужать контур">Уплотнить завод</button>`
        + (sel ? `<label class="pe-f">${sel.name}<input type="number" step="${layout.snap_m}" min="1" data-act="sw" value="${sel.w}"> × <input type="number" step="${layout.snap_m}" min="1" data-act="sh" value="${sel.h}"> м</label>` : '')
        + `<span class="pe-sep"></span><button class="pe-btn" data-act="undo" ${state.hi <= 0 ? 'disabled' : ''}>↶</button><button class="pe-btn" data-act="redo" ${state.hi >= state.hist.length - 1 ? 'disabled' : ''}>↷</button>`
        + `<button class="pe-btn" data-act="reset">Сбросить</button><button class="pe-btn" data-act="export">Экспорт JSON</button><button class="pe-btn" data-act="import">Импорт</button><input type="file" accept=".json" hidden data-act="file">` : `<span class="pe-hint">Масштаб · <b>1 м = 30 px</b> · переключите режим, чтобы двигать и менять размер зон</span>`)
      + (state.hint ? `<span class="pe-hint pe-warn">${state.hint}</span>` : '')
      + `<span class="pe-saved">${t}</span>`;
    wrap.classList.toggle('edit', state.edit);
  }
  /* ───── история и сохранение ───── */
  function commit() {
    pushLinked();
    state.hist = state.hist.slice(0, state.hi + 1); state.hist.push(JSON.stringify(layout)); state.hi = state.hist.length - 1;
    try { localStorage.setItem(KEY, JSON.stringify(layout)); } catch (e) {}
    state.savedAt = new Date(); refresh(); window.dispatchEvent(new Event('glp:layout'));
  }
  function restore(i) { layout = JSON.parse(state.hist[i]); state.hi = i; build(); try { localStorage.setItem(KEY, JSON.stringify(layout)); } catch (e) {} state.savedAt = new Date(); drawBar(); }
  function select(id) { const prev = state.sel; state.sel = id; if (prev && nodes[prev]) paint(byId(prev)); if (id) { paint(byId(id)); L.items.appendChild(nodes[id].g); } refresh(); }

  /* ───── жесты ───── */
  function pt(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const m = p.matrixTransform(svg.getScreenCTM().inverse()); return { x: (m.x - X0) / S, y: (m.y - Y0) / S }; }
  let drag = null;
  svg.addEventListener('pointerdown', e => {
    state.hint = null;
    if (!state.edit) return;
    if (e.target.classList && e.target.classList.contains('pl-corner')) { e.preventDefault(); drag = { plant: true, moved: false }; document.body.style.userSelect = 'none'; return; }
    const g = e.target.closest('.pz'); if (!g) { select(null); return; }
    const id = g.dataset.id, i = byId(id), dir = e.target.dataset && e.target.dataset.dir;
    e.preventDefault(); select(id);
    drag = { id, dir: dir || null, p0: pt(e), b: { x: i.x, y: i.y, w: i.w, h: i.h }, moved: false };
    document.body.style.userSelect = 'none'; g.classList.add('drag');
  });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    if (drag.plant) { const q = pt(e); const bd = bounds(); layout.plant.w_m = Math.max(10, bd.w, r2(snap(q.x))); layout.plant.h_m = Math.max(8, bd.h, r2(snap(q.y))); drag.moved = true; drawPlant(); refresh(); return; }
    const i = byId(drag.id), p = pt(e), dx = p.x - drag.p0.x, dy = p.y - drag.p0.y, b = drag.b, d = drag.dir;
    if (Math.abs(dx) + Math.abs(dy) > 0.02) drag.moved = true;
    if (!d) { i.x = r2(snap(b.x + dx)); i.y = r2(snap(b.y + dy)); }
    else {
      let x = b.x, y = b.y, w = b.w, h = b.h;
      if (d.includes('e')) w = Math.max(MIN, snap(b.x + b.w + dx) - b.x);
      if (d.includes('s')) h = Math.max(MIN, snap(b.y + b.h + dy) - b.y);
      if (d.includes('w')) { const l = Math.min(snap(b.x + dx), b.x + b.w - MIN); x = l; w = b.x + b.w - l; }
      if (d.includes('n')) { const t = Math.min(snap(b.y + dy), b.y + b.h - MIN); y = t; h = b.y + b.h - t; }
      Object.assign(i, { x: r2(x), y: r2(y), w: r2(w), h: r2(h) });
    }
    paint(i); refresh();
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return; if (drag.plant) { drag = null; document.body.style.userSelect = ''; commit(); return; } const g = nodes[drag.id].g; g.classList.remove('drag'); document.body.style.userSelect = '';
    const moved = drag.moved; drag = null; if (moved) commit(); else drawBar();
  });
  window.addEventListener('keydown', e => {
    if (!state.edit || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const meta = e.metaKey || e.ctrlKey;
    if (meta && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) { if (state.hi < state.hist.length - 1) restore(state.hi + 1); } else if (state.hi > 0) restore(state.hi - 1); return; }
    if (e.key === 'Escape') { select(null); return; }
    const i = byId(state.sel), st = layout.snap_m; if (!i) return;
    const mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key]; if (!mv) return;
    e.preventDefault(); i.x = r2(i.x + mv[0]); i.y = r2(i.y + mv[1]); paint(i); commit();
  });
  stats.addEventListener('click', e => { const r = e.target.closest('.ps-row'); if (r) select(r.dataset.id); });
  bar.addEventListener('click', e => {
    const a = e.target.closest('[data-act]'); if (!a) return; const act = a.dataset.act;
    if (act === 'edit') { state.edit = !state.edit; if (!state.edit) state.sel = null; Object.keys(nodes).forEach(id => paint(byId(id))); drawPlant(); refresh(); }
    else if (act === 'undo' && state.hi > 0) restore(state.hi - 1);
    else if (act === 'redo' && state.hi < state.hist.length - 1) restore(state.hi + 1);
    else if (act === 'reset') { if (confirm('Вернуть базовую раскладку? Текущие правки будут потеряны.')) { layout = clone(base); try { localStorage.removeItem(KEY); } catch (er) {} build(); commit(); } }
    else if (act === 'export') { const url = URL.createObjectURL(new Blob([JSON.stringify(layout, null, 1)], { type: 'application/json' })); const l = document.createElement('a'); l.href = url; l.download = 'layout.json'; l.click(); setTimeout(() => URL.revokeObjectURL(url), 500); }
    else if (act === 'packall') { packPlant(); }
    else if (act === 'fit') { const bd = bounds(); layout.plant.w_m = r2(bd.w); layout.plant.h_m = r2(bd.h); drawPlant(); commit(); }
    else if (act === 'import') bar.querySelector('[data-act=file]').click();
  });
  function packPlant() {
    layout.items.forEach(i => { if (linked(i) && GLP.api && GLP.api[i.block] && GLP.api[i.block].pack) GLP.api[i.block].pack(); });
    syncLinked();
    const G = 0.4, M = 0.3, cor = byId('corridor-main'), its = layout.items.filter(i => i !== cor), ov = (a1, a2, b1, b2) => a1 < b2 - 1e-6 && b1 < a2 - 1e-6;
    const pl = []; its.slice().sort((a, b) => a.x - b.x || a.y - b.y).forEach(z => { let nx = M; pl.forEach(p => { if (ov(z.y, z.y + z.h, p.y, p.y + p.h) && p.x + p.w <= z.x + 0.01) nx = Math.max(nx, p.x + p.w + G); }); z.x = r2(Math.min(z.x, nx)); pl.push(z); });
    const right = Math.max(...its.map(i => i.x + i.w)); if (cor) { cor.x = M; cor.w = r2(right - M); }
    const p2 = []; layout.items.slice().sort((a, b) => a.y - b.y || a.x - b.x).forEach(z => { let ny = M; p2.forEach(p => { if (ov(z.x, z.x + z.w, p.x, p.x + p.w) && p.y + p.h <= z.y + 0.01) ny = Math.max(ny, p.y + p.h + G); }); z.y = r2(Math.min(z.y, ny)); p2.push(z); });
    const bd = bounds(); layout.plant.w_m = r2(bd.w); layout.plant.h_m = r2(bd.h);
    const fin = byId('finished'), was = byId('waste');
    (layout.labels || []).forEach(l => { if (l.kind === 'personnel') l.y = r2(layout.plant.h_m + 0.4); else if (l.anchor === 'end') { l.x = r2(layout.plant.w_m - 0.7); const t = l.kind === 'waste' ? was : fin; if (t) l.y = r2(t.y + (l.kind === 'waste' ? 1.3 : 2.3)); } });
    build(); state.hint = null; commit();
  }
  bar.addEventListener('change', e => {
    const a = e.target.dataset.act, v = parseFloat(e.target.value);
    if (a === 'snap') { layout.snap_m = v; commit(); }
    else if (a === 'pw' && v >= 10) { if (v < bounds().w) state.hint = `Ширина завода не меньше ${f1(bounds().w)} м: правее стоят зоны. Сдвиньте их или нажмите «Уплотнить завод».`; layout.plant.w_m = Math.max(v, bounds().w); drawPlant(); commit(); }
    else if (a === 'ph' && v >= 8) { if (v < bounds().h) state.hint = `Высота завода не меньше ${f1(bounds().h)} м: ниже стоят зоны. Сдвиньте их или нажмите «Уплотнить завод».`; layout.plant.h_m = Math.max(v, bounds().h); drawPlant(); commit(); }
    else if ((a === 'sw' || a === 'sh') && v >= MIN && state.sel) { const i = byId(state.sel); i[a === 'sw' ? 'w' : 'h'] = v; paint(i); commit(); }
    else if (a === 'file' && e.target.files[0]) { const r = new FileReader(); r.onload = () => { try { const j = JSON.parse(r.result); if (!j.items || !j.plant) throw 0; layout = j; build(); commit(); } catch (er) { alert('Файл не похож на layout.json'); } }; r.readAsText(e.target.files[0]); }
  });
  svg.__ready = true; syncLinked(); build(); state.hist = [JSON.stringify(layout)]; state.hi = 0; drawBar();
})();

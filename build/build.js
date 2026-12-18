#!/usr/bin/env node
// Сборка factory-scheme.html из модулей. Без зависимостей (Node ≥ 18).
// Использование:  node build/build.js [--watch] [--no-sprite]
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'factory-scheme.html');
const rd = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const ls = (dir, ext) => { const d = path.join(ROOT, dir); return fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith(ext)).sort().map(f => path.join(d, f)) : []; };
const json = n => JSON.parse(rd('data', n + '.json'));

// ── статистика из data/*.json ──────────────────────────────
function stats() {
  const { staff, outsource } = json('staff');
  const sum = a => a.reduce((s, x) => s + (x.salary_rub_month || 0), 0);
  const mln = (v, d = 2) => (Math.round(v / 10 ** (6 - d)) / 10 ** d).toFixed(d).replace('.', ',');
  const fot = sum(staff), out = sum(outsource), contrib = Math.round(fot * 0.3);
  const synth = staff.filter(s => s.block === 6), sc1 = staff.filter(s => s.block !== 6);
  const sc1Full = sum(sc1) * 1.3 + out, full = fot + contrib + out;
  return {
    staff: staff.length, outsource: outsource.length, total: staff.length + outsource.length,
    synth: synth.length, sc1_staff: sc1.length, sc1_people: sc1.length + outsource.length,
    fot_mln: mln(fot), contrib_mln: mln(contrib), outsource_mln: mln(out), full_mln: mln(full),
    sc1_mln1: mln(sc1Full, 1), sc2_mln1: mln(full, 1),
  };
}

// ── шаблоны компонентов ───────────────────────────────────
const CLS = { A: 'a', B: 'b', C: 'c', D: 'd', CNC: 'cnc' };
const fill = (tpl, v) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (v[k] ?? ''));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const attrs = s => Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));

function expandTags(html, data) {
  const tpl = n => rd('components', n);
  const zones = Object.fromEntries(data.zones.map(z => [z.id, z]));
  const people = Object.fromEntries([...data.staff.staff, ...data.staff.outsource].map(p => [p.id, p]));
  html = html.replace(/<x-zone\s+([^>]*?)\/?>(?:<\/x-zone>)?/g, (_, a) => {
    const t = attrs(a), z = zones[t.id]; if (!z) throw new Error('zone ' + t.id);
    const cls = z.class || 'CNC';
    return fill(tpl('zones/zone-card.svg.tpl'), { x: t.x, y: t.y, w: t.w, h: t.h, pw: +t.w - 76,
      name: esc(z.name), class: cls, cls: CLS[cls] || 'cnc', meta: esc(z.meta || (z.area_m2 ? z.area_m2 + ' м²' : '')), pressure: esc(t.pressure || '') });
  });
  html = html.replace(/<x-person\s+([^>]*?)\/?>(?:<\/x-person>)?/g, (_, a) => {
    const t = attrs(a), p = people[t.id]; if (!p) throw new Error('person ' + t.id);
    return fill(tpl('people/person-chip.svg.tpl'), { x: t.x, y: t.y, w: t.w || 130, cls: t.cls || 'c',
      name: esc(p.name.length > 20 ? p.name.slice(0, 19) + '…' : p.name), initial: esc(p.initial || p.name[0]),
      salary: Math.round(p.salary_rub_month / 1000) + 'к ₽' });
  });
  html = html.replace(/<x-chip\s+([^>]*?)\/?>(?:<\/x-chip>)?/g, (_, a) => { const t = attrs(a); return fill(tpl('people/person-chip.svg.tpl'), { cls: 'c', ...t, name: esc(t.name), salary: esc(t.salary || '') }); });
  html = html.replace(/<x-flow\s+([^>]*?)\/?>(?:<\/x-flow>)?/g, (_, a) => fill(tpl('flows/flow-arrow.svg.tpl'), { color: 'material', ...attrs(a) }));
  html = html.replace(/<x-gate\s+([^>]*?)\/?>(?:<\/x-gate>)?/g, (_, a) => fill(tpl('flows/gate.svg.tpl'), { dp: '+10 Па', ...attrs(a) }));
  html = html.replace(/<x-equip\s+([^>]*?)\/?>(?:<\/x-equip>)?/g, (_, a) => { const t = attrs(a); return `<use href="#eq-${t.name}" x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}"/>`; });
  return html;
}

// {{stats.xxx}} / {{counts.xxx}} подстановки
function subst(html, ctx) {
  return html.replace(/\{\{(stats|counts)\.(\w+)\}\}/g, (m, g, k) => (ctx[g] && ctx[g][k] !== undefined ? ctx[g][k] : (console.warn('нет значения', m), m)));
}

function sprite() {
  const syms = ls('components/equipment', '.svg').map(f => fs.readFileSync(f, 'utf8')).join('\n');
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>\n${rd('components', 'defs.svg')}\n${syms}\n</defs></svg>`;
}

function build({ withSprite = true } = {}) {
  const data = { zones: json('zones'), equipment: json('equipment'), staff: json('staff'), gmp: json('gmp-checklist') };
  const ctx = { stats: stats(), counts: { zones: data.zones.length, equipment: data.equipment.length, gmp: data.gmp.reduce((s, g) => s + g.items.length, 0) } };
  const css = ['globals', 'tokens', 'components', 'plan-editor'].map(n => rd('design-system', n + '.css')).join('\n');
  const slides = ls('slides', '.html').filter(f => /slide-\d+\.html$/.test(f)).map(f => fs.readFileSync(f, 'utf8'));
  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>My Strategy · Завод GLP-1 пептидов · Схема v5</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Poppins:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
${css}</style>
</head>
<body>
${withSprite ? sprite() : ''}
${rd('components', 'chrome-topbar.html')}
${rd('components', 'chrome-hero.html')}
${slides.map((s, i) => `<!-- ======================= SLIDE ${i + 1} ======================= -->\n${s}`).join('\n')}
${rd('components', 'chrome-footer.html')}
<script>
${rd('components', 'chrome-script.js')}</script>
<script type="application/json" id="blocks-data">${JSON.stringify(json('blocks'))}</script>
<script>
${rd('components', 'plan-editor.js')}</script>
<script>
${rd('components', 'block-view.js')}</script>
<script>
${rd('components', 'eq-view.js')}</script>
<script>
${rd('components', 'eng-plan.js')}</script>
</body>
</html>
`;
  const out = subst(expandTags(html, data), ctx).replace('{{layout.json}}', () => JSON.stringify(json('layout')));
  fs.writeFileSync(OUT, out);
  // страница-предпросмотр компонентов (slides/components-preview.html, если есть)
  const prev = path.join(ROOT, 'slides', 'components-preview.html');
  let extra = '';
  if (fs.existsSync(prev)) {
    const body = subst(expandTags(rd('slides', 'components-preview.html'), data), ctx);
    const page = out.replace(/<!-- =+ SLIDE 1 =+ -->[\s\S]*?(?=<div class="footer">)/, `<div class="slide active" id="slide-1">${body}</div>\n`);
    fs.writeFileSync(path.join(__dirname, 'components-preview.html'), page);
    extra = ' + components-preview.html';
  }
  fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'docs', 'index.html'), out); // публикация через GitHub Pages
  console.log(`✓ ${path.relative(process.cwd(), OUT)}${extra} · ${(out.length / 1024).toFixed(0)} KB · слайдов ${slides.length} · зон ${data.zones.length} · оборуд. ${data.equipment.length} · штат ${ctx.stats.total}`);
}

build({ withSprite: !process.argv.includes('--no-sprite') });
if (process.argv.includes('--watch')) {
  let t; const go = () => { clearTimeout(t); t = setTimeout(() => { try { build(); } catch (e) { console.error(e.message); } }, 80); };
  for (const d of ['design-system', 'components', 'slides', 'data']) fs.watch(path.join(ROOT, d), { recursive: true }, go);
  console.log('👀 watch… (Ctrl+C для выхода)');
}

/* Вкладка «Оборудование»: каждая секция нарисована в масштабе с оборудованием внутри,
   рядом — размеры секции, минимум и запас; сверху по блоку — размер модуля («комнаты») и запас. */
(function () {
  const root = document.getElementById('eq-view'); if (!root) return;
  const f = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const ORDER = ['synth', 'fill', 'lab', 'office', 'tech'], K = 26; // px на метр
  function pack(z, w) { // раскладка оборудования рядами внутри секции
    const es = (z.equipment || []).slice().sort((a, b) => b.size[1] - a.size[1]); let x = 0.5, y = 1.3, rowH = 0; const out = [];
    es.forEach(e => { if (x + e.size[0] + 0.5 > w && x > 0.5) { x = 0.5; y += rowH + 0.5; rowH = 0; } out.push({ e, x, y }); x += e.size[0] + 0.5; rowH = Math.max(rowH, e.size[1]); });
    return { out, need: y + rowH + 0.5 };
  }
  function secSVG(z, w, h) {
    const p = pack(z, w), cl = z.class ? z.class.toLowerCase() : null;
    let s = `<svg viewBox="0 0 ${w * K} ${h * K}" width="${w * K}" height="${h * K}"><rect width="${w * K}" height="${h * K}" rx="6" fill="${cl ? `var(--cls-${cl}-bg)` : '#fff'}" stroke="${cl ? `var(--cls-${cl}-stroke)` : 'var(--ds-ink-4)'}"/>`
      + `<text x="8" y="16" class="eq-t">${esc(z.name)}</text>`;
    p.out.forEach(({ e, x, y }) => { s += `<rect x="${x * K}" y="${y * K}" width="${e.size[0] * K}" height="${e.size[1] * K}" rx="3" fill="#fff" stroke="var(--ds-accent)" stroke-width="1.2"/><text x="${(x + e.size[0] / 2) * K}" y="${(y + e.size[1] / 2) * K + 3}" text-anchor="middle" class="eq-e">${f(e.size[0])}×${f(e.size[1])}</text>`; });
    return s + '</svg>';
  }
  function draw() {
    const G = window.GLP; if (!G || !G.blocks) return; let tot = 0, totA = 0, h = '';
    ORDER.forEach(b => { const B = G.blocks[b]; if (!B) return; const S = B.scale, mw = (B.w - 60) / S, mh = (B.h - 60) / S, ma = mw * mh;
      const secA = B.zones.reduce((s, z) => s + z.w * z.h / (S * S), 0), eqA = B.zones.reduce((s, z) => s + (z.equipment || []).reduce((q, e) => q + e.size[0] * e.size[1], 0), 0);
      const minA = B.zones.reduce((s, z) => s + G.zoneMin(z).a, 0);
      let cards = '';
      B.zones.forEach(z => { const w = z.w / S, hh = z.h / S, a = w * hh, m = G.zoneMin(z), ok = G.zoneOK(z, w, hh), es = z.equipment || [], fa = es.reduce((s, e) => s + e.size[0] * e.size[1], 0); tot += es.length; totA += fa;
        const rows = es.map(e => `<tr><td>${esc(e.name)}<span class="eq-sub">${esc(e.sub || '')}</span></td><td>${f(e.size[0])} × ${f(e.size[1])} м</td><td>${f(e.size[0] * e.size[1])} м²</td></tr>`).join('') || '<tr><td colspan="3" class="eq-sub">нет оборудования</td></tr>';
        cards += `<div class="eq-card"><div class="eq-draw">${secSVG(z, w, hh)}</div><div class="eq-info"><div class="eq-h"><b>${esc(z.name)}</b>${z.class ? ` <span class="eq-c">${z.class}</span>` : ''}</div>`
          + `<div class="eq-kv"><span>Секция сейчас</span><b>${f(w)} × ${f(hh)} м · ${f(a)} м²</b><span>Минимум секции</span><b>${f(m.w)} × ${f(m.h)} м · ${f(m.a)} м²</b><span>Оборудование</span><b>${f(fa)} м² · ${Math.round(fa / a * 100)}% секции</b><span>Запас до минимума</span><b class="${ok ? 'eq-ok' : 'eq-bad'}">${ok ? f(Math.max(0, a - m.a)) + ' м² · ' + Math.max(0, Math.round((1 - m.a / a) * 100)) + '%' : 'ниже минимума'}</b></div>`
          + `<table>${rows}</table></div></div>`; });
      h += `<div class="eq-block"><div class="eq-bh"><h4>${esc(B.title)}</h4><div class="eq-mod">Модуль (комната) <b>${f(mw)} × ${f(mh)} м · ${f(ma)} м²</b> · секции Σ <b>${f(secA)} м²</b> · минимум секций Σ <b>${f(minA)} м²</b> · свободно в модуле <b>${f(ma - secA)} м² (${Math.round((1 - secA / ma) * 100)}%)</b></div></div><div class="eq-cards">${cards}</div></div>`; });
    root.innerHTML = `<div class="eq-sum">Единиц оборудования: <b>${tot}</b> · площадь под оборудованием: <b>${f(totA)} м²</b>. Минимум секции: габарит оборудования + проход 0,5 м с каждой стороны, площадь ≥ 2× оборудования + заголовок, +1 м если в секции работают люди. Габариты оборудования — <b>ориентировочные</b>, замените по паспортам: расчёт запасов обновится.</div>` + h;
  }
  const safe = () => { try { draw(); } catch (err) { root.innerHTML = '<div class="eq-sum">Не удалось построить список оборудования: ' + esc(err.message) + '. Нажмите «Сбросить» на вкладках блоков или очистите сохранённые правки браузера для этой страницы.</div>'; } };
  safe(); window.addEventListener('glp:blocks', safe);
})();

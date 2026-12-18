<!-- zone-card · карточка зоны в новом стиле (образец «Зона C»)
     поля: x y w h name class(A|B|C|D|CNC) meta pressure -->
<g class="zone-card zone-card--{{class}}" transform="translate({{x}}, {{y}})">
  <rect width="{{w}}" height="{{h}}" rx="12" ry="12" fill="var(--cls-{{cls}}-bg)" stroke="var(--cls-{{cls}}-stroke)" stroke-opacity="0.45" stroke-width="1"/>
  <rect width="{{w}}" height="{{h}}" rx="12" ry="12" fill="none" stroke="var(--cls-{{cls}}-stroke)" stroke-width="0.5" opacity="0.4"/>
  <g transform="translate(16, 14)">
    <rect width="22" height="22" rx="6" ry="6" fill="var(--cls-{{cls}}-stroke)"/>
    <text x="11" y="15" text-anchor="middle" fill="#fff" style="font-family:var(--ds-font-ui);font-size:12px;font-weight:700;">{{class}}</text>
  </g>
  <text x="50" y="20" style="font-family:var(--ds-font-ui);font-size:13px;font-weight:600;fill:var(--cls-{{cls}}-text);letter-spacing:.02em;">{{name}}</text>
  <text x="50" y="34" style="font-family:var(--ds-font-label);font-size:10px;font-weight:500;fill:var(--ds-ink-3);letter-spacing:.04em;">{{meta}}</text>
  <g transform="translate({{pw}}, 8)">
    <rect width="64" height="20" rx="10" ry="10" fill="#fff" stroke="var(--cls-{{cls}}-stroke)" stroke-opacity=".45"/>
    <circle cx="10" cy="10" r="3" fill="var(--cls-{{cls}}-stroke)"/>
    <text x="20" y="14" style="font-family:var(--ds-font-label);font-size:10px;font-weight:600;fill:var(--cls-{{cls}}-text);">{{pressure}}</text>
  </g>
</g>

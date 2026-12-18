<!-- person-chip · чип-пилюля: инициал + имя + ЗП. поля: x y w name initial salary cls -->
<g class="person-chip" transform="translate({{x}}, {{y}})">
  <rect width="{{w}}" height="28" rx="14" ry="14" fill="#fff" stroke="var(--ds-border-strong)" stroke-width="1" filter="url(#ms-soft-shadow)"/>
  <circle cx="14" cy="14" r="10" fill="var(--cls-{{cls}}-stroke)"/>
  <text x="14" y="18" text-anchor="middle" fill="#fff" style="font-family:var(--ds-font-ui);font-size:11px;font-weight:700;">{{initial}}</text>
  <text x="30" y="13" style="font-family:var(--ds-font-content);font-size:11px;font-weight:600;fill:var(--ds-ink-1);">{{name}}</text>
  <text x="30" y="24" style="font-family:var(--ds-font-label);font-size:9px;font-weight:500;fill:var(--ds-ink-3);">{{salary}}</text>
</g>

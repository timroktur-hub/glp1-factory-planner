<!-- flow-arrow · Bézier 1.5px + pill-метка. поля: d lx ly label color -->
<path d="{{d}}" fill="none" stroke="var(--flow-{{color}})" stroke-width="1.5" marker-end="url(#ms-arrow)"/>
<g transform="translate({{lx}}, {{ly}})">
  <rect x="-32" y="-10" width="64" height="18" rx="9" ry="9" fill="#fff" stroke="var(--ds-border-strong)" stroke-width=".6"/>
  <text x="0" y="4" text-anchor="middle" style="font-family:var(--ds-font-label);font-size:10px;font-weight:600;fill:var(--flow-{{color}});">{{label}}</text>
</g>

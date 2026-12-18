// Ícones desenhados em SVG, para não depender de imagens.
const svg = (corpo, viewBox = '0 0 24 24') =>
  `<svg viewBox="${viewBox}" aria-hidden="true" focusable="false">${corpo}</svg>`

export const icones = {
  radio: svg(
    `<rect x="2" y="7" width="20" height="14" rx="3" fill="currentColor"/>
     <line x1="6" y1="6.5" x2="18" y2="2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
     <circle cx="18" cy="2.5" r="1.2" fill="currentColor"/>
     <g stroke="var(--icone-fundo, #2b0606)" stroke-width="1.4"><line x1="5" y1="11" x2="11" y2="11"/><line x1="5" y1="13.5" x2="11" y2="13.5"/><line x1="5" y1="16" x2="11" y2="16"/><line x1="5" y1="18.5" x2="11" y2="18.5"/></g>
     <circle cx="16.5" cy="14.5" r="3" fill="none" stroke="var(--icone-fundo, #2b0606)" stroke-width="1.4"/>`,
  ),
  sino: svg(
    `<path d="M12 2.5a1.5 1.5 0 0 1 1.5 1.5v.6A6.5 6.5 0 0 1 18.5 11v4.2l2 2.8H3.5l2-2.8V11a6.5 6.5 0 0 1 5-6.4V4A1.5 1.5 0 0 1 12 2.5Z" fill="currentColor"/>
     <path d="M9.5 19.5a2.5 2.5 0 0 0 5 0Z" fill="currentColor"/>`,
  ),
  voltar: svg(`<path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),
  avancar: svg(`<path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),
  lupa: svg(
    `<circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.6"/>
     <line x1="15" y1="15" x2="20" y2="20" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>`,
  ),
  editar: svg(
    `<path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
     <path d="m17.5 2.5 4 4L12 16H8v-4Z" fill="currentColor"/>`,
  ),
  lapis: svg(
    `<path d="m15.5 4.5 4 4M4 20l1-5L16.5 3.5a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3L9 19Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>`,
  ),
  mais: svg(`<path d="M12 3v18M3 12h18" stroke="currentColor" stroke-width="4.5" stroke-linecap="square"/>`),
  envelope: svg(
    `<path d="M12 2 2.5 8.5V20a1.5 1.5 0 0 0 1.5 1.5h16a1.5 1.5 0 0 0 1.5-1.5V8.5Z" fill="currentColor"/>
     <path d="m2.8 9.2 9.2 6.3 9.2-6.3" fill="none" stroke="var(--icone-fundo, #2b0606)" stroke-width="1.6"/>`,
  ),
  olho: svg(
    `<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" fill="currentColor"/>
     <circle cx="12" cy="12" r="3.2" fill="var(--icone-fundo, #c6a88a)"/>`,
  ),
  olhoFechado: svg(
    `<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" fill="currentColor"/>
     <circle cx="12" cy="12" r="3.2" fill="var(--icone-fundo, #c6a88a)"/>
     <line x1="4" y1="21" x2="20" y2="3" stroke="var(--icone-fundo, #c6a88a)" stroke-width="4"/>
     <line x1="4" y1="21" x2="20" y2="3" stroke="currentColor" stroke-width="2"/>`,
  ),
}

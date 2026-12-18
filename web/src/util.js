// Escapa texto antes de colocar dentro do HTML.
// Sem isso, um nome de anunciante como "<b>Zé</b>" viraria código na página.
export function esc(valor) {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

// Mensagem rápida no canto da tela.
export function avisar(texto, tipo = 'ok') {
  const el = document.createElement('div')
  el.className = `toast toast-${tipo}`
  el.textContent = texto
  document.body.append(el)
  setTimeout(() => el.remove(), 4000)
}

export function mostrarErro(el, texto) {
  el.textContent = texto
  el.hidden = !texto
}

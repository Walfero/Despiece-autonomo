// Mandar un texto (lista de la compra, despiece…) a otra persona: menú de compartir del móvil; sin él, WhatsApp Web.
export async function enviarTexto(titulo, texto) {
  if (navigator.share) { try { await navigator.share({ title: titulo, text: texto }); } catch { /* cancelado */ } return; }
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
}

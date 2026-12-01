const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodificar(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (tudo, nome) => {
    if (nome[0] === '#') {
      const hex = nome[1].toLowerCase() === 'x';
      const n = parseInt(nome.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : tudo;
    }
    const chave = nome.toLowerCase();
    return Object.hasOwn(ENTIDADES, chave) ? ENTIDADES[chave] : tudo;
  });
}

export function semHtml(html) {
  const semTags = String(html || '')
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ');
  return decodificar(semTags).replace(/\s+/g, ' ').trim();
}

export function cortar(texto, max = 200) {
  if (texto.length <= max) return texto;
  const corte = texto.slice(0, max);
  const espaco = corte.lastIndexOf(' ');
  return (espaco > max * 0.6 ? corte.slice(0, espaco) : corte).trimEnd() + '…';
}

export function urlSegura(u) {
  const s = String(u || '').trim();
  return /^https?:\/\//i.test(s) ? s : '';
}

// Primeira <img> com endereço http(s). Pula .svg, que em feeds costuma ser logotipo.
export function primeiraImagem(html) {
  const re = /<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(String(html || '')))) {
    const url = urlSegura(decodificar(m[1]));
    if (url && !/\.svg(\?|#|$)/i.test(url)) return url;
  }
  return '';
}

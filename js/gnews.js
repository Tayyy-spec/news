import { decodificar, urlSegura } from './texto.js';

function campo(bloco, tag) {
  const m = new RegExp('<' + tag + '\\b[^>]*>([\\s\\S]*?)</' + tag + '>', 'i').exec(bloco);
  if (!m) return '';
  const cru = m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1');
  return decodificar(cru).trim();
}

export function lerGoogleNews(xml) {
  const texto = String(xml || '');
  if (!/<rss\b/i.test(texto)) throw new Error('A resposta não é um feed RSS');
  const blocos = texto.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const itens = [];
  for (const bloco of blocos) {
    const link = urlSegura(campo(bloco, 'link'));
    let titulo = campo(bloco, 'title');
    if (!link || !titulo) continue;
    const fonte = campo(bloco, 'source');
    const sufixo = ' - ' + fonte;
    if (fonte && titulo.endsWith(sufixo)) titulo = titulo.slice(0, -sufixo.length);
    const t = Date.parse(campo(bloco, 'pubDate'));
    itens.push({
      id: campo(bloco, 'guid') || link,
      titulo,
      link,
      data: Number.isFinite(t) ? new Date(t).toISOString() : '',
      fonte,
    });
  }
  return itens;
}

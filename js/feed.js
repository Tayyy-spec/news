// Lê feeds RSS e Atom (usado pela rotina do GitHub que monta as manchetes e as leituras).
import { decodificar, semHtml, cortar, primeiraImagem, urlSegura } from './texto.js';

// Conteúdo de <tag>: trechos em CDATA entram como estão; o resto tem as entidades decodificadas.
function valor(bloco, tag) {
  const m = new RegExp('<' + tag + '\\b[^>]*>([\\s\\S]*?)</' + tag + '>', 'i').exec(bloco);
  if (!m) return '';
  const cru = m[1];
  const cdata = /<!\[CDATA\[([\s\S]*?)\]\]>/g;
  let saida = '';
  let ultimo = 0;
  let c;
  while ((c = cdata.exec(cru))) {
    saida += decodificar(cru.slice(ultimo, c.index)) + c[1];
    ultimo = cdata.lastIndex;
  }
  return (saida + decodificar(cru.slice(ultimo))).trim();
}

function atributo(bloco, tag, nome) {
  const m = new RegExp('<' + tag + '\\b[^>]*?\\b' + nome + '\\s*=\\s*["\']([^"\']+)["\']', 'i').exec(bloco);
  return m ? decodificar(m[1]) : '';
}

function anexoDeImagem(bloco) {
  const m = /<enclosure\b[^>]*>/i.exec(bloco);
  return m && /\btype\s*=\s*["']image\//i.test(m[0]) ? atributo(m[0], 'enclosure', 'url') : '';
}

function imagemDe(bloco, descricao) {
  return (
    urlSegura(atributo(bloco, 'media:content', 'url')) ||
    urlSegura(atributo(bloco, 'media:thumbnail', 'url')) ||
    urlSegura(anexoDeImagem(bloco)) ||
    urlSegura(valor(bloco, 'imagem-destaque')) ||
    primeiraImagem(descricao) ||
    primeiraImagem(valor(bloco, 'content:encoded'))
  );
}

// RSS traz <link>endereço</link>; Atom traz <link rel="alternate" href="endereço"/>.
// A Folha embrulha o link: https://redir.folha.com.br/.../*https://www1.folha.uol.com.br/...
function linkDe(bloco) {
  let link = valor(bloco, 'link');
  if (!link) {
    const tags = bloco.match(/<link\b[^>]*>/gi) || [];
    const tag = tags.find((t) => /\brel\s*=\s*["']alternate["']/i.test(t)) || tags.find((t) => !/\brel\s*=/i.test(t)) || tags[0];
    if (tag) link = atributo(tag, 'link', 'href');
  }
  const estrela = link.indexOf('*http');
  return urlSegura(estrela >= 0 ? link.slice(estrela + 1) : link);
}

// Blogs em WordPress terminam o resumo com "[…]" e "O post X apareceu primeiro em Y."
function limparResumo(texto) {
  if (/^none$/i.test(texto)) return ''; // a piauí manda "None" quando não há resumo
  return texto
    .replace(/\s*(?:O post|The post)\s.+?\s(?:apareceu primeiro em|appeared first on)\s.+$/i, '')
    .replace(/\s*\[(?:…|\.\.\.)\]\s*$/, '…')
    .trim();
}

// Devolve [{ titulo, link, data, fonte, trecho, imagem }]. `fonte` é o nome do veículo.
export function lerFeed(xml, fonte = '') {
  const texto = String(xml || '');
  if (!/<(rss|rdf:RDF|feed)\b/i.test(texto)) throw new Error('A resposta não é um feed RSS');
  const blocos = texto.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
  const itens = [];
  for (const bloco of blocos) {
    const link = linkDe(bloco);
    const titulo = semHtml(valor(bloco, 'title'));
    if (!link || !titulo) continue;
    const descricao = valor(bloco, 'description') || valor(bloco, 'summary') || valor(bloco, 'content');
    // O G1 manda a "linha fina" em <atom:subtitle>; nos outros o resumo vem na descrição.
    const resumo = limparResumo(semHtml(valor(bloco, 'atom:subtitle')) || semHtml(descricao));
    const t = Date.parse(valor(bloco, 'pubDate') || valor(bloco, 'dc:date') || valor(bloco, 'published') || valor(bloco, 'updated'));
    itens.push({
      titulo,
      link,
      data: Number.isFinite(t) ? new Date(t).toISOString() : '',
      fonte,
      trecho: cortar(resumo, 220),
      imagem: imagemDe(bloco, descricao),
    });
  }
  return itens;
}

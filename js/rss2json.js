import { semHtml, cortar, primeiraImagem, urlSegura } from './texto.js';
import { URL_RSS2JSON, TEMPO_LIMITE_MS } from './config.js';

// O rss2json devolve "2026-12-01 07:10:51", em UTC e sem fuso.
function dataIso(s) {
  const t = Date.parse(String(s || '').trim().replace(' ', 'T') + 'Z');
  return Number.isFinite(t) ? new Date(t).toISOString() : '';
}

function trechoDe(item) {
  const descricao = semHtml(item.description);
  if (descricao.length >= 20) return cortar(descricao);
  const texto = semHtml(item.content) || descricao;
  // Em post do Reddit sem texto sobra só o link "Comments": não serve de trecho.
  return /^comments$/i.test(texto) ? '' : cortar(texto);
}

function imagemDe(item) {
  const anexo = item.enclosure && /^image\//.test(item.enclosure.type || '') ? item.enclosure.link : '';
  return urlSegura(item.thumbnail) || urlSegura(anexo) || primeiraImagem(item.content || item.description);
}

export function normalizar(json, feedUrl) {
  if (!json || json.status !== 'ok' || !json.feed || !Array.isArray(json.items)) {
    throw new Error('Feed não encontrado');
  }
  const titulo = semHtml(json.feed.title) || feedUrl;
  const itens = [];
  for (const item of json.items) {
    const link = urlSegura(item && item.link);
    const tituloItem = semHtml(item && item.title);
    if (!link || !tituloItem) continue;
    itens.push({
      id: String(item.guid || link),
      titulo: tituloItem,
      link,
      data: dataIso(item.pubDate),
      fonte: titulo,
      trecho: trechoDe(item),
      imagem: imagemDe(item),
    });
  }
  return { titulo, siteUrl: urlSegura(json.feed.link), itens };
}

function erroDeRede(mensagem) {
  const e = new Error(mensagem);
  e.rede = true;
  return e;
}

export async function buscarFeed(feedUrl, fetchFn = fetch) {
  let resposta;
  try {
    resposta = await fetchFn(URL_RSS2JSON + encodeURIComponent(feedUrl), {
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
  } catch {
    throw erroDeRede('Sem conexão com o serviço de feeds');
  }
  if (resposta.status === 429) throw erroDeRede('O serviço de feeds está ocupado; tente de novo em alguns minutos');
  let json;
  try {
    json = await resposta.json();
  } catch {
    throw erroDeRede('O serviço de feeds respondeu algo inesperado');
  }
  return normalizar(json, feedUrl);
}

// Roda no GitHub Actions (e localmente com `npm run noticias`).
// Grava dados/noticias.json (manchetes dos jornais, por seção)
// e dados/leituras.json (textos das fontes de leitura padrão, por feed).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { SECOES } from '../js/secoes.js';
import { FONTES_PADRAO } from '../js/fontes-padrao.js';
import { lerFeed } from '../js/feed.js';
import { buscarFeed } from '../js/rss2json.js';

const PASTA = new URL('../dados/', import.meta.url);
const MAX = 40; // manchetes por seção
const POR_FEED = 15; // para um veículo que publica muito não tomar a seção inteira
const POR_FONTE = 15; // textos guardados de cada fonte de leitura
const EM_PARALELO = 6;

// Mais novo primeiro; datas são ISO, então comparar como texto funciona. Sem data vai para o fim.
const porData = (itens) => [...itens].sort((a, b) => (b.data || '').localeCompare(a.data || ''));

// Alguns feeds (Folha) vêm em ISO-8859-1: decodifica conforme o cabeçalho do XML.
export function decodificarBytes(bytes) {
  const inicio = new TextDecoder('latin1').decode(bytes.subarray(0, 200));
  const nome = (/encoding=["']([^"']+)["']/i.exec(inicio) || [])[1] || 'utf-8';
  let decodificador;
  try {
    decodificador = new TextDecoder(nome);
  } catch {
    decodificador = new TextDecoder('utf-8');
  }
  return decodificador.decode(bytes);
}

export async function montar(secoes, buscarFn, antes) {
  const saida = {};
  const falhas = [];
  let sucessos = 0;
  for (const s of secoes) {
    const partes = await Promise.all(
      s.feeds.map(async (f) => {
        try {
          const itens = lerFeed(await buscarFn(f.url), f.fonte);
          if (!itens.length) throw new Error('feed vazio');
          sucessos++;
          return porData(itens).slice(0, POR_FEED);
        } catch (e) {
          falhas.push(s.id + ' / ' + f.fonte + ': ' + e.message);
          return [];
        }
      })
    );
    const vistos = new Set();
    const itens = porData(partes.flat())
      .filter((i) => !vistos.has(i.link) && vistos.add(i.link))
      .slice(0, MAX);
    if (itens.length) saida[s.id] = itens;
    else if (antes[s.id]) saida[s.id] = antes[s.id];
  }
  return { saida, falhas, sucessos };
}

// Uma entrada por feed: { [feedUrl]: itens }.
// Alguns sites (Substack, por exemplo) recusam os servidores do GitHub. Para esses, tenta
// `reservaFn(feedUrl)`, que busca por outro caminho e devolve os itens já prontos, uma fonte
// por vez. Fonte que falha nos dois mantém os itens anteriores.
export async function montarLeituras(fontes, buscarFn, antes, reservaFn) {
  const saida = {};
  const falhas = [];
  const pendentes = [];
  let sucessos = 0;
  const fila = [...fontes];
  async function trabalhar() {
    for (let f = fila.shift(); f; f = fila.shift()) {
      try {
        const itens = lerFeed(await buscarFn(f.feedUrl), f.titulo);
        if (!itens.length) throw new Error('feed vazio');
        saida[f.feedUrl] = porData(itens).slice(0, POR_FONTE);
        sucessos++;
      } catch (e) {
        pendentes.push({ f, erro: e.message });
      }
    }
  }
  await Promise.all(Array.from({ length: EM_PARALELO }, trabalhar));
  for (const { f, erro } of pendentes) {
    try {
      if (!reservaFn) throw new Error('sem reserva');
      const itens = (await reservaFn(f.feedUrl)).map((i) => ({ ...i, fonte: f.titulo }));
      if (!itens.length) throw new Error('feed vazio');
      saida[f.feedUrl] = porData(itens).slice(0, POR_FONTE);
      sucessos++;
    } catch (e) {
      falhas.push(f.titulo + ': ' + erro + (reservaFn ? ' / reserva: ' + e.message : ''));
      if (antes[f.feedUrl]) saida[f.feedUrl] = antes[f.feedUrl];
    }
  }
  return { saida, falhas, sucessos };
}

async function buscar(url) {
  const r = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (leitor de feeds pessoal)' },
    signal: AbortSignal.timeout(25000),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return decodificarBytes(new Uint8Array(await r.arrayBuffer()));
}

// Caminho reserva: o mesmo serviço que o app usa para as fontes da usuária.
// Uma pausa entre os pedidos, porque ele bloqueia quem pede muitos feeds seguidos.
async function reserva(feedUrl) {
  await new Promise((ok) => setTimeout(ok, 1500));
  const feed = await buscarFeed(feedUrl);
  return feed.itens.map(({ titulo, link, data, fonte, trecho, imagem }) => ({ titulo, link, data, fonte, trecho, imagem }));
}

async function anterior(arquivo, campo) {
  try {
    return JSON.parse(await readFile(new URL(arquivo, PASTA), 'utf8'))[campo] || {};
  } catch {
    return {};
  }
}

async function gravar(arquivo, campo, resultado, total) {
  for (const f of resultado.falhas) console.error('Falhou ' + f);
  if (!resultado.sucessos) {
    console.error(arquivo + ': nenhum feed pôde ser buscado; arquivo não foi alterado.');
    return false;
  }
  await writeFile(new URL(arquivo, PASTA), JSON.stringify({ geradoEm: new Date().toISOString(), [campo]: resultado.saida }));
  console.log(arquivo + ': ' + resultado.sucessos + ' de ' + total + ' feeds, ' + Object.values(resultado.saida).reduce((n, l) => n + l.length, 0) + ' itens');
  return true;
}

async function principal() {
  await mkdir(PASTA, { recursive: true });
  const totalDeFeeds = SECOES.reduce((n, s) => n + s.feeds.length, 0);
  const noticias = await montar(SECOES, buscar, await anterior('noticias.json', 'secoes'));
  const leituras = await montarLeituras(FONTES_PADRAO, buscar, await anterior('leituras.json', 'feeds'), reserva);
  const ok1 = await gravar('noticias.json', 'secoes', noticias, totalDeFeeds);
  const ok2 = await gravar('leituras.json', 'feeds', leituras, FONTES_PADRAO.length);
  // Só falha a rotina se nada pôde ser buscado: aí não há o que publicar.
  if (!ok1 && !ok2) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await principal();
}

// Roda no GitHub Actions (e localmente com `npm run noticias`).
// Busca os feeds dos jornais de cada seção e grava dados/noticias.json.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { SECOES } from '../js/secoes.js';
import { lerFeed } from '../js/feed.js';

const PASTA = new URL('../dados/', import.meta.url);
const SAIDA = new URL('noticias.json', PASTA);
const MAX = 40; // itens por seção
const POR_FEED = 15; // para um veículo que publica muito não tomar a seção inteira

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

async function buscar(url) {
  const r = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (leitor de feeds pessoal)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return decodificarBytes(new Uint8Array(await r.arrayBuffer()));
}

async function anterior() {
  try {
    return JSON.parse(await readFile(SAIDA, 'utf8')).secoes || {};
  } catch {
    return {};
  }
}

async function principal() {
  const { saida, falhas, sucessos } = await montar(SECOES, buscar, await anterior());
  for (const f of falhas) console.error('Falhou ' + f);
  if (!sucessos) {
    console.error('Nenhum feed pôde ser buscado; nada foi gravado.');
    process.exit(1);
  }
  await mkdir(PASTA, { recursive: true });
  await writeFile(SAIDA, JSON.stringify({ geradoEm: new Date().toISOString(), secoes: saida }));
  console.log('Gravado: ' + Object.keys(saida).map((id) => id + '=' + saida[id].length).join(' '));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await principal();
}

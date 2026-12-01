// Roda no GitHub Actions (e localmente com `npm run noticias`).
// Busca as seções do Google News e grava dados/noticias.json.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { SECOES } from '../js/secoes.js';
import { lerGoogleNews } from '../js/gnews.js';

const PASTA = new URL('../dados/', import.meta.url);
const SAIDA = new URL('noticias.json', PASTA);
const MAX = 40;

export async function montar(secoes, buscarFn, antes) {
  const saida = {};
  const falhas = [];
  for (const s of secoes) {
    try {
      const itens = lerGoogleNews(await buscarFn(s.url)).slice(0, MAX);
      if (!itens.length) throw new Error('feed vazio');
      saida[s.id] = itens;
    } catch (e) {
      falhas.push(s.id + ': ' + e.message);
      if (antes[s.id]) saida[s.id] = antes[s.id];
    }
  }
  return { saida, falhas };
}

async function buscar(url) {
  const r = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (leitor de feeds pessoal)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
}

async function anterior() {
  try {
    return JSON.parse(await readFile(SAIDA, 'utf8')).secoes || {};
  } catch {
    return {};
  }
}

async function principal() {
  const { saida, falhas } = await montar(SECOES, buscar, await anterior());
  for (const f of falhas) console.error('Falhou ' + f);
  if (falhas.length === SECOES.length) {
    console.error('Nenhuma seção pôde ser buscada; nada foi gravado.');
    process.exit(1);
  }
  await mkdir(PASTA, { recursive: true });
  await writeFile(SAIDA, JSON.stringify({ geradoEm: new Date().toISOString(), secoes: saida }));
  console.log('Gravado: ' + Object.keys(saida).map((id) => id + '=' + saida[id].length).join(' '));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await principal();
}

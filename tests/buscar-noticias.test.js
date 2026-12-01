import test from 'node:test';
import assert from 'node:assert/strict';
import { montar, montarLeituras, decodificarBytes } from '../scripts/buscar-noticias.js';

// n itens, do mais novo (hora 23) ao mais antigo, com links próprios de cada `nome`.
const rss = (nome, n, dia = '01') =>
  '<rss><channel>' +
  Array.from({ length: n }, (_, i) => {
    const hora = String(23 - (i % 24)).padStart(2, '0');
    return `<item><title>${nome} ${i}</title><link>https://${nome}.com/${i}</link><pubDate>2026-12-${dia}T${hora}:00:00Z</pubDate></item>`;
  }).join('') +
  '</channel></rss>';

const SECOES = [
  { id: 'a', nome: 'A', feeds: [{ fonte: 'Um', url: 'um' }, { fonte: 'Dois', url: 'dois' }] },
  { id: 'b', nome: 'B', feeds: [{ fonte: 'Tres', url: 'tres' }] },
];

test('junta os feeds da seção, limita por feed e ordena do mais novo', async () => {
  const buscar = async (url) => rss(url, 20, url === 'dois' ? '02' : '01');
  const { saida, falhas, sucessos } = await montar(SECOES, buscar, {});
  assert.deepEqual(falhas, []);
  assert.equal(sucessos, 3);
  assert.equal(saida.a.length, 30); // 15 de cada feed
  assert.equal(saida.a[0].fonte, 'Dois'); // dia 02 vem antes
  assert.equal(saida.a[29].fonte, 'Um');
  assert.equal(saida.b.length, 15);
});

test('seção nunca passa de 40 itens e não repete link', async () => {
  const quatro = [{ id: 'a', nome: 'A', feeds: ['p', 'q', 'r', 'p'].map((u) => ({ fonte: u, url: u })) }];
  const { saida } = await montar(quatro, async (url) => rss(url, 20), {});
  assert.equal(saida.a.length, 40);
  assert.equal(new Set(saida.a.map((i) => i.link)).size, 40);
});

test('um feed falhando não derruba a seção', async () => {
  const buscar = async (url) => {
    if (url === 'dois') throw new Error('HTTP 503');
    return rss(url, 3);
  };
  const { saida, falhas, sucessos } = await montar(SECOES, buscar, {});
  assert.equal(saida.a.length, 3);
  assert.deepEqual(falhas, ['a / Dois: HTTP 503']);
  assert.equal(sucessos, 2);
});

test('seção com todos os feeds falhando mantém os itens anteriores', async () => {
  const antes = { b: [{ titulo: 'Velho', link: 'https://x.com/v', data: '', fonte: 'X', trecho: '', imagem: '' }] };
  const buscar = async (url) => {
    if (url === 'tres') return rss(url, 0);
    return rss(url, 2);
  };
  const { saida, falhas } = await montar(SECOES, buscar, antes);
  assert.deepEqual(saida.b, antes.b);
  assert.deepEqual(falhas, ['b / Tres: feed vazio']);
});

test('tudo falhando: nenhum sucesso e nada na saída', async () => {
  const { saida, sucessos } = await montar(SECOES, async () => { throw new Error('sem rede'); }, {});
  assert.deepEqual(saida, {});
  assert.equal(sucessos, 0);
});

test('montarLeituras: uma entrada por feed, com o nome da fonte e no máximo 15 itens', async () => {
  const fontes = [
    { titulo: 'Blog A', feedUrl: 'a' },
    { titulo: 'Blog B', feedUrl: 'b' },
  ];
  const { saida, falhas, sucessos } = await montarLeituras(fontes, async (url) => rss(url, 20), {});
  assert.deepEqual(falhas, []);
  assert.equal(sucessos, 2);
  assert.deepEqual(Object.keys(saida).sort(), ['a', 'b']);
  assert.equal(saida.a.length, 15);
  assert.equal(saida.a[0].fonte, 'Blog A');
  assert.ok(saida.a[0].data >= saida.a[14].data);
});

test('montarLeituras: fonte que falha mantém os itens anteriores; sem anterior fica de fora', async () => {
  const fontes = [
    { titulo: 'Blog A', feedUrl: 'a' },
    { titulo: 'Blog B', feedUrl: 'b' },
    { titulo: 'Blog C', feedUrl: 'c' },
  ];
  const antes = { b: [{ titulo: 'Velho', link: 'https://b.com/v', data: '', fonte: 'Blog B', trecho: '', imagem: '' }] };
  const buscar = async (url) => {
    if (url !== 'a') throw new Error('HTTP 500');
    return rss(url, 2);
  };
  const { saida, falhas, sucessos } = await montarLeituras(fontes, buscar, antes);
  assert.equal(sucessos, 1);
  assert.equal(saida.a.length, 2);
  assert.deepEqual(saida.b, antes.b);
  assert.equal('c' in saida, false);
  assert.deepEqual(falhas.sort(), ['Blog B: HTTP 500', 'Blog C: HTTP 500']);
});

test('montarLeituras: fonte recusada usa o caminho reserva, com o nome da fonte', async () => {
  const fontes = [
    { titulo: 'Blog A', feedUrl: 'a' },
    { titulo: 'Blog B', feedUrl: 'b' },
    { titulo: 'Blog C', feedUrl: 'c' },
  ];
  const buscar = async (url) => {
    if (url !== 'a') throw new Error('HTTP 403');
    return rss(url, 2);
  };
  const pedidos = [];
  const reserva = async (url) => {
    pedidos.push(url);
    if (url === 'c') throw new Error('ocupado');
    return [{ titulo: 'Da reserva', link: 'https://b.com/1', data: '2026-12-01T00:00:00.000Z', fonte: 'Outro nome', trecho: '', imagem: '' }];
  };
  const { saida, falhas, sucessos } = await montarLeituras(fontes, buscar, {}, reserva);
  assert.deepEqual(pedidos.sort(), ['b', 'c']);
  assert.equal(sucessos, 2);
  assert.equal(saida.b[0].titulo, 'Da reserva');
  assert.equal(saida.b[0].fonte, 'Blog B');
  assert.equal('c' in saida, false);
  assert.deepEqual(falhas, ['Blog C: HTTP 403 / reserva: ocupado']);
});

test('decodificarBytes respeita a codificação declarada no XML', () => {
  const latin1 = Buffer.from('<?xml version="1.0" encoding="ISO-8859-1"?><t>Opini\xe3o</t>', 'latin1');
  assert.match(decodificarBytes(new Uint8Array(latin1)), /Opinião/);
  const utf8 = Buffer.from('<?xml version="1.0" encoding="UTF-8"?><t>Opinião</t>', 'utf8');
  assert.match(decodificarBytes(new Uint8Array(utf8)), /Opinião/);
  const semDeclarar = Buffer.from('<rss><t>Opinião</t></rss>', 'utf8');
  assert.match(decodificarBytes(new Uint8Array(semDeclarar)), /Opinião/);
});

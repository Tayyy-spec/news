import test from 'node:test';
import assert from 'node:assert/strict';
import { montar } from '../scripts/buscar-noticias.js';

const rss = (n) =>
  '<rss><channel>' +
  Array.from({ length: n }, (_, i) => `<item><title>T${i}</title><link>https://x.com/${i}</link></item>`).join('') +
  '</channel></rss>';

const SECOES = [
  { id: 'a', nome: 'A', url: 'u-a' },
  { id: 'b', nome: 'B', url: 'u-b' },
];

test('junta as seções e limita a 40 itens', async () => {
  const { saida, falhas } = await montar(SECOES, async () => rss(60), {});
  assert.deepEqual(falhas, []);
  assert.equal(saida.a.length, 40);
  assert.equal(saida.b.length, 40);
});

test('seção que falha mantém os itens anteriores', async () => {
  const antes = { b: [{ id: 'velho', titulo: 'Velho', link: 'https://x.com/v', data: '', fonte: '' }] };
  const buscar = async (url) => {
    if (url === 'u-b') throw new Error('HTTP 503');
    return rss(2);
  };
  const { saida, falhas } = await montar(SECOES, buscar, antes);
  assert.equal(saida.a.length, 2);
  assert.deepEqual(saida.b, antes.b);
  assert.deepEqual(falhas, ['b: HTTP 503']);
});

test('feed vazio conta como falha e seção sem anterior fica de fora', async () => {
  const { saida, falhas } = await montar(SECOES, async () => rss(0), {});
  assert.deepEqual(saida, {});
  assert.equal(falhas.length, 2);
});

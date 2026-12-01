import test from 'node:test';
import assert from 'node:assert/strict';
import { limparItens } from '../js/itens.js';

test('limparItens mantém só campos esperados e endereços http(s)', () => {
  const entrada = [
    { titulo: 'Bom', link: 'https://a.com/1', data: '2026-12-01T00:00:00.000Z', fonte: 'A', trecho: 'Resumo', imagem: 'https://a.com/i.jpg', extra: '<script>' },
    { titulo: 'Imagem ruim', link: 'https://a.com/2', imagem: 'javascript:alert(1)', data: 5 },
    { titulo: 'Link ruim', link: 'javascript:alert(1)' },
    { titulo: '', link: 'https://a.com/3' },
    { titulo: { x: 1 }, link: 'https://a.com/4' },
    null,
  ];
  assert.deepEqual(limparItens(entrada), [
    { titulo: 'Bom', link: 'https://a.com/1', data: '2026-12-01T00:00:00.000Z', fonte: 'A', trecho: 'Resumo', imagem: 'https://a.com/i.jpg' },
    { titulo: 'Imagem ruim', link: 'https://a.com/2', data: '', fonte: '', trecho: '', imagem: '' },
  ]);
});

test('limparItens aceita o que não é lista', () => {
  assert.deepEqual(limparItens(undefined), []);
  assert.deepEqual(limparItens({ a: 1 }), []);
});

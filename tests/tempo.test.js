import test from 'node:test';
import assert from 'node:assert/strict';
import { tempoRelativo } from '../js/tempo.js';

const AGORA = Date.parse('2026-12-01T12:00:00Z');

test('menos de um minuto e datas futuras viram "agora"', () => {
  assert.equal(tempoRelativo('2026-12-01T11:59:40Z', AGORA), 'agora');
  assert.equal(tempoRelativo('2026-12-01T12:30:00Z', AGORA), 'agora');
});

test('minutos, horas e dias', () => {
  assert.equal(tempoRelativo('2026-12-01T11:15:00Z', AGORA), 'há 45 min');
  assert.equal(tempoRelativo('2026-12-01T09:00:00Z', AGORA), 'há 3 h');
  assert.equal(tempoRelativo('2026-11-30T11:00:00Z', AGORA), 'há 1 dia');
  assert.equal(tempoRelativo('2026-11-28T11:00:00Z', AGORA), 'há 3 dias');
});

test('uma semana ou mais mostra a data', () => {
  const s = tempoRelativo('2026-11-01T12:00:00Z', AGORA);
  assert.ok(s.length > 0 && !s.startsWith('há'), s);
  assert.match(s, /2026/);
});

test('data inválida ou vazia devolve vazio', () => {
  assert.equal(tempoRelativo('', AGORA), '');
  assert.equal(tempoRelativo('não é data', AGORA), '');
});

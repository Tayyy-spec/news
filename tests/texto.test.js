import test from 'node:test';
import assert from 'node:assert/strict';
import { decodificar, semHtml, cortar, primeiraImagem, urlSegura } from '../js/texto.js';

test('decodificar troca entidades nomeadas e numéricas', () => {
  assert.equal(decodificar('a &amp; b &lt;c&gt; &#233; &#xE9; &quot;x&quot;'), 'a & b <c> é é "x"');
});

test('decodificar deixa entidade desconhecida como está', () => {
  assert.equal(decodificar('&foo; &constructor;'), '&foo; &constructor;');
});

test('semHtml tira tags, scripts e espaços repetidos', () => {
  assert.equal(semHtml('<p>Olá <b>mundo</b></p><script>x()</script>\n<p>fim&nbsp;!</p>'), 'Olá mundo fim !');
});

test('semHtml aceita vazio e nulo', () => {
  assert.equal(semHtml(''), '');
  assert.equal(semHtml(null), '');
});

test('cortar mantém texto curto', () => {
  assert.equal(cortar('curto', 20), 'curto');
});

test('cortar corta em limite de palavra e põe reticências', () => {
  assert.equal(cortar('palavra '.repeat(50), 20), 'palavra palavra…');
});

test('cortar corta no meio quando não há espaço', () => {
  assert.equal(cortar('a'.repeat(30), 10), 'aaaaaaaaaa…');
});

test('primeiraImagem acha o src e decodifica entidades', () => {
  assert.equal(primeiraImagem('<p><img alt="x" src="https://a.com/i.png?a=1&amp;b=2"></p>'), 'https://a.com/i.png?a=1&b=2');
});

test('primeiraImagem recusa esquema que não é http', () => {
  assert.equal(primeiraImagem('<img src="javascript:alert(1)">'), '');
  assert.equal(primeiraImagem('<p>sem imagem</p>'), '');
});

test('primeiraImagem pula logotipo em svg e pega a imagem seguinte', () => {
  assert.equal(primeiraImagem('<img src="https://a.com/logo.svg"><img src="https://a.com/foto.jpg">'), 'https://a.com/foto.jpg');
  assert.equal(primeiraImagem('<img src="https://a.com/logo.svg?v=2">'), '');
});

test('urlSegura só aceita http e https', () => {
  assert.equal(urlSegura(' https://a.com/x '), 'https://a.com/x');
  assert.equal(urlSegura('http://a.com'), 'http://a.com');
  assert.equal(urlSegura('javascript:alert(1)'), '');
  assert.equal(urlSegura('//a.com'), '');
  assert.equal(urlSegura(undefined), '');
});

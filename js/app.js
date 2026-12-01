import { criarStore } from './store.js';
import { criarTelaNoticias } from './tela-noticias.js';
import { criarTelaLeituras } from './tela-leituras.js';
import { criarTelaFontes } from './tela-fontes.js';

const TITULOS = { noticias: 'Notícias', leituras: 'Leituras', fontes: 'Fontes' };

const store = criarStore(localStorage);
const caixaAviso = document.getElementById('aviso');
const textoAviso = document.getElementById('aviso-texto');
const acaoAviso = document.getElementById('aviso-acao');
const botaoAtualizar = document.getElementById('atualizar');
const titulo = document.getElementById('titulo');
const botoesAba = [...document.querySelectorAll('.abas button')];

let acaoAtual = null;
let abaAtual = 'noticias';

function aviso(texto, rotulo, acao) {
  textoAviso.textContent = texto;
  acaoAtual = acao || null;
  acaoAviso.hidden = !acao;
  acaoAviso.textContent = rotulo || '';
  caixaAviso.hidden = false;
}

function limparAviso() {
  caixaAviso.hidden = true;
  acaoAtual = null;
}

acaoAviso.addEventListener('click', () => {
  const acao = acaoAtual;
  limparAviso();
  if (acao) acao();
});

function irPara(aba) {
  abaAtual = aba;
  limparAviso();
  for (const nome of Object.keys(TITULOS)) {
    document.getElementById('tela-' + nome).hidden = nome !== aba;
  }
  for (const b of botoesAba) {
    if (b.dataset.aba === aba) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  titulo.textContent = TITULOS[aba];
  botaoAtualizar.hidden = aba === 'fontes';
  window.scrollTo(0, 0);
  telas[aba].mostrar();
}

const contexto = { store, aviso, limparAviso, irPara };
const telas = {
  noticias: criarTelaNoticias(contexto),
  leituras: criarTelaLeituras(contexto),
  fontes: criarTelaFontes(contexto),
};

for (const b of botoesAba) b.addEventListener('click', () => irPara(b.dataset.aba));
botaoAtualizar.addEventListener('click', () => telas[abaAtual].atualizar());

irPara('noticias');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

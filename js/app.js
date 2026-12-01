import { criarStore } from './store.js';
import { FONTES_PADRAO, FONTES_RETIRADAS } from './fontes-padrao.js';
import { criarTelaNoticias } from './tela-noticias.js';
import { criarTelaLeituras } from './tela-leituras.js';
import { criarTelaFontes } from './tela-fontes.js';

const TITULOS = { noticias: 'Notícias', leituras: 'Leituras', fontes: 'Fontes' };

// Cor da barra do navegador/sistema em cada tema (igual ao --fundo do CSS).
const TEMAS = { claro: '#f6f7f9', escuro: '#17181c', github: '#0a0c10' };

const store = criarStore(localStorage);
store.semear(FONTES_PADRAO, FONTES_RETIRADAS);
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

const seletorTema = document.getElementById('tema');

function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema;
  document.querySelector('meta[name="theme-color"]').content = TEMAS[tema];
  seletorTema.value = tema;
}

// Sem escolha salva, segue o claro/escuro do sistema.
const temaSalvo = store.tema();
aplicarTema(
  Object.hasOwn(TEMAS, temaSalvo) ? temaSalvo : matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'
);
seletorTema.addEventListener('change', () => {
  if (!Object.hasOwn(TEMAS, seletorTema.value)) return;
  store.salvarTema(seletorTema.value);
  aplicarTema(seletorTema.value);
});

irPara('noticias');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

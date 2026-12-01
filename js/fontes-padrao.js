// Fontes de leitura que já vêm cadastradas. A rotina do GitHub busca os feeds delas
// (scripts/buscar-noticias.js) e o app lê o resultado pronto, sem depender do rss2json.
// Todas conferidas em 2026-12-01: feed no ar e com publicações recentes.
const LIT = 'Literatura';
const CIE = 'Ciência e mente';
const HUM = 'Humanas';

const substack = (nome) => ({ siteUrl: 'https://' + nome + '.substack.com/', feedUrl: 'https://' + nome + '.substack.com/feed' });

export const CATEGORIAS = [LIT, CIE, HUM];

export const FONTES_PADRAO = [
  // Literatura
  { titulo: 'Literatura nos Trópicos', categoria: LIT, ...substack('literaturanostropicos') },
  { titulo: 'Literatura PopuLear', categoria: LIT, ...substack('balboandre') },
  { titulo: 'Quatro Cinco Um', categoria: LIT, siteUrl: 'https://quatrocincoum.com.br/', feedUrl: 'https://quatrocincoum.com.br/feed/' },
  { titulo: 'Rascunho', categoria: LIT, siteUrl: 'https://rascunho.com.br/', feedUrl: 'https://rascunho.com.br/feed/' },
  { titulo: 'Revista Cult', categoria: LIT, siteUrl: 'https://revistacult.uol.com.br/home/', feedUrl: 'https://revistacult.uol.com.br/home/feed/' },
  { titulo: 'Suplemento Pernambuco', categoria: LIT, siteUrl: 'https://suplementopernambuco.com.br/', feedUrl: 'https://suplementopernambuco.com.br/feed' },
  { titulo: 'revista piauí', categoria: LIT, siteUrl: 'https://piaui.uol.com.br/', feedUrl: 'https://piaui.folha.uol.com.br/feed/' },
  { titulo: 'revista serrote', categoria: LIT, siteUrl: 'https://revistaserrote.com.br/', feedUrl: 'https://www.revistaserrote.com.br/feed/' },
  { titulo: 'anacronista (Ana Rüsche)', categoria: LIT, ...substack('anarusche') },
  { titulo: 'Escrita e Outras Coisas', categoria: LIT, ...substack('rita934') },
  { titulo: 'Jornal da USP · Cultura', categoria: LIT, siteUrl: 'https://jornal.usp.br/editorias/cultura/', feedUrl: 'https://jornal.usp.br/editorias/cultura/feed/' },

  // Ciência, neurociência e psicologia
  { titulo: 'The Conversation Brasil', categoria: CIE, siteUrl: 'https://theconversation.com/br', feedUrl: 'https://theconversation.com/br/articles.atom' },
  { titulo: 'Jornal da Unesp', categoria: CIE, siteUrl: 'https://jornal.unesp.br/', feedUrl: 'https://jornal.unesp.br/feed/' },
  { titulo: 'Galileu', categoria: CIE, siteUrl: 'https://revistagalileu.globo.com/', feedUrl: 'https://revistagalileu.globo.com/rss/galileu/' },
  { titulo: 'Superinteressante', categoria: CIE, siteUrl: 'https://super.abril.com.br/', feedUrl: 'https://super.abril.com.br/feed/' },
  { titulo: 'Neurociência e coisas escritas', categoria: CIE, ...substack('ibellaz') },
  { titulo: 'Pensando Demais', categoria: CIE, ...substack('jmaximo') },

  // Humanas
  { titulo: 'Filosofia Líquida', categoria: HUM, ...substack('filosofialiquida') },
  { titulo: 'Opinião Socialista', categoria: HUM, siteUrl: 'https://opiniaosocialista.com.br/', feedUrl: 'https://opiniaosocialista.com.br/feed' },
  { titulo: 'Pesquisa Fapesp · Humanidades', categoria: HUM, siteUrl: 'https://revistapesquisa.fapesp.br/category/humanidades/', feedUrl: 'https://revistapesquisa.fapesp.br/category/humanidades/feed/' },
  { titulo: 'Jornal da USP · Ciências Humanas', categoria: HUM, siteUrl: 'https://jornal.usp.br/editorias/ciencias/ciencias-humanas/', feedUrl: 'https://jornal.usp.br/editorias/ciencias/ciencias-humanas/feed/' },
  { titulo: 'Café História', categoria: HUM, siteUrl: 'https://www.cafehistoria.com.br/', feedUrl: 'https://www.cafehistoria.com.br/feed/' },
  { titulo: 'Estado da Arte', categoria: HUM, siteUrl: 'https://estadodaarte.estadao.com.br/', feedUrl: 'https://estadodaarte.estadao.com.br/feed/' },
  { titulo: 'Revista Rosa', categoria: HUM, siteUrl: 'https://revistarosa.com/', feedUrl: 'https://revistarosa.com/feed' },
  { titulo: 'Colunas Tortas', categoria: HUM, siteUrl: 'https://www.colunastortas.com.br/', feedUrl: 'https://www.colunastortas.com.br/feed/' },
  { titulo: 'Razão Inadequada', categoria: HUM, siteUrl: 'https://razaoinadequada.com/', feedUrl: 'https://razaoinadequada.com/feed/' },
  { titulo: 'Newsletter da Crítica', categoria: HUM, ...substack('criticanarede') },
  { titulo: 'Le Monde Diplomatique Brasil', categoria: HUM, siteUrl: 'https://diplomatique.org.br/', feedUrl: 'https://diplomatique.org.br/feed/' },
  { titulo: 'Blog da Boitempo', categoria: HUM, siteUrl: 'https://blogdaboitempo.com.br/', feedUrl: 'https://blogdaboitempo.com.br/feed/' },
];

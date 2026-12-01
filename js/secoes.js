const BASE = 'https://news.google.com/rss';
const PARAMS = '?hl=pt-BR&gl=BR&ceid=BR:pt-419';
const topico = (t) => BASE + '/headlines/section/topic/' + t + PARAMS;

export const SECOES = [
  { id: 'principais', nome: 'Principais', url: BASE + PARAMS },
  { id: 'brasil', nome: 'Brasil', url: topico('NATION') },
  { id: 'mundo', nome: 'Mundo', url: topico('WORLD') },
  { id: 'economia', nome: 'Economia', url: topico('BUSINESS') },
  { id: 'tecnologia', nome: 'Tecnologia', url: topico('TECHNOLOGY') },
  { id: 'ciencia', nome: 'Ciência', url: topico('SCIENCE') },
  { id: 'saude', nome: 'Saúde', url: topico('HEALTH') },
  { id: 'cultura', nome: 'Cultura', url: topico('ENTERTAINMENT') },
  { id: 'esportes', nome: 'Esportes', url: topico('SPORTS') },
];

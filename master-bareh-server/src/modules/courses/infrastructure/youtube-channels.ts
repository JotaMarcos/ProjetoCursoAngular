import type { ChannelSource } from '../domain/youtube.js';

/**
 * Canais brasileiros com playlists públicas e gratuitas (ADR 0026). Entrar ou sair desta lista é
 * decisão do responsável pelo projeto; um canal removido daqui deixa de ser atualizado e some do
 * catálogo em até 30 dias. Origem da lista: openspec/changes/catalogo-youtube/canais-candidatos.md.
 * "category" vale quando o título da playlist não indicar outra área. "titleIncludes" limita canais
 * de conteúdo misto às playlists de curso. Um endereço que não existir só gera aviso no log.
 */

/** Palavras que marcam playlist de curso em canal de conteúdo misto. */
const COURSE_WORDS = ['curso', 'cursos', 'minicurso', 'minicursos', 'aula', 'aulas', 'do zero', 'completo', 'completa', 'modulo', 'treinamento'];

/** Disciplinas da Univesp que cabem nas categorias do catálogo. */
const UNIVESP_SUBJECTS = [
  'algoritmos', 'programacao', 'estruturas de dados', 'banco de dados', 'bancos de dados', 'engenharia de software',
  'redes de computadores', 'sistemas operacionais', 'estatistica', 'ciencia de dados', 'aprendizado de maquina',
  'administracao', 'contabilidade', 'gestao de projetos', 'empreendedorismo', 'marketing'
];

export const YOUTUBE_CHANNELS: readonly ChannelSource[] = [
  { ref: { id: 'UCjF0OccBT05WxsJb2zNkL4g' }, category: 'desenvolvimento' }, // DevDojo
  { ref: { username: 'Loianeg' }, category: 'desenvolvimento' }, // Loiane Groner
  { ref: { username: 'cursosemvideo' }, category: 'desenvolvimento' }, // Curso em Vídeo
  { ref: { username: 'algaworks' }, category: 'desenvolvimento' },
  { ref: { username: 'bosontreinamentos' }, category: 'ti-e-software' }, // Bóson Treinamentos
  { ref: { id: 'UCvtP8QFmYE9zpDrxxhFEwTg' }, category: 'desenvolvimento' }, // Canal do Código
  { ref: { id: 'UCIahKJr2Q50Sprk5ztPGnVg' }, category: 'desenvolvimento' }, // Canal dotNET
  { ref: { handle: '@caveiratech' }, category: 'ti-e-software' }, // CaveiraTech
  { ref: { id: 'UCVheRLgrk7bOAByaQ0IVolg' }, category: 'desenvolvimento' }, // CollabCode
  { ref: { id: 'UCwUtX5abMMaL8KkryVJx09w' }, category: 'desenvolvimento' }, // Como Programar Melhor
  { ref: { id: 'UCkDJEKQpbxY9LFUwfEKNRbQ' }, category: 'desenvolvimento' }, // DevMasterTeam
  { ref: { id: 'UClBrpNsTEFLbZDDMW1xiOaQ' }, category: 'desenvolvimento' }, // DevMedia
  { ref: { id: 'UCAf9hyf52WQe1oTRhrtpCBw' }, category: 'desenvolvimento' }, // G-Tech
  { ref: { id: 'UC_issB-37g9lwfAA37fy2Tg' }, category: 'desenvolvimento' }, // Guia do Programador
  { ref: { username: 'tutoriais01' }, category: 'desenvolvimento' }, // Hugo Vasconcelos
  { ref: { username: 'progdescomplicada' }, category: 'desenvolvimento' }, // Linguagem C Programação Descomplicada
  { ref: { id: 'UCZZ0NTtOgsLIT4Skr6GUpAw' }, category: 'desenvolvimento' }, // Node Studio Treinamentos
  { ref: { handle: '@PortalProgramando' }, category: 'desenvolvimento' },
  { ref: { id: 'UC9XRXKkGgCXQ2oDbjI7JEBg' }, category: 'desenvolvimento' }, // Programe seu futuro
  { ref: { id: 'UC70mr11REaCqgKke7DPJoLg' }, category: 'desenvolvimento' }, // Python Café
  { ref: { username: 'RBTechinfo' }, category: 'desenvolvimento' }, // RBtech
  { ref: { username: 'TreinaWeb' }, category: 'desenvolvimento' },
  { ref: { username: 'tiagomatosweb' }, category: 'desenvolvimento' }, // Tiago Matos
  { ref: { id: 'UCa12brLWzCqnxN0KOyjfmJQ' }, category: 'desenvolvimento' }, // William Justen Cursos
  { ref: { id: 'UCqWo_iZvIALqgmXkzJ8S0Sg' }, category: 'desenvolvimento' }, // Zurubabel
  { ref: { id: 'UCEn6kONg6EC_Ylh0RlInsMw' }, category: 'desenvolvimento' }, // Universo Discreto
  { ref: { username: 'AllEletronicsGR' }, category: 'ti-e-software' }, // All Electronics
  { ref: { handle: '@UnidayStudio' }, category: 'design' }, // Uniday Studio (jogos e Blender)

  // Ampliação de 2026-12-04: áreas sem canal e canais citados sem endereço conferido.
  { ref: { handle: '@rocketseat' }, category: 'desenvolvimento', titleIncludes: COURSE_WORDS },
  { ref: { handle: '@codigofontetv' }, category: 'desenvolvimento', titleIncludes: COURSE_WORDS },
  { ref: { username: 'univesptv' }, category: 'ti-e-software', titleIncludes: UNIVESP_SUBJECTS }, // Univesp: disciplinas completas
  { ref: { handle: '@HashtagTreinamentos' }, category: 'dados', titleIncludes: [...COURSE_WORDS, 'nivel basico', 'nivel intermediario', 'nivel avancado'] },
  { ref: { handle: '@KarineLago' }, category: 'produtividade', titleIncludes: COURSE_WORDS }, // Excel, Word, PowerPoint
  { ref: { handle: '@ebaconline' }, category: 'design', titleIncludes: COURSE_WORDS }, // EBAC: design, marketing, dados
  { ref: { handle: '@MePoupe' }, category: 'financas', titleIncludes: COURSE_WORDS },
  { ref: { handle: '@bancocentraldobrasil' }, category: 'financas', titleIncludes: COURSE_WORDS },
  // Guias completos para pequenos negócios: vendas, marketing digital, preço e finanças da empresa.
  { ref: { id: 'UCBqosmarVhVAKYXGVt1JvnA' }, category: 'negocios', titleIncludes: COURSE_WORDS } // Sebrae
];

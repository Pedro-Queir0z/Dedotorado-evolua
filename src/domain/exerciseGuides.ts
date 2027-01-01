import {
  ANIMATION_GUIDES,
  getAnimationGuide,
  type AnimationGuide,
  type AnimationKind,
} from './exerciseAnimation';

interface GuideText {
  title: string;
  steps: [string, string, string];
  breathing: string;
}

/** Passo a passo específico por exercício do catálogo padrão. */
export const EXERCISE_GUIDES: Record<string, GuideText> = {
  'supino-reto-barra': {
    title: 'Supino reto com barra',
    steps: [
      'Deite no banco com pés firmes no chão e escápulas recolhidas.',
      'Desça a barra controladamente até encostar no meio do peito.',
      'Empurre a barra para cima até estender os braços sem tirar o quadril do banco.',
    ],
    breathing: 'Puxe o ar ao descer · solte o ar ao empurrar',
  },
  'supino-inclinado-halteres': {
    title: 'Supino inclinado com halteres',
    steps: [
      'Ajuste o banco entre 30° e 45° e apoie os pés firmemente.',
      'Desça os halteres até a altura do peito superior com cotovelos levementes abertos.',
      'Empurre os halteres para cima sem bater um no outro.',
    ],
    breathing: 'Puxe o ar ao descer · solte o ar ao subir',
  },
  'supino-declinado': {
    title: 'Supino declinado',
    steps: [
      'Fixe bem as pernas no apoio do banco declinado.',
      'Desça a barra até a parte baixa do peitoral mantendo o controle.',
      'Empurre até a extensão completa, sem arquear as costas.',
    ],
    breathing: 'Puxe o ar ao descer · solte o ar ao empurrar',
  },
  'crucifixo-maquina': {
    title: 'Crucifixo na máquina',
    steps: [
      'Sente com as costas encostadas e ajuste o assento para os braços ficarem na altura do peito.',
      'Traga os braços à frente até quase se tocarem, contraindo o peito.',
      'Volte devagar abrindo os braços até sentir alongamento sem forçar o ombro.',
    ],
    breathing: 'Solte o ar ao fechar · puxe o ar ao abrir',
  },
  'crossover-polia': {
    title: 'Crossover na polia',
    steps: [
      'Fique em base dividida, levemente inclinado para frente, segurando uma alça em cada mão.',
      'Traga as mãos à frente e para baixo, cruzando-as na altura do quadril.',
      'Retorne devagar mantendo os cotovelos levemente flexionados.',
    ],
    breathing: 'Solte o ar ao juntar · puxe o ar ao voltar',
  },
  'puxada-frontal': {
    title: 'Puxada frontal na polia',
    steps: [
      'Sente ou ajoelhe sob a barra com pegada aberta e ombros baixos.',
      'Puxe a barra para cima do peito levando os cotovelos para baixo e para trás.',
      'Deixe os braços esticarem devagar até o topo, sem balançar o tronco.',
    ],
    breathing: 'Solte o ar ao puxar · puxe o ar ao subir',
  },
  'remada-curvada-barra': {
    title: 'Remada curvada com barra',
    steps: [
      'Incline o tronco à frente com costas retas e joelhos levemente flexionados.',
      'Puxe a barra até a região do umbigo aproximando as escápulas.',
      'Desça a barra de forma controlada até os braços ficarem estendidos.',
    ],
    breathing: 'Solte o ar ao puxar · puxe o ar ao descer',
  },
  'remada-baixa': {
    title: 'Remada baixa na polia',
    steps: [
      'Sente com pés no apoio e tronco ereto, segurando a barra baixa.',
      'Puxe a barra horizontalmente até o abdômen, juntando as escápulas.',
      'Volte esticando os braços devagar, sem curvar as costas.',
    ],
    breathing: 'Solte o ar ao puxar · puxe o ar ao voltar',
  },
  'remada-unilateral': {
    title: 'Remada unilateral com halter',
    steps: [
      'Apoie uma mão e o joelho no banco, mantendo a coluna alinhada.',
      'Puxe o halter com o outro braço até a lateral do tronco.',
      'Desça lentamente sem girar o tronco para compensar o peso.',
    ],
    breathing: 'Solte o ar ao puxar · puxe o ar ao descer',
  },
  'remada-cavalinho': {
    title: 'Remada cavalinho',
    steps: [
      'Apoie o peito no banco inclinado, com pés firmes no chão e coluna neutra.',
      'Puxe a barra em direção à parte baixa do abdômen, próxima ao banco.',
      'Volte controladamente deixando os braços estenderem sem balançar.',
    ],
    breathing: 'Solte o ar ao puxar · puxe o ar ao voltar',
  },
  'rosca-direta-barra': {
    title: 'Rosca direta com barra',
    steps: [
      'Fique em pé com braços estendidos e cotovelos colados ao tronco.',
      'Flexione os braços subindo a barra sem usar impulso das costas.',
      'Desça devagar até estender quase por completo os cotovelos.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao descer',
  },
  'rosca-alternada': {
    title: 'Rosca alternada com halteres',
    steps: [
      'Segure um halter em cada mão com palmas voltadas para dentro.',
      'Suba um halter de cada vez girando o punho para cima no topo.',
      'Desça o halter lentamente antes de iniciar o outro braço.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao descer',
  },
  'rosca-martelo': {
    title: 'Rosca martelo',
    steps: [
      'Mantenha as palmas uma voltada para a outra (pegada neutra) e cotovelos fixos.',
      'Eleve os halteres até a altura dos ombros sem girar os punhos.',
      'Retorne devagar à posição inicial.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao descer',
  },
  'rosca-scott': {
    title: 'Rosca scott na barra W',
    steps: [
      'Apoie a parte de trás dos braços no banco Scott inclinado.',
      'Suba a barra W flexionando os cotovelos até perto dos ombros.',
      'Desça controladamente até estender os braços sobre o apoio.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao descer',
  },
  'triceps-corda': {
    title: 'Tríceps na polia com corda',
    steps: [
      'Segure a corda com as palmas voltadas uma para a outra e cotovelos junto ao corpo.',
      'Estenda os antebraços para baixo até quase travar os cotovelos.',
      'Abra levemente as pontas da corda no fim e volte devagar.',
    ],
    breathing: 'Solte o ar ao estender · puxe o ar ao voltar',
  },
  'triceps-testa': {
    title: 'Tríceps testa com barra W',
    steps: [
      'Deite no banco com a cabeça apoiada e segure a barra W acima do peito.',
      'Flexione apenas os cotovelos levando a barra até a testa.',
      'Estenda os braços de volta sem mover os cotovelos para fora.',
    ],
    breathing: 'Puxe o ar ao descer · solte o ar ao estender',
  },
  'triceps-frances': {
    title: 'Tríceps francês',
    steps: [
      'Em pé, eleve um halter acima da cabeça com os cotovelos apontando para frente.',
      'Flexione os cotovelos levando o halter atrás da nuca.',
      'Estenda os braços de volta à posição inicial sem balançar.',
    ],
    breathing: 'Puxe o ar ao descer · solte o ar ao subir',
  },
  'triceps-banco': {
    title: 'Tríceps no banco',
    steps: [
      'Apoie as mãos na borda do banco com braços estendidos e pés à frente.',
      'Flexione os cotovelos descendo o quadril junto ao banco.',
      'Empurre com os braços para voltar à extensão sem deixar os ombros subirem.',
    ],
    breathing: 'Puxe o ar ao descer · solte o ar ao subir',
  },
  'desenvolvimento-halteres': {
    title: 'Desenvolvimento com halteres',
    steps: [
      'Sente com apoio nas costas e segure os halteres na altura das orelhas.',
      'Empurre os halteres para cima até quase se alinharem acima da cabeça.',
      'Desça devagar até voltar à altura dos ombros.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao descer',
  },
  'elevacao-lateral': {
    title: 'Elevação lateral',
    steps: [
      'Em pé, segure halteres ao lado do corpo com cotovelos levemente flexionados.',
      'Eleve os braços lateralmente até a altura dos ombros, sem encolher os ombros.',
      'Baixe devagar de forma controlada.',
    ],
    breathing: 'Solte o ar ao elevar · puxe o ar ao baixar',
  },
  'elevacao-frontal': {
    title: 'Elevação frontal',
    steps: [
      'Em pé, mantenha o tronco firme e os halteres à frente das coxas.',
      'Eleve um ou ambos os braços à frente até a altura dos ombros.',
      'Desça lentamente sem balançar o corpo.',
    ],
    breathing: 'Solte o ar ao elevar · puxe o ar ao baixar',
  },
  'face-pull': {
    title: 'Face pull',
    steps: [
      'Segure a corda na polia alta com pegada neutra, à altura do rosto.',
      'Puxe a corda em direção à testa abrindo os cotovelos para os lados.',
      'Volte devagar até os braços estenderem, mantendo os ombros baixos.',
    ],
    breathing: 'Solte o ar ao puxar · puxe o ar ao voltar',
  },
  'agachamento-livre': {
    title: 'Agachamento livre',
    steps: [
      'Posicione a barra sobre a parte alta das costas, pés na largura dos ombros.',
      'Desça flexionando quadril e joelhos até as coxas ficarem paralelas ao chão.',
      'Empurre o chão para subir mantendo joelhos alinhados aos pés e peito aberto.',
    ],
    breathing: 'Puxe o ar ao descer · solte o ar ao subir',
  },
  'leg-press': {
    title: 'Leg press 45°',
    steps: [
      'Sente com costas e quadril apoiados e pés na largura dos ombros na plataforma.',
      'Flexione os joelhos descendo o trilho de forma controlada até ~90°.',
      'Empurre a plataforma sem travar os joelhos no topo.',
    ],
    breathing: 'Puxe o ar ao descer · solte o ar ao empurrar',
  },
  'cadeira-extensora': {
    title: 'Cadeira extensora',
    steps: [
      'Ajuste o assento para o joelho alinhar com o eixo da máquina.',
      'Estenda a perna até ficar quase reta, contraindo o quadríceps.',
      'Volte devagar até a posição inicial sem deixar o peso bater.',
    ],
    breathing: 'Solte o ar ao estender · puxe o ar ao voltar',
  },
  'cadeira-flexora': {
    title: 'Cadeira flexora',
    steps: [
      'Deite ou sente com o joelho alinhado ao eixo e o rolo atrás dos tornozelos.',
      'Flexione os joelhos trazendo os calcanhares em direção aos glúteos.',
      'Estenda as pernas devagar mantendo a tensão.',
    ],
    breathing: 'Solte o ar ao flexionar · puxe o ar ao estender',
  },
  'afundo': {
    title: 'Afundo com halteres',
    steps: [
      'Dê um passo à frente e mantenha o tronco ereto com halteres nas mãos.',
      'Flexione ambos os joelhos até o joelho de trás ficar próximo ao chão.',
      'Empurre com a perna da frente para voltar à posição inicial.',
    ],
    breathing: 'Puxe o ar ao descer · solte o ar ao subir',
  },
  'panturrilha-pe': {
    title: 'Panturrilha em pé',
    steps: [
      'Apoie a ponta dos pés na elevação com o corpo ereto.',
      'Eleve os calcanhares o máximo possível contraindo as panturrilhas.',
      'Desça devagar até alongar a panturrilha abaixo do degrau.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao descer',
  },
  'hip-thrust': {
    title: 'Hip thrust com barra',
    steps: [
      'Apoie a parte alta das costas no banco e firme os pés no chão.',
      'Contraia os glúteos e eleve o quadril até alinhar tronco e coxas.',
      'Segure um instante no topo e desça sem deixar o quadril cair.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao descer',
  },
  'abducao-maquina': {
    title: 'Abdução na máquina',
    steps: [
      'Sente com costas apoiadas e joelhos contra as almofadas laterais.',
      'Abra as pernas contra a resistência até a amplitude confortável.',
      'Volte devagar juntando as pernas sem bater as almofadas.',
    ],
    breathing: 'Solte o ar ao abrir · puxe o ar ao fechar',
  },
  'coice-polia': {
    title: 'Coice na polia',
    steps: [
      'Apoie as mãos no suporte e prenda a faixa no tornozelo.',
      'Leve a perna para trás e para cima contraindo o glúteo, sem arquear a lombar.',
      'Retorne controladamente à posição inicial.',
    ],
    breathing: 'Solte o ar ao empurrar · puxe o ar ao voltar',
  },
  'abdominal-supra': {
    title: 'Abdominal supra',
    steps: [
      'Deite de costas com joelhos flexionados e mãos atrás da cabeça.',
      'Contraia o abdômen elevando ombros e escápulas do chão.',
      'Volte devagar sem puxar o pescoço com as mãos.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao deitar',
  },
  'abdominal-polia': {
    title: 'Abdominal na polia alta',
    steps: [
      'Ajoelhe sob a polia alta segurando a corda ao lado da cabeça.',
      'Curle o tronco para frente levando os cotovelos em direção às coxas.',
      'Volte à posição ereta de forma controlada.',
    ],
    breathing: 'Solte o ar ao curlar · puxe o ar ao voltar',
  },
  'elevacao-pernas': {
    title: 'Elevação de pernas',
    steps: [
      'Deite no banco ou apoie os antebraços, mantendo a lombar fixa.',
      'Eleve as pernas estendidas ou flexionadas até formar ~90° com o tronco.',
      'Desça devagar sem deixar a lombar arquear.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao descer',
  },
  'abdominal-bicicleta': {
    title: 'Abdominal bicicleta',
    steps: [
      'Deite com lombar colada ao chão e mãos atrás da cabeça.',
      'Traga um joelho ao peito enquanto estende a outra perna e gira o tronco.',
      'Alterne os lados de forma fluida sem puxar o pescoço.',
    ],
    breathing: 'Solte o ar a cada contração · puxe o ar ao retornar',
  },
};

/** Retorna o guia específico do exercício ou o guia do padrão de movimento. */
export function getExerciseGuide(
  exerciseId: string | undefined,
  name: string,
  groupId?: string,
  explicitKind?: string,
): AnimationGuide {
  const specific = exerciseId ? EXERCISE_GUIDES[exerciseId] : undefined;
  if (specific) return { ...ANIMATION_GUIDES[inferKind(specific.title, groupId, explicitKind)], ...specific };

  const base = getAnimationGuide(name, groupId, explicitKind);
  return { ...base, title: name };
}

function inferKind(title: string, groupId?: string, explicitKind?: string): AnimationKind {
  if (explicitKind && explicitKind in ANIMATION_GUIDES) return explicitKind as AnimationKind;
  return getAnimationGuide(title, groupId).kind;
}

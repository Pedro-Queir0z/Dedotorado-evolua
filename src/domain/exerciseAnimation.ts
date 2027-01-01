/** Mapeia exercícios para animações vetoriais de execução (offline, sem vídeos externos). */

export type AnimationKind = 'press' | 'pull' | 'curl' | 'triceps' | 'squat' | 'hip' | 'raise' | 'core';

export interface AnimationGuide {
  kind: AnimationKind;
  title: string;
  steps: string[];
  breathing: string;
}

export const ANIMATION_GUIDES: Record<AnimationKind, AnimationGuide> = {
  press: {
    kind: 'press',
    title: 'Empurrar',
    steps: [
      'Estabilize o tronco e alinhe os punhos acima dos ombros.',
      'Empurre a carga de forma controlada até estender os braços.',
      'Volte devagar até alongar o peito ou os ombros sem arquear as costas.',
    ],
    breathing: 'Solte o ar ao empurrar · puxe o ar ao voltar',
  },
  pull: {
    kind: 'pull',
    title: 'Puxar',
    steps: [
      'Segure a barra com ombros baixos e peito aberto.',
      'Puxe levando os cotovelos para baixo e para trás, aproximando a barra do corpo.',
      'Retorne esticando os braços devagar, sem balançar o tronco.',
    ],
    breathing: 'Solte o ar ao puxar · puxe o ar ao estender',
  },
  curl: {
    kind: 'curl',
    title: 'Flexão de braços',
    steps: [
      'Mantenha os cotovelos fixos junto ao tronco.',
      'Eleve a carga flexionando os braços sem usar impulso do corpo.',
      'Desça lentamente até estender quase por completo os braços.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao descer',
  },
  triceps: {
    kind: 'triceps',
    title: 'Extensão de braços',
    steps: [
      'Fixe os cotovelos e mantenha o abdômen contraído.',
      'Estenda os antebraços até travar os braços no fim do movimento.',
      'Volte controladamente flexionando os cotovelos.',
    ],
    breathing: 'Solte o ar ao estender · puxe o ar ao flexionar',
  },
  squat: {
    kind: 'squat',
    title: 'Agachar',
    steps: [
      'Afaste os pés na largura dos ombros e mantenha o peito erguido.',
      'Flexione quadril e joelhos descendo de forma controlada.',
      'Empurre o chão para subir, mantendo os joelhos alinhados aos pés.',
    ],
    breathing: 'Puxe o ar ao descer · solte o ar ao subir',
  },
  hip: {
    kind: 'hip',
    title: 'Elevação de quadril',
    steps: [
      'Apoie a parte alta das costas e firme os pés no chão.',
      'Contraia os glúteos e eleve o quadril até alinhar corpo e coxas.',
      'Segure um instante no topo e desça devagar sem deixar o quadril cair.',
    ],
    breathing: 'Solte o ar ao subir · puxe o ar ao descer',
  },
  raise: {
    kind: 'raise',
    title: 'Elevação lateral/frontal',
    steps: [
      'Mantenha o tronco firme e os cotovelos levemente flexionados.',
      'Eleve os braços lateralmente ou à frente até a altura dos ombros.',
      'Desça devagar de forma controlada, sem balançar.',
    ],
    breathing: 'Solte o ar ao elevar · puxe o ar ao baixar',
  },
  core: {
    kind: 'core',
    title: 'Core e estabilidade',
    steps: [
      'Deite-se ou apoie o abdômen e mantenha a lombar neutra.',
      'Contraia o abdômen trazendo o tronco ou os joelhos de forma controlada.',
      'Volte à posição inicial sem soltar a tensão do core.',
    ],
    breathing: 'Solte o ar ao contrair · puxe o ar ao retornar',
  },
};

const RULES: Array<[RegExp, AnimationKind]> = [
  [/supino|peito|crucifixo|crossover|desenvolvimento|leg.?press|press/i, 'press'],
  [/puxada|remada|face.?pull|puxar/i, 'pull'],
  [/rosca|biceps|bíceps/i, 'curl'],
  [/triceps|tríceps/i, 'triceps'],
  [/agachamento|afundo|perna/i, 'squat'],
  [/hip.?thrust|glute|glúteo|abdu|coice|panturrilha/i, 'hip'],
  [/eleva..o|abdu..o/i, 'raise'],
  [/abdominal|abdomen|abdômen|core|prancha/i, 'core'],
];

/** Infere o tipo de movimento pelo nome/id do exercício. */
export function inferAnimationKind(name: string, groupId?: string): AnimationKind {
  const text = `${name} ${groupId ?? ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const [pattern, kind] of RULES) {
    if (pattern.test(text)) return kind;
  }
  if (groupId === 'peito' || groupId === 'ombros') return 'press';
  if (groupId === 'costas') return 'pull';
  if (groupId === 'biceps') return 'curl';
  if (groupId === 'triceps') return 'triceps';
  if (groupId === 'pernas') return 'squat';
  if (groupId === 'gluteos') return 'hip';
  if (groupId === 'abdomen') return 'core';
  return 'press';
}

export function getAnimationGuide(
  name: string,
  groupId?: string,
  explicitKind?: string,
): AnimationGuide {
  const kind =
    explicitKind && explicitKind in ANIMATION_GUIDES
      ? (explicitKind as AnimationKind)
      : inferAnimationKind(name, groupId);
  return ANIMATION_GUIDES[kind];
}

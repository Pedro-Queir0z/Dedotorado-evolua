import type { CardioModality, Exercise, MuscleGroup } from '@/domain/types';

/**
 * Catálogo base do aplicativo.
 * Grupos e exercícios padrão são copiados para o estado persistido na primeira
 * execução — assim o usuário pode adicionar, editar ou remover exercícios sem
 * perder a referência do catálogo original.
 */

export const DEFAULT_GROUPS: MuscleGroup[] = [
  {
    id: 'peito',
    name: 'Peito',
    description: 'Supinos, crucifixo e cruzamentos para o peitoral.',
    icon: 'weight-lifter',
    color: '#FF8F6B',
    order: 1,
  },
  {
    id: 'costas',
    name: 'Costas',
    description: 'Puxadas e remadas para amplitude e força dorsal.',
    icon: 'rowing',
    color: '#6BB8FF',
    order: 2,
  },
  {
    id: 'biceps',
    name: 'Bíceps',
    description: 'Roscas diretas, alternadas e variações.',
    icon: 'arm-flex',
    color: '#D4F56A',
    order: 3,
  },
  {
    id: 'triceps',
    name: 'Tríceps',
    description: 'Extensões e mergulhos para os braços.',
    icon: 'arm-flex-outline',
    color: '#B69CFF',
    order: 4,
  },
  {
    id: 'ombros',
    name: 'Ombros',
    description: 'Desenvolvimento, elevações e estabilidade.',
    icon: 'human-handsup',
    color: '#FFD166',
    order: 5,
  },
  {
    id: 'pernas',
    name: 'Pernas',
    description: 'Agachamentos, leg press e cadeiras.',
    icon: 'run-fast',
    color: '#4FD1C5',
    order: 6,
  },
  {
    id: 'gluteos',
    name: 'Glúteos',
    description: 'Hip thrust, abdução e exercícios de força.',
    icon: 'stairs-up',
    color: '#FF8FBF',
    order: 7,
  },
  {
    id: 'abdomen',
    name: 'Abdômen',
    description: 'Core forte para sustentar todos os treinos.',
    icon: 'gymnastics',
    color: '#9BE37A',
    order: 8,
  },
];

function exercise(id: string, groupId: string, name: string, equipment: string): Exercise {
  return {
    id,
    groupId,
    name,
    equipment,
    isCustom: false,
    createdAt: '2025-01-01T12:00:00.000Z',
  };
}

export const DEFAULT_EXERCISES: Exercise[] = [
  // Peito
  exercise('supino-reto-barra', 'peito', 'Supino reto com barra', 'Barra'),
  exercise('supino-inclinado-halteres', 'peito', 'Supino inclinado com halteres', 'Halteres'),
  exercise('supino-declinado', 'peito', 'Supino declinado', 'Barra'),
  exercise('crucifixo-maquina', 'peito', 'Crucifixo na máquina', 'Máquina'),
  exercise('crossover-polia', 'peito', 'Crossover na polia', 'Polia'),

  // Costas
  exercise('puxada-frontal', 'costas', 'Puxada frontal na polia', 'Polia'),
  exercise('remada-curvada-barra', 'costas', 'Remada curvada com barra', 'Barra'),
  exercise('remada-baixa', 'costas', 'Remada baixa na polia', 'Polia'),
  exercise('remada-unilateral', 'costas', 'Remada unilateral com halter', 'Halteres'),
  exercise('remada-cavalinho', 'costas', 'Remada cavalinho', 'Barra'),

  // Bíceps
  exercise('rosca-direta-barra', 'biceps', 'Rosca direta com barra', 'Barra'),
  exercise('rosca-alternada', 'biceps', 'Rosca alternada com halteres', 'Halteres'),
  exercise('rosca-martelo', 'biceps', 'Rosca martelo', 'Halteres'),
  exercise('rosca-scott', 'biceps', 'Rosca scott na barra W', 'Barra W'),

  // Tríceps
  exercise('triceps-corda', 'triceps', 'Tríceps na polia com corda', 'Polia'),
  exercise('triceps-testa', 'triceps', 'Tríceps testa com barra W', 'Barra W'),
  exercise('triceps-frances', 'triceps', 'Tríceps francês', 'Halteres'),
  exercise('triceps-banco', 'triceps', 'Tríceps no banco', 'Peso corporal'),

  // Ombros
  exercise('desenvolvimento-halteres', 'ombros', 'Desenvolvimento com halteres', 'Halteres'),
  exercise('elevacao-lateral', 'ombros', 'Elevação lateral', 'Halteres'),
  exercise('elevacao-frontal', 'ombros', 'Elevação frontal', 'Halteres'),
  exercise('face-pull', 'ombros', 'Face pull', 'Polia'),

  // Pernas
  exercise('agachamento-livre', 'pernas', 'Agachamento livre', 'Barra'),
  exercise('leg-press', 'pernas', 'Leg press 45°', 'Máquina'),
  exercise('cadeira-extensora', 'pernas', 'Cadeira extensora', 'Máquina'),
  exercise('cadeira-flexora', 'pernas', 'Cadeira flexora', 'Máquina'),
  exercise('afundo', 'pernas', 'Afundo com halteres', 'Halteres'),
  exercise('panturrilha-pe', 'pernas', 'Panturrilha em pé', 'Máquina'),

  // Glúteos
  exercise('hip-thrust', 'gluteos', 'Hip thrust com barra', 'Barra'),
  exercise('abducao-maquina', 'gluteos', 'Abdução na máquina', 'Máquina'),
  exercise('coice-polia', 'gluteos', 'Coice na polia', 'Polia'),

  // Abdômen
  exercise('abdominal-supra', 'abdomen', 'Abdominal supra', 'Peso corporal'),
  exercise('abdominal-polia', 'abdomen', 'Abdominal na polia alta', 'Polia'),
  exercise('elevacao-pernas', 'abdomen', 'Elevação de pernas', 'Peso corporal'),
  exercise('abdominal-bicicleta', 'abdomen', 'Abdominal bicicleta', 'Peso corporal'),
];

export const CARDIO_MODALITIES: CardioModality[] = [
  {
    id: 'bicicleta',
    name: 'Bicicleta',
    description: 'Ergométrica, spinning ou bike',
    icon: 'bike',
    color: '#FF8A5B',
    order: 1,
  },
  {
    id: 'esteira',
    name: 'Esteira',
    description: 'Corrida ou caminhada',
    icon: 'run-fast',
    color: '#FFD166',
    order: 2,
  },
  {
    id: 'eliptico',
    name: 'Elíptico',
    description: 'Baixo impacto, ritmo constante',
    icon: 'run',
    color: '#6BB8FF',
    order: 3,
  },
  {
    id: 'remo',
    name: 'Remo',
    description: 'Remo ergômetro',
    icon: 'rowing',
    color: '#B69CFF',
    order: 4,
  },
];

export const EQUIPMENT_SUGGESTIONS = ['Barra', 'Halteres', 'Máquina', 'Polia', 'Peso corporal', 'Barra W'];

export const WEEKLY_GOAL_OPTIONS = [2, 3, 4, 5, 6];

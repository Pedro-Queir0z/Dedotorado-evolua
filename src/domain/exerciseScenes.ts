import type { AnimationKind } from './exerciseAnimation';

export interface Pt {
  x: number;
  y: number;
}

export interface ScenePose {
  head: Pt;
  shoulder: Pt;
  elbow: Pt;
  wrist: Pt;
  hip: Pt;
  knee: Pt;
  ankle: Pt;
  shoulder2?: Pt;
  elbow2?: Pt;
  wrist2?: Pt;
  knee2?: Pt;
  ankle2?: Pt;
}

export type SceneEquipment =
  | 'barbell'
  | 'wbar'
  | 'dumbbell'
  | 'cable-high'
  | 'cable-low'
  | 'cable-rope'
  | 'pec-deck'
  | 'leg-press'
  | 'extension'
  | 'curl-machine'
  | 'abduction'
  | 'bodyweight'
  | 'ankle-strap';

export interface ExerciseScene {
  equipment: SceneEquipment;
  bench?: 'flat' | 'incline' | 'decline' | 'scott' | 'dip';
  tower?: 'high' | 'low';
  step?: boolean;
  mat?: boolean;
  bilateral?: boolean;
  start: ScenePose;
  peak: ScenePose;
  guideKind: AnimationKind;
}

/** Cria uma pose a partir de coordenadas nomeadas, simplificando as cenas. */
function pose(
  head: [number, number],
  shoulder: [number, number],
  elbow: [number, number],
  wrist: [number, number],
  hip: [number, number],
  knee: [number, number],
  ankle: [number, number],
  extra: Partial<Record<'shoulder2' | 'elbow2' | 'wrist2' | 'knee2' | 'ankle2', [number, number]>> = {},
): ScenePose {
  const pt = ([x, y]: [number, number]): Pt => ({ x, y });
  return {
    head: pt(head),
    shoulder: pt(shoulder),
    elbow: pt(elbow),
    wrist: pt(wrist),
    hip: pt(hip),
    knee: pt(knee),
    ankle: pt(ankle),
    ...Object.fromEntries(Object.entries(extra).map(([key, value]) => [key, pt(value as [number, number])])),
  } as ScenePose;
}

const STANDING_LEGS: [number, number][] = [[146, 190], [176, 190]];
const FRONT_LEGS: [number, number][] = [[132, 190], [168, 190]];

/**
 * 35 cenas específicas, uma por exercício do catálogo padrão.
 * Cada cena define postura, equipamento, pontos articulares iniciais e de pico.
 */
export const EXERCISE_SCENES: Record<string, ExerciseScene> = {
  // ---------------- PEITO ----------------
  'supino-reto-barra': {
    equipment: 'barbell', bench: 'flat', guideKind: 'press',
    start: pose([52, 136], [84, 132], [110, 152], [112, 128], [170, 140], [198, 160], [198, 188]),
    peak: pose([52, 136], [84, 132], [110, 98], [112, 66], [170, 140], [198, 160], [198, 188]),
  },
  'supino-inclinado-halteres': {
    equipment: 'dumbbell', bench: 'incline', guideKind: 'press',
    start: pose([58, 118], [88, 118], [112, 140], [114, 118], [172, 148], [198, 164], [198, 188]),
    peak: pose([58, 118], [88, 118], [110, 90], [112, 58], [172, 148], [198, 164], [198, 188]),
  },
  'supino-declinado': {
    equipment: 'barbell', bench: 'decline', guideKind: 'press',
    start: pose([50, 152], [82, 146], [108, 164], [110, 142], [172, 128], [198, 150], [198, 188]),
    peak: pose([50, 152], [82, 146], [108, 112], [110, 82], [172, 128], [198, 150], [198, 188]),
  },
  'crucifixo-maquina': {
    equipment: 'pec-deck', bench: 'flat', guideKind: 'press',
    start: pose([108, 78], [130, 100], [86, 118], [58, 116], [142, 150], [116, 176], [116, 190], {
      shoulder2: [170, 100], elbow2: [214, 118], wrist2: [242, 116], knee2: [168, 176], ankle2: [168, 190],
    }),
    peak: pose([108, 78], [130, 100], [138, 128], [150, 108], [142, 150], [116, 176], [116, 190], {
      shoulder2: [170, 100], elbow2: [162, 128], wrist2: [150, 108], knee2: [168, 176], ankle2: [168, 190],
    }),
  },
  'crossover-polia': {
    equipment: 'cable-high', tower: 'high', guideKind: 'press',
    start: pose([150, 62], [150, 84], [112, 96], [84, 86], [150, 132], [128, 164], [116, 190], {
      shoulder2: [150, 84], elbow2: [188, 96], wrist2: [216, 86], knee2: [172, 164], ankle2: [184, 190],
    }),
    peak: pose([150, 62], [150, 84], [126, 128], [146, 148], [150, 132], [128, 164], [116, 190], {
      shoulder2: [150, 84], elbow2: [174, 128], wrist2: [154, 148], knee2: [172, 164], ankle2: [184, 190],
    }),
  },

  // ---------------- COSTAS ----------------
  'puxada-frontal': {
    equipment: 'cable-high', tower: 'high', guideKind: 'pull',
    start: pose([150, 88], [150, 108], [112, 82], [104, 50], [150, 152], [130, 178], [130, 190], {
      shoulder2: [150, 108], elbow2: [188, 82], wrist2: [196, 50], knee2: [170, 178], ankle2: [170, 190],
    }),
    peak: pose([150, 88], [150, 108], [116, 128], [118, 98], [150, 152], [130, 178], [130, 190], {
      shoulder2: [150, 108], elbow2: [184, 128], wrist2: [182, 98], knee2: [170, 178], ankle2: [170, 190],
    }),
  },
  'remada-curvada-barra': {
    equipment: 'barbell', guideKind: 'pull',
    start: pose([136, 96], [144, 114], [132, 148], [130, 178], [160, 132], [148, 164], [144, 190], {
      shoulder2: [144, 114], elbow2: [164, 148], wrist2: [172, 178], knee2: [176, 164], ankle2: [180, 190],
    }),
    peak: pose([136, 96], [144, 114], [124, 138], [148, 130], [160, 132], [148, 164], [144, 190], {
      shoulder2: [144, 114], elbow2: [170, 138], wrist2: [156, 130], knee2: [176, 164], ankle2: [180, 190],
    }),
  },
  'remada-baixa': {
    equipment: 'cable-low', tower: 'low', guideKind: 'pull',
    start: pose([142, 76], [144, 98], [132, 128], [126, 158], [144, 144], [112, 172], [112, 190], {
      shoulder2: [144, 98], elbow2: [164, 128], wrist2: [174, 158], knee2: [178, 172], ankle2: [178, 190],
    }),
    peak: pose([142, 76], [144, 98], [126, 128], [148, 142], [144, 144], [112, 172], [112, 190], {
      shoulder2: [144, 98], elbow2: [166, 128], wrist2: [156, 142], knee2: [178, 172], ankle2: [178, 190],
    }),
  },
  'remada-unilateral': {
    equipment: 'dumbbell', bench: 'flat', guideKind: 'pull',
    start: pose([112, 104], [128, 116], [130, 150], [128, 182], [168, 120], [178, 158], [178, 190]),
    peak: pose([112, 104], [128, 116], [122, 138], [146, 118], [168, 120], [178, 158], [178, 190]),
  },
  'remada-cavalinho': {
    equipment: 'barbell', bench: 'incline', guideKind: 'pull',
    start: pose([92, 108], [114, 116], [116, 148], [114, 180], [172, 124], [172, 162], [172, 190], {
      shoulder2: [114, 116], elbow2: [140, 148], wrist2: [150, 180],
    }),
    peak: pose([92, 108], [114, 116], [110, 138], [140, 126], [172, 124], [172, 162], [172, 190], {
      shoulder2: [114, 116], elbow2: [146, 138], wrist2: [152, 126],
    }),
  },

  // ---------------- BÍCEPS ----------------
  'rosca-direta-barra': {
    equipment: 'barbell', guideKind: 'curl',
    start: pose([158, 54], [156, 80], [148, 122], [148, 166], [156, 134], [162, 166], [162, 190], {
      shoulder2: [156, 80], elbow2: [162, 122], wrist2: [162, 166],
    }),
    peak: pose([158, 54], [156, 80], [148, 122], [184, 92], [156, 134], [162, 166], [162, 190], {
      shoulder2: [156, 80], elbow2: [162, 122], wrist2: [196, 92],
    }),
  },
  'rosca-alternada': {
    equipment: 'dumbbell', guideKind: 'curl',
    start: pose([158, 54], [156, 80], [148, 122], [148, 166], [156, 134], [162, 166], [162, 190], {
      shoulder2: [156, 80], elbow2: [166, 122], wrist2: [168, 166],
    }),
    peak: pose([158, 54], [156, 80], [148, 122], [184, 92], [156, 134], [162, 166], [162, 190], {
      shoulder2: [156, 80], elbow2: [166, 122], wrist2: [168, 166], // braço direito permanece estendido
    }),
  },
  'rosca-martelo': {
    equipment: 'dumbbell', guideKind: 'curl',
    start: pose([154, 54], [152, 80], [134, 122], [134, 166], [152, 134], [160, 166], [160, 190], {
      shoulder2: [152, 80], elbow2: [170, 122], wrist2: [170, 166],
    }),
    peak: pose([154, 54], [152, 80], [134, 122], [160, 94], [152, 134], [160, 166], [160, 190], {
      shoulder2: [152, 80], elbow2: [170, 122], wrist2: [194, 94],
    }),
  },
  'rosca-scott': {
    equipment: 'wbar', bench: 'scott', guideKind: 'curl',
    start: pose([100, 84], [114, 96], [116, 130], [116, 166], [152, 144], [174, 170], [174, 190]),
    peak: pose([100, 84], [114, 96], [116, 130], [154, 104], [152, 144], [174, 170], [174, 190]),
  },

  // ---------------- TRÍCEPS ----------------
  'triceps-corda': {
    equipment: 'cable-rope', tower: 'high', guideKind: 'triceps',
    start: pose([146, 54], [144, 80], [140, 120], [172, 98], [146, 134], [150, 166], [150, 190]),
    peak: pose([146, 54], [144, 80], [140, 120], [142, 170], [146, 134], [150, 166], [150, 190]),
  },
  'triceps-testa': {
    equipment: 'wbar', bench: 'flat', guideKind: 'triceps',
    start: pose([52, 136], [84, 132], [82, 96], [84, 64], [170, 140], [198, 160], [198, 188]),
    peak: pose([52, 136], [84, 132], [94, 88], [126, 72], [170, 140], [198, 160], [198, 188]),
  },
  'triceps-frances': {
    equipment: 'dumbbell', guideKind: 'triceps',
    start: pose([156, 54], [154, 80], [154, 52], [154, 28], [154, 134], [160, 166], [160, 190]),
    peak: pose([156, 54], [154, 80], [172, 60], [172, 34], [154, 134], [160, 166], [160, 190]),
  },
  'triceps-banco': {
    equipment: 'bodyweight', bench: 'dip', guideKind: 'triceps',
    start: pose([112, 72], [118, 96], [118, 136], [118, 168], [132, 142], [132, 176], [132, 190]),
    peak: pose([112, 108], [118, 132], [118, 160], [118, 186], [132, 176], [132, 186], [132, 190]),
  },

  // ---------------- OMBROS ----------------
  'desenvolvimento-halteres': {
    equipment: 'dumbbell', bench: 'flat', guideKind: 'press',
    start: pose([150, 74], [150, 96], [122, 96], [118, 66], [150, 140], [124, 170], [124, 190], {
      shoulder2: [150, 96], elbow2: [178, 96], wrist2: [182, 66], knee2: [176, 170], ankle2: [176, 190],
    }),
    peak: pose([150, 74], [150, 96], [130, 62], [130, 30], [150, 140], [124, 170], [124, 190], {
      shoulder2: [150, 96], elbow2: [170, 62], wrist2: [170, 30], knee2: [176, 170], ankle2: [176, 190],
    }),
  },
  'elevacao-lateral': {
    equipment: 'dumbbell', guideKind: 'raise',
    start: pose([150, 50], [150, 74], [124, 112], [118, 148], [150, 134], [138, 166], [138, 190], {
      shoulder2: [150, 74], elbow2: [176, 112], wrist2: [182, 148], knee2: [162, 166], ankle2: [162, 190],
    }),
    peak: pose([150, 50], [150, 74], [106, 86], [74, 78], [150, 134], [138, 166], [138, 190], {
      shoulder2: [150, 74], elbow2: [194, 86], wrist2: [226, 78], knee2: [162, 166], ankle2: [162, 190],
    }),
  },
  'elevacao-frontal': {
    equipment: 'dumbbell', guideKind: 'raise',
    start: pose([166, 52], [162, 78], [158, 118], [158, 156], [162, 134], [168, 166], [168, 190]),
    peak: pose([166, 52], [162, 78], [184, 94], [214, 80], [162, 134], [168, 166], [168, 190]),
  },
  'face-pull': {
    equipment: 'cable-rope', tower: 'high', guideKind: 'pull',
    start: pose([150, 78], [150, 100], [114, 92], [90, 56], [150, 138], [132, 170], [132, 190], {
      shoulder2: [150, 100], elbow2: [186, 92], wrist2: [210, 56], knee2: [168, 170], ankle2: [168, 190],
    }),
    peak: pose([150, 78], [150, 100], [110, 108], [140, 82], [150, 138], [132, 170], [132, 190], {
      shoulder2: [150, 100], elbow2: [190, 108], wrist2: [160, 82], knee2: [168, 170], ankle2: [168, 190],
    }),
  },

  // ---------------- PERNAS ----------------
  'agachamento-livre': {
    equipment: 'barbell', guideKind: 'squat',
    start: pose([164, 48], [146, 72], [120, 96], [118, 72], [148, 118], [146, 155], [146, 190], {
      knee2: [172, 155], ankle2: [172, 190],
    }),
    peak: pose([172, 82], [154, 106], [128, 122], [126, 98], [170, 148], [122, 158], [146, 190], {
      knee2: [166, 160], ankle2: [172, 190],
    }),
  },
  'leg-press': {
    equipment: 'leg-press', guideKind: 'squat',
    start: pose([68, 92], [96, 114], [74, 136], [62, 148], [132, 138], [202, 96], [226, 60], {
      knee2: [206, 110], ankle2: [232, 74],
    }),
    peak: pose([68, 92], [96, 114], [74, 136], [62, 148], [132, 138], [162, 168], [162, 190], {
      knee2: [186, 168], ankle2: [186, 190],
    }),
  },
  'cadeira-extensora': {
    equipment: 'extension', guideKind: 'raise',
    start: pose([96, 76], [110, 96], [88, 118], [82, 146], [134, 126], [184, 156], [184, 184]),
    peak: pose([96, 76], [110, 96], [88, 118], [82, 146], [134, 126], [206, 122], [232, 112]),
  },
  'cadeira-flexora': {
    equipment: 'curl-machine', guideKind: 'curl',
    start: pose([86, 146], [110, 146], [92, 158], [86, 176], [146, 148], [202, 148], [232, 148]),
    peak: pose([86, 146], [110, 146], [92, 158], [86, 176], [146, 148], [204, 118], [178, 112]),
  },
  'afundo': {
    equipment: 'dumbbell', guideKind: 'squat',
    start: pose([154, 52], [152, 76], [146, 116], [146, 150], [152, 132], [150, 164], [150, 190], {
      shoulder2: [152, 76], elbow2: [158, 116], wrist2: [158, 150], knee2: [198, 160], ankle2: [212, 190],
    }),
    peak: pose([154, 86], [152, 110], [146, 144], [146, 174], [152, 166], [118, 174], [116, 190], {
      shoulder2: [152, 110], elbow2: [158, 144], wrist2: [158, 174], knee2: [198, 166], ankle2: [212, 190],
    }),
  },
  'panturrilha-pe': {
    equipment: 'bodyweight', step: true, guideKind: 'raise',
    start: pose([156, 50], [154, 76], [140, 112], [138, 146], [154, 134], [158, 166], [158, 178], {
      shoulder2: [154, 76], elbow2: [168, 112], wrist2: [170, 146], knee2: [164, 166], ankle2: [164, 178],
    }),
    peak: pose([150, 40], [148, 66], [134, 102], [132, 136], [148, 124], [152, 156], [158, 158], {
      shoulder2: [148, 66], elbow2: [162, 102], wrist2: [164, 136], knee2: [158, 156], ankle2: [164, 158],
    }),
  },

  // ---------------- GLÚTEOS ----------------
  'hip-thrust': {
    equipment: 'barbell', bench: 'flat', guideKind: 'hip',
    start: pose([70, 112], [92, 124], [78, 136], [70, 142], [152, 160], [186, 155], [186, 190]),
    peak: pose([70, 112], [92, 124], [78, 136], [70, 142], [166, 112], [186, 155], [186, 190]),
  },
  'abducao-maquina': {
    equipment: 'abduction', guideKind: 'raise',
    start: pose([150, 56], [150, 80], [128, 108], [122, 132], [150, 130], [132, 154], [114, 166], {
      knee2: [168, 154], ankle2: [186, 166],
    }),
    peak: pose([150, 56], [150, 80], [128, 108], [122, 132], [150, 130], [96, 148], [72, 160], {
      knee2: [204, 148], ankle2: [228, 160],
    }),
  },
  'coice-polia': {
    equipment: 'ankle-strap', tower: 'low', guideKind: 'hip',
    start: pose([92, 64], [98, 88], [124, 108], [148, 126], [100, 128], [104, 160], [104, 190], {
      shoulder2: [98, 88], elbow2: [76, 112], wrist2: [60, 132], knee2: [140, 160], ankle2: [146, 188],
    }),
    peak: pose([92, 64], [98, 88], [124, 108], [148, 126], [100, 128], [104, 160], [104, 190], {
      shoulder2: [98, 88], elbow2: [76, 112], wrist2: [60, 132], knee2: [144, 136], ankle2: [184, 114],
    }),
  },

  // ---------------- ABDÔMEN ----------------
  'abdominal-supra': {
    equipment: 'bodyweight', mat: true, guideKind: 'core',
    start: pose([62, 162], [88, 166], [66, 178], [58, 158], [174, 168], [140, 140], [114, 178]),
    peak: pose([94, 124], [114, 140], [88, 146], [94, 120], [174, 168], [140, 140], [114, 178]),
  },
  'abdominal-polia': {
    equipment: 'cable-high', tower: 'high', guideKind: 'core',
    start: pose([150, 92], [150, 112], [122, 96], [112, 62], [150, 152], [128, 174], [128, 190], {
      shoulder2: [150, 112], elbow2: [178, 96], wrist2: [188, 62], knee2: [172, 174], ankle2: [172, 190],
    }),
    peak: pose([148, 122], [148, 142], [124, 132], [112, 100], [150, 152], [128, 174], [128, 190], {
      shoulder2: [148, 142], elbow2: [172, 132], wrist2: [184, 100], knee2: [172, 174], ankle2: [172, 190],
    }),
  },
  'elevacao-pernas': {
    equipment: 'bodyweight', bench: 'flat', guideKind: 'core',
    start: pose([66, 100], [88, 116], [66, 126], [58, 108], [148, 122], [184, 148], [184, 186]),
    peak: pose([66, 100], [88, 116], [66, 126], [58, 108], [148, 122], [206, 88], [228, 66]),
  },
  'abdominal-bicicleta': {
    equipment: 'bodyweight', mat: true, guideKind: 'core',
    start: pose([68, 158], [94, 164], [74, 174], [98, 152], [174, 168], [136, 138], [108, 172], {
      knee2: [150, 146], ankle2: [192, 174],
    }),
    peak: pose([102, 124], [124, 142], [104, 146], [118, 118], [174, 168], [116, 128], [86, 144], {
      knee2: [156, 156], ankle2: [196, 178],
    }),
  },
};

/** Interpola duas poses em um quadro t (0..1). */
export function interpolatePose(a: ScenePose, b: ScenePose, t: number): ScenePose {
  const mix = (p1: Pt | undefined, p2: Pt | undefined): Pt | undefined =>
    p1 && p2 ? { x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t } : p1;
  return {
    head: mix(a.head, b.head)!,
    shoulder: mix(a.shoulder, b.shoulder)!,
    elbow: mix(a.elbow, b.elbow)!,
    wrist: mix(a.wrist, b.wrist)!,
    hip: mix(a.hip, b.hip)!,
    knee: mix(a.knee, b.knee)!,
    ankle: mix(a.ankle, b.ankle)!,
    shoulder2: mix(a.shoulder2, b.shoulder2),
    elbow2: mix(a.elbow2, b.elbow2),
    wrist2: mix(a.wrist2, b.wrist2),
    knee2: mix(a.knee2, b.knee2),
    ankle2: mix(a.ankle2, b.ankle2),
  };
}

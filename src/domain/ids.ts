let counter = 0;

/** Gera ids únicos e legíveis, sem depender de APIs nativas de criptografia. */
export function makeId(prefix: string): string {
  counter = (counter + 1) % 1_679_616;
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 7);
  const seq = counter.toString(36).padStart(4, '0');
  return `${prefix}_${time}${seq}${random}`;
}

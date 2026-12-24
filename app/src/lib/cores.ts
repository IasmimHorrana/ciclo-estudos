import { corDe } from '@/dominio/ciclo'

/**
 * Cor da matéria para usar na tela: a da PALETA, suavizada pelo tema atual
 * (`--materia-puro` e `--materia-mistura`, em index.css; no padrão, a cor sai igual).
 */
export const corDaMateria = (cores: Record<string, number>, nome: string) =>
  `color-mix(in oklab, ${corDe(cores, nome)} var(--materia-puro), var(--materia-mistura))`

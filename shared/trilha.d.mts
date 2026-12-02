export type ProvaTrilha = { id: string; nome: string; detalhe: string; data: string; site: string };
export type AreaTrilha = { id: string; nome: string; cor: string; materia: string; temas: string[] };
export const PROVAS: ProvaTrilha[];
export const AREAS_TRILHA: AreaTrilha[];
export const DIA_MS: number;
export function diasAte(dataIso: string, agora?: number): number;
export function chaveTema(areaId: string, tema: string): string;
export function progressoTrilha(feitos: string[]): { areas: Array<{ id: string; ok: number; total: number; percentual: number }>; ok: number; total: number; percentual: number };
export function sugestoesDaSemana(feitos: string[], quantos?: number): Array<{ area: string; nome: string; tema: string }>;

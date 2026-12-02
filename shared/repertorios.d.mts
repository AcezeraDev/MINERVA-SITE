export const EIXOS_REPERTORIO: string[];
export const TIPOS_REPERTORIO: string[];
export type Repertorio = { id: string; eixos: string[]; tipo: string; titulo: string; texto: string; uso: string };
export const REPERTORIOS: Repertorio[];
export function eixoDoBanco(eixo: string): string;
export function buscarRepertorios(filtro?: { eixo?: string; tipo?: string; busca?: string }): Repertorio[];
export type EvolucaoCompetencia = { id: number; serie: number[]; primeira: number; ultima: number; variacao: number; media: number; travada: boolean };
export function evolucaoCompetencias(notasPorRedacao: number[][]): { total: number; competencias: EvolucaoCompetencia[]; maisFraca?: number; resumo: string };

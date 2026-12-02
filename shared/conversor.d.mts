export type Unidade = { id: string; nome: string; simbolo: string; fator?: number };
export type Grandeza = { id: string; nome: string; unidades: Unidade[]; dica?: string };
export const GRANDEZAS: Grandeza[];
export function converter(grandezaId: string, valor: number, de: string, para: string): number;
export type Constante = { id: string; nome: string; simbolo: string; valor: number; unidade: string; nota?: string };
export const CONSTANTES: Constante[];

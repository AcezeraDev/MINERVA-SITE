export type Variavel = { id: string; nome: string; unidade: string };
export type Formula = { id: string; nome: string; materia: "Matemática" | "Física" | "Química"; assunto: string; equacao: string; vars: Variavel[]; resolve: Record<string, string>; dica?: string };
export const FORMULAS: Formula[];
export const MATERIAS_FORMULAS: string[];
export function buscarFormulas(busca?: string, materia?: string): Formula[];
export type ResultadoFormula =
  | { ok: true; valor: number; texto: string; passos: string[] }
  | { ok: false; erro: string; falta?: string };
export function resolverFormula(formula: Formula, alvo: string, valores: Record<string, string>): ResultadoFormula;

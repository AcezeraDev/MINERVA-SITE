import { createContext } from "react";

/*
 * O que o resto do site precisa saber dos blocos do chat sem carregar os
 * blocos: quais linguagens viram bloco, os contextos e os textos de "chegando".
 * Os componentes (Blocos, Estudo, Novos, Videos) vêm sob demanda, quando um
 * bloco aparece numa resposta (auditoria de 03/12/2026: eles somavam ~135 KB
 * na carga inicial).
 */

export const BLOCO_LANGS = new Set(["quiz", "linha-do-tempo", "linhadotempo", "timeline", "mapa", "map", "funcao", "função", "timer", "ditado"]);
export const ESTUDO_LANGS = new Set(["flashcards", "plano", "numeros", "números", "colunas", "texto", "avaliacao", "avaliação", "calculadora", "lista-imagens"]);
export const NOVOS_LANGS = new Set(["simulacao", "simulação", "laboratorio", "passos", "roteiro", "dois-jeitos", "correcao", "correção", "podcast", "slides"]);

/**
 * O que um bloco pode pedir ao chat principal: mandar uma mensagem nova,
 * salvar flashcards numa matéria ou levar um plano para a Agenda. Só o chat da
 * Mine fornece; na Sala de estudo os botões que dependem disso não aparecem.
 */
export type BlocoAcoes = {
  enviar?: (texto: string) => void;
  salvarFlashcards?: (baralho: { titulo: string; cartoes: { frente: string; verso: string }[] }) => void;
  levarParaAgenda?: (plano: { titulo: string; materia: string; dias: { titulo: string; texto: string; dia: number }[] }) => void;
  /** "Entendi melhor esse" do bloco dois-jeitos: vai para a ficha do aluno. */
  anotarPreferencia?: (preferencia: string) => void;
  /** Erro de quiz no chat: entra no caderno de erros da aba Provas. */
  registrarErro?: (erro: { assunto: string; pergunta: string; opcoes: string[]; correta: number; marcada: number }) => void;
};
export const BlocoAcoesContext = createContext<BlocoAcoes | null>(null);

export const QuizResultadoContext = createContext<((r: { titulo: string; acertos: number; total: number }) => void) | null>(null);

/** Foto que o estudante mandou junto da pergunta, para o bloco de correção. */
export const AnexoDaPerguntaContext = createContext<string | undefined>(undefined);

export const NOMES_NOVOS_CHEGANDO: Record<string, string> = {
  simulacao: "Montando o laboratório…",
  passos: "Separando os passos…",
  roteiro: "Montando o roteiro…",
  "dois-jeitos": "Escrevendo dois jeitos…",
  correcao: "Marcando sua foto…",
  podcast: "Gravando o podcast…",
  slides: "Montando os slides…",
};

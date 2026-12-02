export type XpStatKey =
  | "subjects"
  | "materials"
  | "studied"
  | "tasksDone"
  | "focus"
  | "provas"
  | "games"
  | "gameXp"
  | "idiomas"
  | "idiomaXp"
  | "redacoes"
  | "redacaoXp"
  | "propostas"
  | "atividades"
  | "atividadeXp"
  | "labs"
  | "labXp"
  | "codigos"
  | "codigoXp"
  | "leituras"
  | "leituraXp"
  | "duelos"
  | "dueloXp"
  | "videos"
  | "videoXp"
  | "mineMessages"
  | "cardReviews"
  | "mastered"
  | "drawings"
  | "streakDays";

export type XpStats = Record<XpStatKey, number>;

export type AchievementRule = {
  id: string;
  title: string;
  text: string;
  xp: number;
  target: number;
  stat: XpStatKey;
};

/** As coleções de uma única conta. Campos ausentes contam como lista vazia. */
export type XpScope = {
  subjects?: Array<{ createdAt: number }>;
  materials?: Array<{ createdAt: number; studied?: boolean; studiedAt?: number }>;
  tasks?: Array<{ done?: boolean; doneAt?: number }>;
  chats?: Array<{ role: string; createdAt: number }>;
  sessions?: Array<{ kind: string; createdAt: number; xpEarned?: number }>;
  flashcards?: Array<{ reps?: number; level?: number; lastReviewedAt?: number }>;
};

export const dayMs: number;
export const xpPerAction: Record<
  "subject" | "material" | "studied" | "taskDone" | "focus" | "prova" | "game" | "mineMessage" | "cardReview" | "drawing" | "idioma",
  number
>;
export const drawingsPerDay: number;
export const idiomaPerfectBonus: number;
export const redacaoXpMax: number;
export const redacoesPorDia: number;
export const atividadeXpMax: number;
export const atividadesPorDia: number;
export function redacaoXp(total: number): number;
export const redacaoPropostaXpMax: number;
export function redacaoPropostaXp(total: number): number;
export const labXpMax: number;
export const codigoXpMax: number;
export const codigosPorDia: number;
export function codigoXp(nivel: string, dicas?: number): number;
export const labPorDia: number;
export const leituraXpMax: number;
export const leiturasPorDia: number;
export const dueloXpMax: number;
export const duelosPorDia: number;
export const videoXpMax: number;
export const videosPorDia: number;
export function labXp(): number;
export function leituraXp(acertos: number): number;
export function videoXp(acertos: number): number;
export function dueloXp(resultado: "vitoria" | "empate" | "derrota"): number;
export function atividadeXp(acertos: number): number;
export const xpActions: Array<[string, number]>;
export const levelTitles: ReadonlyArray<{ level: number; title: string }>;
export const achievementList: ReadonlyArray<AchievementRule>;

export function startOfDay(timestamp: number): number;
export function streakDays(sessions: Array<{ createdAt: number }>, now?: number): number;
export function gamificationStats(scope: XpScope, now?: number): XpStats;
export function unlockedAchievements(stats: XpStats): AchievementRule[];
export function totalXp(stats: XpStats): number;
export function levelFromXp(xp: number): { level: number; levelXp: number; levelNeed: number; title: string };
export function xpSince(scope: XpScope, since: number): number;
export function rankingWindows(now?: number): { day: number; week: number };
export function gameXpFromCorrectAnswers(correctAnswers: number): number;
export function lessonXp(correct: number, total: number): number;

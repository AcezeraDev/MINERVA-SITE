/**
 * Regras de XP, conquistas e níveis.
 *
 * Fonte única: a tela Progresso (src/main.tsx) e o ranking calculado no
 * servidor (data-server.mjs) importam daqui. Se cada lado tivesse a sua cópia
 * da fórmula, o XP que o amigo vê no ranking divergiria do XP que o dono da
 * conta vê no próprio perfil — e um placar em que os números não batem não
 * serve para nada.
 *
 * Arquivo em JavaScript de propósito: o navegador passa pelo Vite e o servidor
 * o carrega direto como ESM de Node. Os tipos vivem ao lado, em xp.d.mts.
 */

export const dayMs = 86400000;

/** Quanto vale cada ação. Mexer aqui muda o app inteiro de uma vez. */
export const xpPerAction = {
  subject: 15,
  material: 10,
  studied: 15,
  taskDone: 20,
  focus: 25,
  prova: 30,
  game: 5,
  mineMessage: 3,
  cardReview: 5,
  drawing: 15,
  idioma: 4,
};

/**
 * Redação e atividade: o XP vem da nota, com teto por envio e por dia. O
 * servidor recalcula com estes tetos em vez de confiar no `xpEarned` cru,
 * para uma sessão adulterada não disparar no ranking.
 */
export const redacaoXpMax = 40;
export const redacoesPorDia = 3;
/**
 * Proposta pronta (nov/2026): coletânea completa no estilo da prova, com textos
 * motivadores. Vale mais que um tema livre, mas só na PRIMEIRA entrega de cada
 * proposta; reescrever a mesma volta ao teto comum.
 */
export const redacaoPropostaXpMax = 70;
export const atividadeXpMax = 40;
export const atividadesPorDia = 5;

/**
 * Laboratório, Leitura e Duelo (nov/2026): mesmo esquema da redação, XP com
 * teto por sessão e por dia, recalculado aqui em vez de confiar no cliente.
 */
export const labXpMax = 10;
export const labPorDia = 6;
export const leituraXpMax = 30;
export const leiturasPorDia = 4;
export const dueloXpMax = 30;
export const duelosPorDia = 6;
export const videoXpMax = 25;
export const videosPorDia = 4;
/** Oficina de Código (dez/2026): desafio resolvido pela primeira vez, pelo nível. */
export const codigoXpMax = 25;
export const codigosPorDia = 8;

/** Desafio da Oficina de Código: 10 (iniciante), 18 (intermediário) ou 25 (avançado); menos 3 por dica usada, mínimo 5. */
export function codigoXp(nivel, dicas = 0) {
  const base = nivel === "avancado" ? 25 : nivel === "intermediario" ? 18 : 10;
  return Math.max(5, Math.min(codigoXpMax, base - Math.max(0, Math.floor(Number(dicas) || 0)) * 3));
}

/** Desafio do Laboratório cumprido: 10 XP fixos. */
export function labXp() {
  return labXpMax;
}

/** 10 XP por ler até o fim e 4 por pergunta de interpretação certa. */
export function leituraXp(acertos) {
  return Math.min(leituraXpMax, 10 + Math.max(0, Math.floor(Number(acertos) || 0)) * 4);
}

/** 10 XP por concluir o estudo ativo da videoaula e 5 por questão certa no quiz. */
export function videoXp(acertos) {
  return Math.min(videoXpMax, 10 + Math.max(0, Math.floor(Number(acertos) || 0)) * 5);
}

/** 10 XP por jogar o duelo até o fim, mais 20 pela vitória ou 10 pelo empate. */
export function dueloXp(resultado) {
  const bonus = resultado === "vitoria" ? 20 : resultado === "empate" ? 10 : 0;
  return Math.min(dueloXpMax, 10 + bonus);
}

/** 10 XP por entregar a redação e até 30 pela nota (0 a 1000). */
export function redacaoXp(total) {
  const nota = Math.max(0, Math.min(1000, Number(total) || 0));
  return Math.min(redacaoXpMax, 10 + Math.round((nota / 1000) * 30));
}

/** Proposta pronta: 20 XP por entregar e até 50 pela nota. */
export function redacaoPropostaXp(total) {
  const nota = Math.max(0, Math.min(1000, Number(total) || 0));
  return Math.min(redacaoPropostaXpMax, 20 + Math.round((nota / 1000) * 50));
}

/** Teto de cada redação: proposta pronta só vale mais na primeira entrega. */
function redacaoMax(sessions) {
  const primeiras = new Set();
  const vistas = new Set();
  for (const item of [...sessions].filter((entry) => entry?.kind === "Redação").sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0))) {
    if (!item.propostaId || vistas.has(item.propostaId)) continue;
    vistas.add(item.propostaId);
    primeiras.add(item);
  }
  return (item) => (primeiras.has(item) ? redacaoPropostaXpMax : redacaoXpMax);
}

/** 10 XP por finalizar a atividade e 5 por questão certa, até o teto. */
export function atividadeXp(acertos) {
  return Math.min(atividadeXpMax, 10 + Math.max(0, Math.floor(Number(acertos) || 0)) * 5);
}

/** Bônus de quem fecha uma lição de idioma sem errar nada. */
export const idiomaPerfectBonus = 10;

/**
 * Desenhos do Ateliê que valem XP por dia. O resto ainda é guardado, só não
 * rende: pintar é pausa boa, mas não pode virar o jeito mais rápido de subir
 * no ranking de um site de estudos.
 */
export const drawingsPerDay = 5;

/** A mesma tabela em forma de lista, para a tela "Como ganhar XP". */
export const xpActions = [
  ["Criar uma matéria", xpPerAction.subject],
  ["Adicionar um conteúdo", xpPerAction.material],
  ["Marcar conteúdo como estudado", xpPerAction.studied],
  ["Concluir uma tarefa", xpPerAction.taskDone],
  ["Completar uma sessão de foco", xpPerAction.focus],
  ["Concluir um simulado", xpPerAction.prova],
  ["Acertar uma pergunta nos jogos", xpPerAction.game],
  ["Conversar com a Mine", xpPerAction.mineMessage],
  ["Revisar um flashcard", xpPerAction.cardReview],
  ["Acertar um exercício na aba Idiomas", xpPerAction.idioma],
  ["Fechar uma lição de idioma sem errar (bônus)", idiomaPerfectBonus],
  [`Guardar um desenho pintado no Ateliê (até ${drawingsPerDay} por dia)`, xpPerAction.drawing],
  [`Entregar uma redação corrigida (pela nota, até ${redacoesPorDia} por dia)`, redacaoXpMax],
  ["Entregar uma proposta pronta de redação pela primeira vez (pela nota)", redacaoPropostaXpMax],
  [`Finalizar uma atividade (pelos acertos, até ${atividadesPorDia} por dia)`, atividadeXpMax],
  [`Cumprir um desafio do Laboratório (até ${labPorDia} por dia)`, labXpMax],
  [`Terminar uma leitura e responder as perguntas (até ${leiturasPorDia} por dia)`, leituraXpMax],
  [`Vencer um duelo (até ${duelosPorDia} duelos por dia)`, dueloXpMax],
  [`Estudar uma videoaula e responder o quiz (até ${videosPorDia} por dia)`, videoXpMax],
  [`Resolver um desafio da Oficina de Código (pelo nível, até ${codigosPorDia} por dia)`, codigoXpMax],
];

export const levelTitles = [
  { level: 1, title: "Iniciante" },
  { level: 3, title: "Aprendiz" },
  { level: 5, title: "Estudante dedicado" },
  { level: 8, title: "Explorador do saber" },
  { level: 12, title: "Veterano de provas" },
  { level: 16, title: "Mestre do foco" },
  { level: 22, title: "Sábio da Minerva" },
  { level: 30, title: "Lenda da Minerva" },
];

/**
 * Conquistas. `stat` diz qual número de `gamificationStats` conta para ela —
 * é o que permite avaliar a lista inteira sem um `if` por conquista. O ícone
 * fica no frontend, porque o servidor não desenha nada.
 */
export const achievementList = [
  { id: "subject-1", title: "Primeira matéria", text: "Crie sua primeira matéria.", xp: 20, target: 1, stat: "subjects" },
  { id: "subject-5", title: "Colecionador", text: "Tenha 5 matérias criadas.", xp: 40, target: 5, stat: "subjects" },
  { id: "material-1", title: "Primeiro conteúdo", text: "Adicione um conteúdo de estudo.", xp: 20, target: 1, stat: "materials" },
  { id: "material-15", title: "Biblioteca viva", text: "Reúna 15 conteúdos.", xp: 60, target: 15, stat: "materials" },
  { id: "studied-1", title: "Primeiro estudo", text: "Marque um conteúdo como estudado.", xp: 20, target: 1, stat: "studied" },
  { id: "studied-10", title: "Devorador de conteúdo", text: "Estude 10 conteúdos.", xp: 60, target: 10, stat: "studied" },
  { id: "task-1", title: "Missão cumprida", text: "Conclua sua primeira tarefa.", xp: 20, target: 1, stat: "tasksDone" },
  { id: "task-20", title: "Agenda em dia", text: "Conclua 20 tarefas.", xp: 80, target: 20, stat: "tasksDone" },
  { id: "focus-1", title: "Primeiro foco", text: "Complete uma sessão de foco.", xp: 20, target: 1, stat: "focus" },
  { id: "focus-10", title: "Foco de aço", text: "Complete 10 sessões de foco.", xp: 60, target: 10, stat: "focus" },
  { id: "focus-25", title: "Maratonista", text: "Complete 25 sessões de foco.", xp: 100, target: 25, stat: "focus" },
  { id: "mine-1", title: "Oi, Mine!", text: "Converse com a Mine pela primeira vez.", xp: 20, target: 1, stat: "mineMessages" },
  { id: "mine-30", title: "Melhores amigas", text: "Envie 30 mensagens para a Mine.", xp: 60, target: 30, stat: "mineMessages" },
  { id: "prova-1", title: "Modo prova ativado", text: "Conclua um simulado.", xp: 30, target: 1, stat: "provas" },
  { id: "prova-5", title: "Gabaritando", text: "Conclua 5 simulados.", xp: 80, target: 5, stat: "provas" },
  { id: "cards-10", title: "Revisor", text: "Revise flashcards 10 vezes.", xp: 40, target: 10, stat: "cardReviews" },
  { id: "cards-100", title: "Memória de elefante", text: "Revise flashcards 100 vezes.", xp: 100, target: 100, stat: "cardReviews" },
  { id: "card-master-1", title: "Cartão dominado", text: "Domine um flashcard até o nível máximo.", xp: 40, target: 1, stat: "mastered" },
  { id: "streak-3", title: "Ritmo constante", text: "Estude 3 dias seguidos.", xp: 40, target: 3, stat: "streakDays" },
  { id: "streak-7", title: "Semana perfeita", text: "Estude 7 dias seguidos.", xp: 100, target: 7, stat: "streakDays" },
  { id: "games-5", title: "Jogador de plantão", text: "Termine 5 partidas nos jogos da Mine.", xp: 40, target: 5, stat: "games" },
  { id: "games-25", title: "Veterano da arena", text: "Termine 25 partidas nos jogos da Mine.", xp: 80, target: 25, stat: "games" },
  { id: "idioma-1", title: "Hello, world!", text: "Termine sua primeira lição na aba Idiomas.", xp: 20, target: 1, stat: "idiomas" },
  { id: "idioma-12", title: "Passaporte carimbado", text: "Termine 12 lições de idioma.", xp: 80, target: 12, stat: "idiomas" },
  { id: "arte-1", title: "Primeira obra", text: "Guarde seu primeiro desenho pintado no Ateliê.", xp: 20, target: 1, stat: "drawings" },
  { id: "redacao-1", title: "Primeira redação", text: "Entregue sua primeira redação para a Mine corrigir.", xp: 20, target: 1, stat: "redacoes" },
  { id: "redacao-10", title: "Caneta afiada", text: "Entregue 10 redações.", xp: 80, target: 10, stat: "redacoes" },
  { id: "proposta-3", title: "Coletânea lida", text: "Entregue 3 propostas prontas de redação.", xp: 50, target: 3, stat: "propostas" },
  { id: "proposta-all", title: "Mural completo", text: "Entregue todas as propostas prontas de redação.", xp: 150, target: 10, stat: "propostas" },
  { id: "atividade-1", title: "Tarefa entregue", text: "Finalize sua primeira atividade.", xp: 20, target: 1, stat: "atividades" },
  { id: "atividade-15", title: "Aluno exemplar", text: "Finalize 15 atividades.", xp: 80, target: 15, stat: "atividades" },
  { id: "lab-1", title: "Cientista de jaleco", text: "Cumpra um desafio do Laboratório.", xp: 20, target: 1, stat: "labs" },
  { id: "lab-12", title: "Prêmio de ciências", text: "Cumpra 12 desafios do Laboratório.", xp: 80, target: 12, stat: "labs" },
  { id: "leitura-1", title: "Leitor atento", text: "Termine sua primeira leitura com a Mine.", xp: 20, target: 1, stat: "leituras" },
  { id: "leitura-10", title: "Rato de biblioteca", text: "Termine 10 leituras.", xp: 80, target: 10, stat: "leituras" },
  { id: "duelo-1", title: "Primeiro duelo", text: "Jogue um duelo até o fim.", xp: 20, target: 1, stat: "duelos" },
  { id: "duelo-10", title: "Duelista", text: "Jogue 10 duelos.", xp: 80, target: 10, stat: "duelos" },
  { id: "video-1", title: "Primeira videoaula", text: "Estude uma videoaula e responda o quiz da Mine.", xp: 20, target: 1, stat: "videos" },
  { id: "video-10", title: "Sala de projeção", text: "Conclua o estudo de 10 videoaulas.", xp: 80, target: 10, stat: "videos" },
  { id: "arte-10", title: "Artista da Minerva", text: "Guarde 10 desenhos pintados no Ateliê.", xp: 60, target: 10, stat: "drawings" },
];

export function startOfDay(timestamp) {
  const date = new Date(Number(timestamp) || 0);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** Dias seguidos com pelo menos uma sessão registrada, contando de hoje para trás. */
export function streakDays(sessions, now = Date.now()) {
  const days = new Set((sessions || []).map((item) => startOfDay(item.createdAt)));
  let total = 0;
  let cursor = startOfDay(now);
  while (days.has(cursor)) {
    total += 1;
    cursor -= dayMs;
  }
  return total;
}

function list(value) {
  return Array.isArray(value) ? value : [];
}

/** Desenhos do Ateliê que contam, respeitando o teto diário. */
function countedDrawings(sessions, since = 0) {
  const perDay = new Map();
  for (const item of sessions) {
    if (item?.kind !== "Arte" || !(Number(item.createdAt) >= since)) continue;
    const day = startOfDay(item.createdAt);
    perDay.set(day, (perDay.get(day) || 0) + 1);
  }
  let total = 0;
  for (const count of perDay.values()) total += Math.min(drawingsPerDay, count);
  return total;
}

/** Soma o XP de um tipo de sessão respeitando o teto por envio e por dia. */
function cappedKindXp(sessions, kind, maxEach, perDay, since = 0) {
  const byDay = new Map();
  for (const item of sessions) {
    if (item?.kind !== kind || !(Number(item.createdAt) >= since)) continue;
    const day = startOfDay(item.createdAt);
    const list = byDay.get(day) || [];
    const max = typeof maxEach === "function" ? maxEach(item) : maxEach;
    list.push(Math.max(0, Math.min(max, Math.floor(Number(item.xpEarned) || 0))));
    byDay.set(day, list);
  }
  let total = 0;
  for (const values of byDay.values()) {
    total += values.sort((a, b) => b - a).slice(0, perDay).reduce((sum, value) => sum + value, 0);
  }
  return total;
}

/**
 * `scope` são as coleções já filtradas para uma única conta.
 * O servidor filtra por userId antes de chamar; o frontend já recebe assim.
 */
export function gamificationStats(scope, now = Date.now()) {
  const sessions = list(scope?.sessions);
  const flashcards = list(scope?.flashcards);
  return {
    subjects: list(scope?.subjects).length,
    materials: list(scope?.materials).length,
    studied: list(scope?.materials).filter((item) => item.studied).length,
    tasksDone: list(scope?.tasks).filter((item) => item.done).length,
    focus: sessions.filter((item) => item.kind === "Foco").length,
    provas: sessions.filter((item) => item.kind === "Prova").length,
    games: sessions.filter((item) => item.kind === "Games").length,
    gameXp: sessions
      .filter((item) => item.kind === "Games")
      .reduce((sum, item) => sum + Math.max(0, Math.floor(Number(item.xpEarned) || 0)), 0),
    idiomas: sessions.filter((item) => item.kind === "Idiomas").length,
    idiomaXp: sessions
      .filter((item) => item.kind === "Idiomas")
      .reduce((sum, item) => sum + Math.max(0, Math.floor(Number(item.xpEarned) || 0)), 0),
    redacoes: sessions.filter((item) => item.kind === "Redação").length,
    redacaoXp: cappedKindXp(sessions, "Redação", redacaoMax(sessions), redacoesPorDia),
    propostas: new Set(sessions.filter((item) => item.kind === "Redação" && item.propostaId).map((item) => item.propostaId)).size,
    atividades: sessions.filter((item) => item.kind === "Atividade").length,
    atividadeXp: cappedKindXp(sessions, "Atividade", atividadeXpMax, atividadesPorDia),
    labs: sessions.filter((item) => item.kind === "Laboratório").length,
    labXp: cappedKindXp(sessions, "Laboratório", labXpMax, labPorDia),
    leituras: sessions.filter((item) => item.kind === "Leitura").length,
    leituraXp: cappedKindXp(sessions, "Leitura", leituraXpMax, leiturasPorDia),
    duelos: sessions.filter((item) => item.kind === "Duelo").length,
    dueloXp: cappedKindXp(sessions, "Duelo", dueloXpMax, duelosPorDia),
    videos: sessions.filter((item) => item.kind === "Videoaula").length,
    videoXp: cappedKindXp(sessions, "Videoaula", videoXpMax, videosPorDia),
    codigos: sessions.filter((item) => item.kind === "Código").length,
    codigoXp: cappedKindXp(sessions, "Código", codigoXpMax, codigosPorDia),
    mineMessages: list(scope?.chats).filter((item) => item.role === "user").length,
    cardReviews: flashcards.reduce((sum, card) => sum + (Number(card.reps) || 0), 0),
    mastered: flashcards.filter((card) => (Number(card.level) || 0) >= 4).length,
    drawings: countedDrawings(sessions),
    streakDays: streakDays(sessions, now),
  };
}

export function unlockedAchievements(stats) {
  return achievementList.filter((item) => (Number(stats?.[item.stat]) || 0) >= item.target);
}

export function totalXp(stats) {
  const base =
    stats.subjects * xpPerAction.subject +
    stats.materials * xpPerAction.material +
    stats.studied * xpPerAction.studied +
    stats.tasksDone * xpPerAction.taskDone +
    stats.focus * xpPerAction.focus +
    stats.provas * xpPerAction.prova +
    (Number(stats.gameXp) || 0) +
    (Number(stats.idiomaXp) || 0) +
    (Number(stats.redacaoXp) || 0) +
    (Number(stats.atividadeXp) || 0) +
    (Number(stats.labXp) || 0) +
    (Number(stats.leituraXp) || 0) +
    (Number(stats.dueloXp) || 0) +
    (Number(stats.videoXp) || 0) +
    (Number(stats.codigoXp) || 0) +
    stats.mineMessages * xpPerAction.mineMessage +
    stats.cardReviews * xpPerAction.cardReview +
    (Number(stats.drawings) || 0) * xpPerAction.drawing;
  return base + unlockedAchievements(stats).reduce((sum, item) => sum + item.xp, 0);
}

export function levelFromXp(xp) {
  let level = 1;
  let remaining = Math.max(0, Number(xp) || 0);
  let need = 100;
  while (remaining >= need && level < 60) {
    remaining -= need;
    level += 1;
    need = 100 + (level - 1) * 50;
  }
  const title = [...levelTitles].reverse().find((item) => level >= item.level)?.title || levelTitles[0].title;
  return { level, levelXp: remaining, levelNeed: need, title };
}

/**
 * XP conquistado a partir de um instante — é o que o ranking mostra por dia e
 * por semana.
 *
 * Só entra o que tem data própria. Conquistas ficam de fora de propósito:
 * elas são um bônus acumulado pela conta inteira, e jogá-las na janela faria
 * um dia comum render centenas de XP de uma vez. Revisão de flashcard conta
 * pela última revisão de cada cartão, que é o que o registro guarda.
 */
export function xpSince(scope, since) {
  const from = Number(since) || 0;
  const after = (value) => Number(value) > 0 && Number(value) >= from;
  const materials = list(scope?.materials);
  const sessions = list(scope?.sessions);
  return (
    list(scope?.subjects).filter((item) => after(item.createdAt)).length * xpPerAction.subject +
    materials.filter((item) => after(item.createdAt)).length * xpPerAction.material +
    materials.filter((item) => item.studied && after(item.studiedAt)).length * xpPerAction.studied +
    list(scope?.tasks).filter((item) => item.done && after(item.doneAt)).length * xpPerAction.taskDone +
    sessions.filter((item) => item.kind === "Foco" && after(item.createdAt)).length * xpPerAction.focus +
    sessions.filter((item) => item.kind === "Prova" && after(item.createdAt)).length * xpPerAction.prova +
    sessions
      .filter((item) => item.kind === "Games" && after(item.createdAt))
      .reduce((sum, item) => sum + Math.max(0, Math.floor(Number(item.xpEarned) || 0)), 0) +
    sessions
      .filter((item) => item.kind === "Idiomas" && after(item.createdAt))
      .reduce((sum, item) => sum + Math.max(0, Math.floor(Number(item.xpEarned) || 0)), 0) +
    cappedKindXp(sessions, "Redação", redacaoMax(sessions), redacoesPorDia, from) +
    cappedKindXp(sessions, "Atividade", atividadeXpMax, atividadesPorDia, from) +
    cappedKindXp(sessions, "Laboratório", labXpMax, labPorDia, from) +
    cappedKindXp(sessions, "Leitura", leituraXpMax, leiturasPorDia, from) +
    cappedKindXp(sessions, "Duelo", dueloXpMax, duelosPorDia, from) +
    cappedKindXp(sessions, "Videoaula", videoXpMax, videosPorDia, from) +
    cappedKindXp(sessions, "Código", codigoXpMax, codigosPorDia, from) +
    list(scope?.chats).filter((item) => item.role === "user" && after(item.createdAt)).length * xpPerAction.mineMessage +
    list(scope?.flashcards).filter((item) => after(item.lastReviewedAt)).length * xpPerAction.cardReview +
    countedDrawings(sessions, from) * xpPerAction.drawing
  );
}

/** Jogos premiam apenas respostas corretas; concluir ou errar não rende XP. */
export function gameXpFromCorrectAnswers(correctAnswers) {
  return Math.max(0, Math.floor(Number(correctAnswers) || 0)) * xpPerAction.game;
}

/**
 * Lição de idioma: só acerto rende, como nos jogos, mais um bônus pequeno
 * para a lição perfeita. O teto protege o ranking de uma sessão adulterada.
 */
export function lessonXp(correct, total) {
  const right = Math.max(0, Math.floor(Number(correct) || 0));
  const count = Math.max(0, Math.floor(Number(total) || 0));
  const bonus = count > 0 && right >= count ? idiomaPerfectBonus : 0;
  return Math.min(60, right * xpPerAction.idioma + bonus);
}

/** Começo do dia de hoje e dos últimos 7 dias — os dois recortes do ranking. */
export function rankingWindows(now = Date.now()) {
  const day = startOfDay(now);
  return { day, week: day - 6 * dayMs };
}

/**
 * Simulado ENEM cronometrado (aba Provas, dez/2026).
 *
 * As questões são oficiais (api.enem.dev via /api/enem com `simulado: true`).
 * Aqui ficam as partes sem tela: virar questão do ENEM em questão da prova da
 * Mine (para o caderno de erros) e o diagnóstico do fim.
 */

export const AREAS_SIMULADO = {
  matematica: "Matemática",
  "ciencias-natureza": "Ciências da Natureza",
  "ciencias-humanas": "Ciências Humanas",
  linguagens: "Linguagens",
};

export const TAMANHOS_SIMULADO = [15, 30];

/** Ritmo do ENEM: 90 questões em 5h30 no 2º dia ≈ 3 min 40 s; usamos 3 min como meta de treino. */
export const RITMO_ENEM_SEGUNDOS = 180;

const LETRAS = ["A", "B", "C", "D", "E"];

/** Texto do enem.dev sem as figuras em markdown (elas viram <img> na tela, não no caderno). */
export function semFiguras(texto) {
  return String(texto || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "[figura]").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Questão do ENEM → QuizQuestion do caderno de erros.
 * O enunciado junta texto-base e comando; a explicação traz o gabarito e a fonte.
 */
export function enemParaQuiz(questao) {
  const alternativas = Array.isArray(questao?.alternativas) ? questao.alternativas : [];
  const correta = Math.max(0, LETRAS.indexOf(String(questao?.gabarito || "").toUpperCase()));
  const base = semFiguras(questao?.texto_base);
  const comando = String(questao?.comando || "").trim();
  const enunciado = [base.length > 900 ? `${base.slice(0, 900)}…` : base, comando].filter(Boolean).join("\n\n");
  return {
    question: `${questao?.fonte ? `(${questao.fonte}) ` : ""}${enunciado}`.trim(),
    options: alternativas.map((alt) => String(alt?.texto || (alt?.imagem ? "[alternativa em imagem]" : "")).trim()),
    correct: correta,
    explanation: `Gabarito oficial: ${LETRAS[correta]}.${questao?.fonte ? ` Fonte: ${questao.fonte}.` : ""}`,
  };
}

export function letraDe(indice) {
  return LETRAS[indice] || "?";
}

/**
 * Diagnóstico do simulado.
 * @param {Array<{ area: string; gabarito: string }>} questoes
 * @param {Array<string | null>} respostas letra marcada (ou null)
 * @param {number[]} tempos segundos gastos em cada questão
 */
export function diagnosticoSimulado(questoes, respostas, tempos) {
  const porArea = {};
  let acertos = 0;
  const itens = questoes.map((questao, indice) => {
    const marcada = respostas[indice] ?? null;
    const certa = marcada !== null && marcada === questao.gabarito;
    if (certa) acertos += 1;
    const area = questao.area || "matematica";
    porArea[area] ||= { area, nome: AREAS_SIMULADO[area] || area, acertos: 0, total: 0, tempo: 0 };
    porArea[area].total += 1;
    porArea[area].tempo += tempos[indice] || 0;
    if (certa) porArea[area].acertos += 1;
    return { indice, marcada, certa, tempo: tempos[indice] || 0 };
  });
  const total = questoes.length;
  const tempoTotal = tempos.reduce((soma, t) => soma + (t || 0), 0);
  const emBranco = itens.filter((item) => item.marcada === null).length;
  const areas = Object.values(porArea).map((a) => ({ ...a, percentual: a.total ? Math.round((a.acertos / a.total) * 100) : 0, mediaTempo: a.total ? Math.round(a.tempo / a.total) : 0 }));
  const lentas = [...itens].sort((a, b) => b.tempo - a.tempo).slice(0, 3).filter((item) => item.tempo > 0);
  const media = total ? Math.round(tempoTotal / total) : 0;
  const ritmo = media === 0 ? "sem-tempo" : media <= RITMO_ENEM_SEGUNDOS ? "no-ritmo" : media <= RITMO_ENEM_SEGUNDOS * 1.35 ? "um-pouco-lento" : "lento";
  const pior = [...areas].sort((a, b) => a.percentual - b.percentual)[0];
  const melhor = [...areas].sort((a, b) => b.percentual - a.percentual)[0];
  const dicas = [];
  if (emBranco) dicas.push(`Você deixou ${emBranco} em branco. No ENEM não há desconto por erro: sempre marque alguma.`);
  if (ritmo === "lento" || ritmo === "um-pouco-lento") dicas.push(`Sua média foi ${formatarDuracao(media)} por questão; a meta é ${formatarDuracao(RITMO_ENEM_SEGUNDOS)}. Pule as longas e volte no fim.`);
  if (areas.length > 1 && pior && melhor && pior.area !== melhor.area) dicas.push(`${pior.nome} foi a área mais fraca (${pior.percentual}%). Ela é a prioridade da semana.`);
  if (acertos === total && total) dicas.push("Gabaritou! Tente o de 30 questões ou outra área.");
  return { acertos, total, percentual: total ? Math.round((acertos / total) * 100) : 0, tempoTotal, media, ritmo, emBranco, areas, lentas, itens, dicas };
}

export function formatarDuracao(segundos) {
  const s = Math.max(0, Math.round(segundos || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h) return `${h}h${String(m).padStart(2, "0")}`;
  return `${m}min${String(r).padStart(2, "0")}s`;
}

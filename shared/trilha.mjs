/**
 * Trilha ENEM & Provão Paulista (#/trilha, dez/2026).
 *
 * As datas vêm como ESTIMATIVA (o padrão dos últimos anos) e o aluno corrige
 * com a data do edital; a tela sempre avisa isso. Os temas são os que mais
 * aparecem nas provas, por área, para o aluno marcar o que já estudou.
 */

export const PROVAS = [
  { id: "enem", nome: "ENEM", detalhe: "1º dia (Linguagens, Humanas e Redação)", data: "2027-11-07", site: "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem" },
  { id: "enem2", nome: "ENEM", detalhe: "2º dia (Natureza e Matemática)", data: "2027-11-14", site: "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem" },
  { id: "provao", nome: "Provão Paulista", detalhe: "rede estadual de SP, 3ª série", data: "2027-10-24", site: "" },
  { id: "fuvest", nome: "FUVEST", detalhe: "1ª fase (USP)", data: "2027-11-28", site: "https://www.fuvest.br" },
  { id: "etec", nome: "Vestibulinho ETEC", detalhe: "ingresso no 1º semestre", data: "2026-12-13", site: "https://www.vestibulinhoetec.com.br" },
  { id: "fatec", nome: "Vestibular FATEC", detalhe: "ingresso no 1º semestre", data: "2026-12-06", site: "https://www.vestibularfatec.com.br" },
];

export const AREAS_TRILHA = [
  {
    id: "linguagens", nome: "Linguagens", cor: "#2563eb", materia: "Português",
    temas: ["Interpretação de texto", "Gêneros textuais", "Funções da linguagem", "Variação linguística", "Figuras de linguagem", "Modernismo brasileiro", "Romantismo e Realismo", "Arte contemporânea e vanguardas", "Inglês: leitura e interpretação", "Coesão e coerência"],
  },
  {
    id: "humanas", nome: "Ciências Humanas", cor: "#d97706", materia: "História",
    temas: ["Brasil Colônia e escravidão", "Era Vargas", "Ditadura militar", "Revolução Industrial", "Guerra Fria", "Cidadania e direitos humanos", "Urbanização brasileira", "Questões ambientais e clima", "Globalização e geopolítica", "Filosofia: ética e política"],
  },
  {
    id: "natureza", nome: "Ciências da Natureza", cor: "#059669", materia: "Biologia",
    temas: ["Ecologia e cadeias alimentares", "Genética e hereditariedade", "Fisiologia humana", "Citologia", "Estequiometria", "Funções inorgânicas", "Química orgânica", "Eletricidade e circuitos", "Cinemática e leis de Newton", "Ondas e óptica"],
  },
  {
    id: "matematica", nome: "Matemática", cor: "#7c3aed", materia: "Matemática",
    temas: ["Porcentagem e juros", "Razão, proporção e escala", "Estatística: média, moda e mediana", "Leitura de gráficos e tabelas", "Funções do 1º e 2º grau", "Geometria plana: áreas", "Geometria espacial: volumes", "Probabilidade", "Análise combinatória", "Trigonometria no triângulo"],
  },
];

export const DIA_MS = 86_400_000;

/** Dias inteiros até a data (meia-noite local), negativo se já passou. */
export function diasAte(dataIso, agora = Date.now()) {
  const [ano, mes, dia] = String(dataIso || "").split("-").map(Number);
  if (!ano || !mes || !dia) return NaN;
  const alvo = new Date(ano, mes - 1, dia).getTime();
  const hoje = new Date(agora);
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime();
  return Math.round((alvo - inicio) / DIA_MS);
}

/** Chave estável de um tema para o checklist. */
export function chaveTema(areaId, tema) {
  return `${areaId}:${String(tema).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

/** Percentual estudado por área e no total. */
export function progressoTrilha(feitos) {
  const marcados = new Set(Array.isArray(feitos) ? feitos : []);
  const areas = AREAS_TRILHA.map((area) => {
    const total = area.temas.length;
    const ok = area.temas.filter((tema) => marcados.has(chaveTema(area.id, tema))).length;
    return { id: area.id, ok, total, percentual: total ? Math.round((ok / total) * 100) : 0 };
  });
  const total = areas.reduce((s, a) => s + a.total, 0);
  const ok = areas.reduce((s, a) => s + a.ok, 0);
  return { areas, ok, total, percentual: total ? Math.round((ok / total) * 100) : 0 };
}

/** Temas que faltam, intercalando as áreas, para sugerir o estudo da semana. */
export function sugestoesDaSemana(feitos, quantos = 4) {
  const marcados = new Set(Array.isArray(feitos) ? feitos : []);
  const filas = AREAS_TRILHA.map((area) => area.temas.filter((tema) => !marcados.has(chaveTema(area.id, tema))).map((tema) => ({ area: area.id, nome: area.nome, tema })));
  const saida = [];
  for (let i = 0; saida.length < quantos && filas.some((fila) => fila.length > i); i += 1) {
    for (const fila of filas) if (fila[i] && saida.length < quantos) saida.push(fila[i]);
  }
  return saida;
}

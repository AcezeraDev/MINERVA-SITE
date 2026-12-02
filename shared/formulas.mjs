/**
 * Formulário vivo ("cola do bem") da aba Ferramentas.
 *
 * Cada fórmula traz a forma já isolada para cada letra que dá para descobrir
 * (`resolve`). Assim a conta sai exata (sem busca numérica) e o passo a passo
 * fica igual ao do caderno: fórmula isolada → valores no lugar → resultado.
 *
 * As letras das contas usam nomes simples porque passam pelo interpretador de
 * shared/calc.mjs (nada de "e", "pi" ou nomes de função como variável).
 */
import { evaluate, tidyNumber } from "./calc.mjs";

/** @typedef {{ id: string; nome: string; unidade: string }} Variavel */
/** @typedef {{ id: string; nome: string; materia: "Matemática" | "Física" | "Química"; assunto: string; equacao: string; vars: Variavel[]; resolve: Record<string, string>; dica?: string }} Formula */

/** @type {Formula[]} */
export const FORMULAS = [
  // ───────────── Física ─────────────
  {
    id: "vel-media", nome: "Velocidade média", materia: "Física", assunto: "Cinemática",
    equacao: "v = Δs / Δt",
    vars: [{ id: "v", nome: "velocidade", unidade: "m/s" }, { id: "ds", nome: "distância (Δs)", unidade: "m" }, { id: "dt", nome: "tempo (Δt)", unidade: "s" }],
    resolve: { v: "ds/dt", ds: "v*dt", dt: "ds/v" },
    dica: "Se a velocidade vier em km/h, divida por 3,6 para virar m/s.",
  },
  {
    id: "muv-vel", nome: "Função horária da velocidade (MUV)", materia: "Física", assunto: "Cinemática",
    equacao: "v = v₀ + a·t",
    vars: [{ id: "v", nome: "velocidade final", unidade: "m/s" }, { id: "v0", nome: "velocidade inicial", unidade: "m/s" }, { id: "a", nome: "aceleração", unidade: "m/s²" }, { id: "t", nome: "tempo", unidade: "s" }],
    resolve: { v: "v0+a*t", v0: "v-a*t", a: "(v-v0)/t", t: "(v-v0)/a" },
  },
  {
    id: "torricelli", nome: "Equação de Torricelli", materia: "Física", assunto: "Cinemática",
    equacao: "v² = v₀² + 2·a·Δs",
    vars: [{ id: "v", nome: "velocidade final", unidade: "m/s" }, { id: "v0", nome: "velocidade inicial", unidade: "m/s" }, { id: "a", nome: "aceleração", unidade: "m/s²" }, { id: "ds", nome: "distância (Δs)", unidade: "m" }],
    resolve: { v: "sqrt(v0^2+2*a*ds)", v0: "sqrt(v^2-2*a*ds)", a: "(v^2-v0^2)/(2*ds)", ds: "(v^2-v0^2)/(2*a)" },
    dica: "Torricelli é a saída quando o problema não fala do tempo.",
  },
  {
    id: "newton2", nome: "2ª Lei de Newton", materia: "Física", assunto: "Dinâmica",
    equacao: "F = m·a",
    vars: [{ id: "F", nome: "força resultante", unidade: "N" }, { id: "m", nome: "massa", unidade: "kg" }, { id: "a", nome: "aceleração", unidade: "m/s²" }],
    resolve: { F: "m*a", m: "F/a", a: "F/m" },
  },
  {
    id: "peso", nome: "Peso", materia: "Física", assunto: "Dinâmica",
    equacao: "P = m·g",
    vars: [{ id: "P", nome: "peso", unidade: "N" }, { id: "m", nome: "massa", unidade: "kg" }, { id: "g", nome: "gravidade", unidade: "m/s²" }],
    resolve: { P: "m*g", m: "P/g", g: "P/m" },
    dica: "Na Terra, use g = 10 m/s² (ou 9,8 se o enunciado pedir).",
  },
  {
    id: "ec", nome: "Energia cinética", materia: "Física", assunto: "Energia",
    equacao: "Ec = m·v² / 2",
    vars: [{ id: "Ec", nome: "energia cinética", unidade: "J" }, { id: "m", nome: "massa", unidade: "kg" }, { id: "v", nome: "velocidade", unidade: "m/s" }],
    resolve: { Ec: "m*v^2/2", m: "2*Ec/v^2", v: "sqrt(2*Ec/m)" },
  },
  {
    id: "ep", nome: "Energia potencial gravitacional", materia: "Física", assunto: "Energia",
    equacao: "Ep = m·g·h",
    vars: [{ id: "Ep", nome: "energia potencial", unidade: "J" }, { id: "m", nome: "massa", unidade: "kg" }, { id: "g", nome: "gravidade", unidade: "m/s²" }, { id: "h", nome: "altura", unidade: "m" }],
    resolve: { Ep: "m*g*h", m: "Ep/(g*h)", g: "Ep/(m*h)", h: "Ep/(m*g)" },
  },
  {
    id: "trabalho", nome: "Trabalho de uma força", materia: "Física", assunto: "Energia",
    equacao: "τ = F·d",
    vars: [{ id: "W", nome: "trabalho (τ)", unidade: "J" }, { id: "F", nome: "força", unidade: "N" }, { id: "d", nome: "deslocamento", unidade: "m" }],
    resolve: { W: "F*d", F: "W/d", d: "W/F" },
  },
  {
    id: "potencia", nome: "Potência média", materia: "Física", assunto: "Energia",
    equacao: "Pot = τ / Δt",
    vars: [{ id: "Pot", nome: "potência", unidade: "W" }, { id: "W", nome: "trabalho ou energia", unidade: "J" }, { id: "dt", nome: "tempo", unidade: "s" }],
    resolve: { Pot: "W/dt", W: "Pot*dt", dt: "W/Pot" },
  },
  {
    id: "densidade", nome: "Densidade", materia: "Física", assunto: "Hidrostática",
    equacao: "d = m / V",
    vars: [{ id: "d", nome: "densidade", unidade: "kg/m³" }, { id: "m", nome: "massa", unidade: "kg" }, { id: "V", nome: "volume", unidade: "m³" }],
    resolve: { d: "m/V", m: "d*V", V: "m/d" },
  },
  {
    id: "pressao", nome: "Pressão", materia: "Física", assunto: "Hidrostática",
    equacao: "p = F / A",
    vars: [{ id: "p", nome: "pressão", unidade: "Pa" }, { id: "F", nome: "força", unidade: "N" }, { id: "A", nome: "área", unidade: "m²" }],
    resolve: { p: "F/A", F: "p*A", A: "F/p" },
  },
  {
    id: "ohm", nome: "1ª Lei de Ohm", materia: "Física", assunto: "Eletricidade",
    equacao: "U = R·i",
    vars: [{ id: "U", nome: "tensão", unidade: "V" }, { id: "R", nome: "resistência", unidade: "Ω" }, { id: "i", nome: "corrente", unidade: "A" }],
    resolve: { U: "R*i", R: "U/i", i: "U/R" },
  },
  {
    id: "pot-eletrica", nome: "Potência elétrica", materia: "Física", assunto: "Eletricidade",
    equacao: "P = U·i",
    vars: [{ id: "P", nome: "potência", unidade: "W" }, { id: "U", nome: "tensão", unidade: "V" }, { id: "i", nome: "corrente", unidade: "A" }],
    resolve: { P: "U*i", U: "P/i", i: "P/U" },
  },
  {
    id: "consumo", nome: "Consumo de energia", materia: "Física", assunto: "Eletricidade",
    equacao: "E = P·Δt",
    vars: [{ id: "En", nome: "energia", unidade: "kWh" }, { id: "Pk", nome: "potência", unidade: "kW" }, { id: "horas", nome: "tempo", unidade: "h" }],
    resolve: { En: "Pk*horas", Pk: "En/horas", horas: "En/Pk" },
    dica: "Conta de luz: potência em kW vezes horas de uso dá kWh.",
  },
  {
    id: "ondulatoria", nome: "Equação fundamental da onda", materia: "Física", assunto: "Ondas",
    equacao: "v = λ·f",
    vars: [{ id: "v", nome: "velocidade", unidade: "m/s" }, { id: "lam", nome: "comprimento de onda (λ)", unidade: "m" }, { id: "f", nome: "frequência", unidade: "Hz" }],
    resolve: { v: "lam*f", lam: "v/f", f: "v/lam" },
  },
  {
    id: "calor-sensivel", nome: "Calor sensível", materia: "Física", assunto: "Termologia",
    equacao: "Q = m·c·ΔT",
    vars: [{ id: "Q", nome: "calor", unidade: "cal" }, { id: "m", nome: "massa", unidade: "g" }, { id: "c", nome: "calor específico", unidade: "cal/g·°C" }, { id: "dT", nome: "variação de temperatura", unidade: "°C" }],
    resolve: { Q: "m*c*dT", m: "Q/(c*dT)", c: "Q/(m*dT)", dT: "Q/(m*c)" },
    dica: "Água: c = 1 cal/g·°C. O famoso \"Que MaCeTe\".",
  },
  // ───────────── Química ─────────────
  {
    id: "mol", nome: "Número de mols", materia: "Química", assunto: "Estequiometria",
    equacao: "n = m / M",
    vars: [{ id: "n", nome: "quantidade", unidade: "mol" }, { id: "m", nome: "massa", unidade: "g" }, { id: "M", nome: "massa molar", unidade: "g/mol" }],
    resolve: { n: "m/M", m: "n*M", M: "m/n" },
    dica: "A massa molar sai da tabela periódica (aba ao lado).",
  },
  {
    id: "molaridade", nome: "Concentração em mol/L", materia: "Química", assunto: "Soluções",
    equacao: "C = n / V",
    vars: [{ id: "C", nome: "concentração", unidade: "mol/L" }, { id: "n", nome: "quantidade", unidade: "mol" }, { id: "V", nome: "volume", unidade: "L" }],
    resolve: { C: "n/V", n: "C*V", V: "n/C" },
  },
  {
    id: "conc-comum", nome: "Concentração comum", materia: "Química", assunto: "Soluções",
    equacao: "C = m / V",
    vars: [{ id: "C", nome: "concentração", unidade: "g/L" }, { id: "m", nome: "massa do soluto", unidade: "g" }, { id: "V", nome: "volume", unidade: "L" }],
    resolve: { C: "m/V", m: "C*V", V: "m/C" },
  },
  {
    id: "diluicao", nome: "Diluição", materia: "Química", assunto: "Soluções",
    equacao: "C₁·V₁ = C₂·V₂",
    vars: [{ id: "C1", nome: "concentração inicial", unidade: "mol/L" }, { id: "V1", nome: "volume inicial", unidade: "L" }, { id: "C2", nome: "concentração final", unidade: "mol/L" }, { id: "V2", nome: "volume final", unidade: "L" }],
    resolve: { C1: "C2*V2/V1", V1: "C2*V2/C1", C2: "C1*V1/V2", V2: "C1*V1/C2" },
  },
  {
    id: "clapeyron", nome: "Equação de Clapeyron", materia: "Química", assunto: "Gases",
    equacao: "P·V = n·R·T",
    vars: [{ id: "P", nome: "pressão", unidade: "atm" }, { id: "V", nome: "volume", unidade: "L" }, { id: "n", nome: "quantidade", unidade: "mol" }, { id: "R", nome: "constante dos gases", unidade: "atm·L/mol·K" }, { id: "T", nome: "temperatura", unidade: "K" }],
    resolve: { P: "n*R*T/V", V: "n*R*T/P", n: "P*V/(R*T)", R: "P*V/(n*T)", T: "P*V/(n*R)" },
    dica: "R = 0,082 atm·L/mol·K. Temperatura sempre em kelvin (°C + 273).",
  },
  {
    id: "ph", nome: "pH", materia: "Química", assunto: "Ácidos e bases",
    equacao: "pH = −log[H⁺]",
    vars: [{ id: "pH", nome: "pH", unidade: "" }, { id: "H", nome: "concentração de H⁺", unidade: "mol/L" }],
    resolve: { pH: "-log(H)", H: "10^(-pH)" },
    dica: "pH + pOH = 14 a 25 °C.",
  },
  // ───────────── Matemática ─────────────
  {
    id: "pitagoras", nome: "Teorema de Pitágoras", materia: "Matemática", assunto: "Geometria",
    equacao: "a² = b² + c²",
    vars: [{ id: "a", nome: "hipotenusa", unidade: "" }, { id: "b", nome: "cateto", unidade: "" }, { id: "c", nome: "outro cateto", unidade: "" }],
    resolve: { a: "sqrt(b^2+c^2)", b: "sqrt(a^2-c^2)", c: "sqrt(a^2-b^2)" },
  },
  {
    id: "area-circulo", nome: "Área do círculo", materia: "Matemática", assunto: "Geometria",
    equacao: "A = π·r²",
    vars: [{ id: "A", nome: "área", unidade: "" }, { id: "r", nome: "raio", unidade: "" }],
    resolve: { A: "pi*r^2", r: "sqrt(A/pi)" },
  },
  {
    id: "vol-cilindro", nome: "Volume do cilindro", materia: "Matemática", assunto: "Geometria espacial",
    equacao: "V = π·r²·h",
    vars: [{ id: "V", nome: "volume", unidade: "" }, { id: "r", nome: "raio da base", unidade: "" }, { id: "h", nome: "altura", unidade: "" }],
    resolve: { V: "pi*r^2*h", r: "sqrt(V/(pi*h))", h: "V/(pi*r^2)" },
  },
  {
    id: "delta", nome: "Discriminante (Δ) de Bhaskara", materia: "Matemática", assunto: "Funções",
    equacao: "Δ = b² − 4·a·c",
    vars: [{ id: "D", nome: "delta (Δ)", unidade: "" }, { id: "a", nome: "coeficiente a", unidade: "" }, { id: "b", nome: "coeficiente b", unidade: "" }, { id: "c", nome: "coeficiente c", unidade: "" }],
    resolve: { D: "b^2-4*a*c", c: "(b^2-D)/(4*a)", a: "(b^2-D)/(4*c)" },
    dica: "Δ > 0: duas raízes; Δ = 0: uma; Δ < 0: nenhuma real. Para ver a parábola, use a aba Gráficos.",
  },
  {
    id: "juros-simples", nome: "Juros simples", materia: "Matemática", assunto: "Matemática financeira",
    equacao: "J = C·i·t",
    vars: [{ id: "J", nome: "juros", unidade: "R$" }, { id: "C", nome: "capital", unidade: "R$" }, { id: "i", nome: "taxa (decimal)", unidade: "ao período" }, { id: "t", nome: "tempo", unidade: "períodos" }],
    resolve: { J: "C*i*t", C: "J/(i*t)", i: "J/(C*t)", t: "J/(C*i)" },
    dica: "Taxa em decimal: 5% = 0,05.",
  },
  {
    id: "juros-compostos", nome: "Juros compostos", materia: "Matemática", assunto: "Matemática financeira",
    equacao: "M = C·(1 + i)ᵗ",
    vars: [{ id: "M", nome: "montante", unidade: "R$" }, { id: "C", nome: "capital", unidade: "R$" }, { id: "i", nome: "taxa (decimal)", unidade: "ao período" }, { id: "t", nome: "tempo", unidade: "períodos" }],
    resolve: { M: "C*(1+i)^t", C: "M/(1+i)^t", i: "(M/C)^(1/t)-1", t: "ln(M/C)/ln(1+i)" },
  },
  {
    id: "pa", nome: "Termo geral da PA", materia: "Matemática", assunto: "Sequências",
    equacao: "aₙ = a₁ + (n − 1)·r",
    vars: [{ id: "an", nome: "termo aₙ", unidade: "" }, { id: "a1", nome: "primeiro termo", unidade: "" }, { id: "n", nome: "posição n", unidade: "" }, { id: "r", nome: "razão", unidade: "" }],
    resolve: { an: "a1+(n-1)*r", a1: "an-(n-1)*r", n: "(an-a1)/r+1", r: "(an-a1)/(n-1)" },
  },
  {
    id: "pg", nome: "Termo geral da PG", materia: "Matemática", assunto: "Sequências",
    equacao: "aₙ = a₁·qⁿ⁻¹",
    vars: [{ id: "an", nome: "termo aₙ", unidade: "" }, { id: "a1", nome: "primeiro termo", unidade: "" }, { id: "q", nome: "razão", unidade: "" }, { id: "n", nome: "posição n", unidade: "" }],
    resolve: { an: "a1*q^(n-1)", a1: "an/q^(n-1)", n: "ln(an/a1)/ln(q)+1" },
  },
  {
    id: "porcentagem", nome: "Porcentagem de um valor", materia: "Matemática", assunto: "Razão e proporção",
    equacao: "parte = (p / 100)·total",
    vars: [{ id: "parte", nome: "parte", unidade: "" }, { id: "pc", nome: "porcentagem", unidade: "%" }, { id: "total", nome: "total", unidade: "" }],
    resolve: { parte: "pc/100*total", pc: "parte/total*100", total: "parte/(pc/100)" },
  },
];

export const MATERIAS_FORMULAS = ["Matemática", "Física", "Química"];

function normalizar(texto) {
  return String(texto || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Busca por nome, assunto, matéria, fórmula ou nome das letras. */
export function buscarFormulas(busca = "", materia = "") {
  const termos = normalizar(busca).split(/\s+/).filter(Boolean);
  return FORMULAS.filter((formula) => {
    if (materia && formula.materia !== materia) return false;
    if (!termos.length) return true;
    const alvo = normalizar([formula.nome, formula.assunto, formula.materia, formula.equacao, ...formula.vars.map((v) => v.nome)].join(" "));
    return termos.every((termo) => alvo.includes(termo));
  });
}

function numeroBr(valor) {
  return tidyNumber(valor).replace(".", ",");
}

function lerNumero(texto) {
  const limpo = String(texto ?? "").trim().replace(/\s/g, "").replace(",", ".");
  if (!limpo) return NaN;
  try {
    return evaluate(limpo);
  } catch {
    return NaN;
  }
}

function legivel(expressao) {
  return expressao.replace(/\*/g, "·").replace(/sqrt/g, "√").replace(/\bpi\b/g, "π");
}

/**
 * Resolve a fórmula para a letra `alvo` com os valores digitados (texto,
 * aceita vírgula e contas como "3*10^8").
 * Devolve o resultado e os três passos do caderno, ou o erro em português.
 */
export function resolverFormula(formula, alvo, valores) {
  const expr = formula?.resolve?.[alvo];
  if (!expr) return { ok: false, erro: "Essa letra não dá para isolar aqui." };
  const escopo = {};
  for (const variavel of formula.vars) {
    if (variavel.id === alvo) continue;
    if (!new RegExp(`\\b${variavel.id}\\b`).test(expr)) continue;
    const numero = lerNumero(valores?.[variavel.id]);
    if (!Number.isFinite(numero)) return { ok: false, erro: `Falta o valor de ${variavel.nome}.`, falta: variavel.id };
    escopo[variavel.id] = numero;
  }
  let valor;
  try {
    valor = evaluate(expr, escopo);
  } catch (erro) {
    return { ok: false, erro: erro?.message || "Não consegui fazer essa conta." };
  }
  if (!Number.isFinite(valor)) return { ok: false, erro: "Deu uma conta impossível (divisão por zero ou raiz de negativo). Confira os valores." };
  const substituida = expr.replace(/[a-zA-Z_][a-zA-Z0-9_]*/g, (nome) => (nome in escopo ? `(${numeroBr(escopo[nome])})` : nome));
  const unidade = formula.vars.find((v) => v.id === alvo)?.unidade || "";
  return {
    ok: true,
    valor,
    texto: `${numeroBr(valor)}${unidade ? ` ${unidade}` : ""}`,
    passos: [`${alvo} = ${legivel(expr)}`, `${alvo} = ${legivel(substituida).replace(/\((-?[\d,e+]+)\)/g, (m, n) => (n.startsWith("-") ? m : n))}`, `${alvo} = ${numeroBr(valor)}${unidade ? ` ${unidade}` : ""}`],
  };
}

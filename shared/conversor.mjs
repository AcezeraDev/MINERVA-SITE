/**
 * Conversor de unidades e constantes da aba Ferramentas.
 *
 * Cada grandeza guarda o fator de cada unidade para a unidade-base (SI, ou a
 * mais usada na escola). Temperatura não é proporcional, então tem conversão
 * própria (passa por kelvin).
 */

/** @typedef {{ id: string; nome: string; simbolo: string; fator?: number }} Unidade */
/** @typedef {{ id: string; nome: string; unidades: Unidade[]; dica?: string }} Grandeza */

/** @type {Grandeza[]} */
export const GRANDEZAS = [
  {
    id: "comprimento", nome: "Comprimento",
    unidades: [
      { id: "km", nome: "quilômetro", simbolo: "km", fator: 1000 },
      { id: "m", nome: "metro", simbolo: "m", fator: 1 },
      { id: "cm", nome: "centímetro", simbolo: "cm", fator: 0.01 },
      { id: "mm", nome: "milímetro", simbolo: "mm", fator: 0.001 },
      { id: "um", nome: "micrômetro", simbolo: "µm", fator: 1e-6 },
      { id: "nm", nome: "nanômetro", simbolo: "nm", fator: 1e-9 },
      { id: "mi", nome: "milha", simbolo: "mi", fator: 1609.344 },
      { id: "pol", nome: "polegada", simbolo: "in", fator: 0.0254 },
      { id: "ano-luz", nome: "ano-luz", simbolo: "ano-luz", fator: 9.4607e15 },
    ],
  },
  {
    id: "massa", nome: "Massa",
    unidades: [
      { id: "t", nome: "tonelada", simbolo: "t", fator: 1000 },
      { id: "kg", nome: "quilograma", simbolo: "kg", fator: 1 },
      { id: "g", nome: "grama", simbolo: "g", fator: 0.001 },
      { id: "mg", nome: "miligrama", simbolo: "mg", fator: 1e-6 },
      { id: "lb", nome: "libra", simbolo: "lb", fator: 0.45359237 },
      { id: "u", nome: "unidade de massa atômica", simbolo: "u", fator: 1.66053907e-27 },
    ],
  },
  {
    id: "tempo", nome: "Tempo",
    unidades: [
      { id: "s", nome: "segundo", simbolo: "s", fator: 1 },
      { id: "ms", nome: "milissegundo", simbolo: "ms", fator: 0.001 },
      { id: "min", nome: "minuto", simbolo: "min", fator: 60 },
      { id: "h", nome: "hora", simbolo: "h", fator: 3600 },
      { id: "dia", nome: "dia", simbolo: "dia", fator: 86400 },
      { id: "ano", nome: "ano", simbolo: "ano", fator: 31557600 },
    ],
  },
  {
    id: "velocidade", nome: "Velocidade",
    dica: "km/h → m/s: divide por 3,6. m/s → km/h: multiplica por 3,6.",
    unidades: [
      { id: "m/s", nome: "metro por segundo", simbolo: "m/s", fator: 1 },
      { id: "km/h", nome: "quilômetro por hora", simbolo: "km/h", fator: 1 / 3.6 },
      { id: "mph", nome: "milha por hora", simbolo: "mph", fator: 0.44704 },
      { id: "no", nome: "nó", simbolo: "nó", fator: 0.514444 },
      { id: "c", nome: "velocidade da luz", simbolo: "c", fator: 299792458 },
    ],
  },
  {
    id: "temperatura", nome: "Temperatura",
    dica: "K = °C + 273 e °F = 1,8·°C + 32.",
    unidades: [
      { id: "C", nome: "grau Celsius", simbolo: "°C" },
      { id: "K", nome: "kelvin", simbolo: "K" },
      { id: "F", nome: "grau Fahrenheit", simbolo: "°F" },
    ],
  },
  {
    id: "energia", nome: "Energia",
    dica: "1 cal = 4,186 J. Nos rótulos, \"kcal\" é a caloria alimentar.",
    unidades: [
      { id: "J", nome: "joule", simbolo: "J", fator: 1 },
      { id: "kJ", nome: "quilojoule", simbolo: "kJ", fator: 1000 },
      { id: "cal", nome: "caloria", simbolo: "cal", fator: 4.186 },
      { id: "kcal", nome: "quilocaloria", simbolo: "kcal", fator: 4186 },
      { id: "Wh", nome: "watt-hora", simbolo: "Wh", fator: 3600 },
      { id: "kWh", nome: "quilowatt-hora", simbolo: "kWh", fator: 3.6e6 },
      { id: "eV", nome: "elétron-volt", simbolo: "eV", fator: 1.602176634e-19 },
    ],
  },
  {
    id: "pressao", nome: "Pressão",
    unidades: [
      { id: "Pa", nome: "pascal", simbolo: "Pa", fator: 1 },
      { id: "kPa", nome: "quilopascal", simbolo: "kPa", fator: 1000 },
      { id: "atm", nome: "atmosfera", simbolo: "atm", fator: 101325 },
      { id: "mmHg", nome: "milímetro de mercúrio", simbolo: "mmHg", fator: 133.322 },
      { id: "bar", nome: "bar", simbolo: "bar", fator: 100000 },
    ],
  },
  {
    id: "volume", nome: "Volume",
    dica: "1 dm³ = 1 L e 1 cm³ = 1 mL.",
    unidades: [
      { id: "m3", nome: "metro cúbico", simbolo: "m³", fator: 1 },
      { id: "L", nome: "litro", simbolo: "L", fator: 0.001 },
      { id: "mL", nome: "mililitro", simbolo: "mL", fator: 1e-6 },
      { id: "dm3", nome: "decímetro cúbico", simbolo: "dm³", fator: 0.001 },
      { id: "cm3", nome: "centímetro cúbico", simbolo: "cm³", fator: 1e-6 },
    ],
  },
  {
    id: "area", nome: "Área",
    unidades: [
      { id: "km2", nome: "quilômetro quadrado", simbolo: "km²", fator: 1e6 },
      { id: "ha", nome: "hectare", simbolo: "ha", fator: 1e4 },
      { id: "m2", nome: "metro quadrado", simbolo: "m²", fator: 1 },
      { id: "cm2", nome: "centímetro quadrado", simbolo: "cm²", fator: 1e-4 },
    ],
  },
  {
    id: "dados", nome: "Dados (informática)",
    unidades: [
      { id: "bit", nome: "bit", simbolo: "bit", fator: 0.125 },
      { id: "B", nome: "byte", simbolo: "B", fator: 1 },
      { id: "KB", nome: "kilobyte", simbolo: "KB", fator: 1024 },
      { id: "MB", nome: "megabyte", simbolo: "MB", fator: 1024 ** 2 },
      { id: "GB", nome: "gigabyte", simbolo: "GB", fator: 1024 ** 3 },
      { id: "TB", nome: "terabyte", simbolo: "TB", fator: 1024 ** 4 },
    ],
  },
];

function paraKelvin(valor, de) {
  if (de === "K") return valor;
  if (de === "C") return valor + 273.15;
  return (valor - 32) / 1.8 + 273.15;
}

function deKelvin(valor, para) {
  if (para === "K") return valor;
  if (para === "C") return valor - 273.15;
  return (valor - 273.15) * 1.8 + 32;
}

/** Converte `valor` de uma unidade para outra dentro da mesma grandeza. */
export function converter(grandezaId, valor, de, para) {
  const grandeza = GRANDEZAS.find((g) => g.id === grandezaId);
  if (!grandeza || !Number.isFinite(valor)) return NaN;
  if (grandeza.id === "temperatura") return deKelvin(paraKelvin(valor, de), para);
  const origem = grandeza.unidades.find((u) => u.id === de);
  const destino = grandeza.unidades.find((u) => u.id === para);
  if (!origem?.fator || !destino?.fator) return NaN;
  return (valor * origem.fator) / destino.fator;
}

/** Constantes que mais aparecem em prova. `valor` em número, `texto` para mostrar. */
export const CONSTANTES = [
  { id: "g", nome: "Aceleração da gravidade (Terra)", simbolo: "g", valor: 9.8, unidade: "m/s²", nota: "Em prova costuma ser 10 m/s²." },
  { id: "c", nome: "Velocidade da luz no vácuo", simbolo: "c", valor: 3e8, unidade: "m/s" },
  { id: "som", nome: "Velocidade do som no ar (20 °C)", simbolo: "v", valor: 340, unidade: "m/s" },
  { id: "G", nome: "Constante gravitacional", simbolo: "G", valor: 6.67e-11, unidade: "N·m²/kg²" },
  { id: "k", nome: "Constante eletrostática", simbolo: "k", valor: 9e9, unidade: "N·m²/C²" },
  { id: "carga", nome: "Carga elementar", simbolo: "e", valor: 1.6e-19, unidade: "C" },
  { id: "NA", nome: "Número de Avogadro", simbolo: "Nₐ", valor: 6.02e23, unidade: "mol⁻¹" },
  { id: "R", nome: "Constante dos gases", simbolo: "R", valor: 0.082, unidade: "atm·L/mol·K", nota: "Ou 8,31 J/mol·K." },
  { id: "h", nome: "Constante de Planck", simbolo: "h", valor: 6.63e-34, unidade: "J·s" },
  { id: "vm", nome: "Volume molar (CNTP)", simbolo: "Vₘ", valor: 22.4, unidade: "L/mol" },
  { id: "agua-c", nome: "Calor específico da água", simbolo: "c", valor: 1, unidade: "cal/g·°C" },
  { id: "agua-d", nome: "Densidade da água", simbolo: "d", valor: 1000, unidade: "kg/m³", nota: "= 1 g/cm³." },
  { id: "atm", nome: "Pressão atmosférica (nível do mar)", simbolo: "p₀", valor: 101325, unidade: "Pa", nota: "≈ 1 atm = 760 mmHg." },
];

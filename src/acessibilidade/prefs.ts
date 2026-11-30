// Preferências de acessibilidade do Minerva.
//
// Ficam no aparelho (localStorage), não na conta: valem já na tela de entrada,
// antes de qualquer login, e quem usa um computador da escola com letra grande
// não muda o celular de casa. Cada ajuste vira uma classe no <html>, e o CSS
// em acessibilidade.css faz o resto sem o React saber quais telas existem.
import { useSyncExternalStore } from "react";
import atkinsonUrl from "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?url";
import atkinsonExtUrl from "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-ext-wght-normal.woff2?url";

export type A11yPrefs = {
  /** Escala da letra do site inteiro (1 = normal). */
  textScale: number;
  /** Texto apagado fica forte e as bordas aparecem. */
  contraste: boolean;
  /** Troca a letra à mão (Gochi, Kalam, Patrick) pela Atkinson, mais fácil de ler. */
  letraSimples: boolean;
  /** Mais espaço entre letras, palavras e linhas (ajuda na dislexia). */
  espacamento: boolean;
  /** Links sempre sublinhados, sem depender só da cor. */
  sublinharLinks: boolean;
  /** Contorno grosso e amarelo em quem está com o foco do teclado. */
  focoForte: boolean;
  /** Seta do mouse maior. */
  cursorGrande: boolean;
  /** Faixa que acompanha o mouse para não perder a linha. */
  guiaLeitura: boolean;
  /** Desliga animações e o 3D, igual ao "Reduzir animações" do perfil. */
  menosMovimento: boolean;
  /** Ao selecionar um texto aparece o botão "Ouvir". */
  ouvirSelecao: boolean;
  /** Tira a cor do site (escala de cinza). */
  semCores: boolean;
};

export const TEXT_SCALES = [
  { value: 1, label: "Normal" },
  { value: 1.125, label: "Grande" },
  { value: 1.25, label: "Maior" },
  { value: 1.4, label: "Enorme" },
] as const;

export const DEFAULT_PREFS: A11yPrefs = {
  textScale: 1,
  contraste: false,
  letraSimples: false,
  espacamento: false,
  sublinharLinks: false,
  focoForte: false,
  cursorGrande: false,
  guiaLeitura: false,
  menosMovimento: false,
  ouvirSelecao: false,
  semCores: false,
};

const KEY = "minerva:acessibilidade";
export const OPEN_EVENT = "minerva:acessibilidade";

const CLASSES: Array<[keyof A11yPrefs, string]> = [
  ["contraste", "a11y-contraste"],
  ["letraSimples", "a11y-letra-simples"],
  ["espacamento", "a11y-espacamento"],
  ["sublinharLinks", "a11y-links"],
  ["focoForte", "a11y-foco"],
  ["cursorGrande", "a11y-cursor"],
  ["menosMovimento", "no-motion"],
  ["semCores", "a11y-sem-cores"],
];

function read(): A11yPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<A11yPrefs>;
    const merged = { ...DEFAULT_PREFS, ...parsed };
    if (!TEXT_SCALES.some((s) => s.value === merged.textScale)) merged.textScale = 1;
    return merged;
  } catch {
    return DEFAULT_PREFS;
  }
}

let current: A11yPrefs = typeof window === "undefined" ? DEFAULT_PREFS : read();
const listeners = new Set<() => void>();

/** Letra à mão → Atkinson: um @font-face com o mesmo nome declarado por último vence. */
function fontOverride(on: boolean) {
  const id = "a11y-letra-simples-faces";
  const existing = document.getElementById(id);
  if (!on) {
    existing?.remove();
    return;
  }
  if (existing) return;
  const style = document.createElement("style");
  style.id = id;
  // Mesmos descritores (peso 400 e 700) das faces originais: empatado, vence a
  // declarada por último. Com faixa "100 900" o navegador ainda preferia a original.
  const faces = ["Gochi Hand", "Kalam", "Patrick Hand"]
    .flatMap((family) => [400, 700].map((weight) => [family, weight] as const))
    .map(
      ([family, weight]) =>
        `@font-face{font-family:"${family}";font-style:normal;font-display:swap;font-weight:${weight};src:url(${atkinsonUrl}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}` +
        `@font-face{font-family:"${family}";font-style:normal;font-display:swap;font-weight:${weight};src:url(${atkinsonExtUrl}) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}`,
    )
    .join("");
  style.textContent = faces;
  document.head.appendChild(style);
}

export function applyA11y(prefs: A11yPrefs = current) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  for (const [key, cls] of CLASSES) {
    // "no-motion" também é ligado pelo app (preferência do SO ou do perfil):
    // aqui só acrescentamos, quem tira é o próprio app quando nada pede.
    if (cls === "no-motion") {
      if (prefs[key]) root.classList.add(cls);
      continue;
    }
    root.classList.toggle(cls, Boolean(prefs[key]));
  }
  root.style.fontSize = prefs.textScale === 1 ? "" : `${prefs.textScale * 100}%`;
  root.dataset.textScale = String(prefs.textScale);
  fontOverride(prefs.letraSimples);
}

export function getA11y() {
  return current;
}

export function setA11y(patch: Partial<A11yPrefs>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Sem espaço: o ajuste vale nesta visita mesmo assim.
  }
  applyA11y(current);
  listeners.forEach((fn) => fn());
}

export function resetA11y() {
  setA11y(DEFAULT_PREFS);
}

export function useA11y() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => current,
    () => DEFAULT_PREFS,
  );
}

export function openA11yPanel() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function activeCount(prefs: A11yPrefs) {
  return (Object.keys(DEFAULT_PREFS) as Array<keyof A11yPrefs>).filter((k) => prefs[k] !== DEFAULT_PREFS[k]).length;
}

// Aplica já na importação: a primeira pintura sai com a letra certa.
if (typeof window !== "undefined") applyA11y(current);

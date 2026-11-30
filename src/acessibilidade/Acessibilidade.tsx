import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Accessibility,
  ALargeSmall,
  Contrast,
  Droplet,
  Focus,
  Link2,
  MousePointer2,
  PenLine,
  RotateCcw,
  Rows3,
  Square,
  Volume2,
  Wand2,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  OPEN_EVENT,
  TEXT_SCALES,
  activeCount,
  openA11yPanel,
  resetA11y,
  setA11y,
  useA11y,
  type A11yPrefs,
} from "./prefs";
import "./acessibilidade.css";

/** Botão que abre o painel. `inline` é a versão dentro da pílula de aparência (tela de entrada). */
export function A11yButton({ inline = false }: { inline?: boolean }) {
  const prefs = useA11y();
  const count = activeCount(prefs);
  return (
    <button
      type="button"
      onClick={openA11yPanel}
      aria-label={`Acessibilidade${count ? ` (${count} ${count === 1 ? "ajuste ligado" : "ajustes ligados"})` : ""}`}
      title="Acessibilidade (Alt + A)"
      className={inline ? "a11y-trigger a11y-trigger--inline" : "a11y-trigger"}
    >
      <Accessibility className="h-[18px] w-[18px]" aria-hidden="true" />
      {count ? <span className="a11y-trigger__badge" aria-hidden="true">{count}</span> : null}
    </button>
  );
}

type ToggleDef = { key: keyof A11yPrefs; label: string; hint: string; icon: LucideIcon };

const TOGGLES: ToggleDef[] = [
  { key: "contraste", label: "Alto contraste", hint: "Texto apagado fica forte e as bordas aparecem.", icon: Contrast },
  { key: "letraSimples", label: "Letra simples", hint: "Troca a letra à mão por uma fonte feita para ler fácil.", icon: PenLine },
  { key: "espacamento", label: "Mais espaçamento", hint: "Afasta letras, palavras e linhas. Ajuda na dislexia.", icon: Rows3 },
  { key: "sublinharLinks", label: "Sublinhar links", hint: "Todo link fica sublinhado, sem depender da cor.", icon: Link2 },
  { key: "focoForte", label: "Foco bem visível", hint: "Contorno grosso em volta do que o teclado selecionou.", icon: Focus },
  { key: "cursorGrande", label: "Cursor grande", hint: "Seta do mouse maior e com borda.", icon: MousePointer2 },
  { key: "guiaLeitura", label: "Guia de leitura", hint: "Escurece a tela e deixa só a faixa do mouse clara.", icon: Square },
  { key: "ouvirSelecao", label: "Ouvir texto selecionado", hint: "Selecione um trecho e toque em \"Ouvir\" para a voz ler.", icon: Volume2 },
  { key: "menosMovimento", label: "Menos movimento", hint: "Desliga animações, o 3D e a Mine andando pela tela.", icon: Wand2 },
  { key: "semCores", label: "Sem cores", hint: "Deixa o site em tons de cinza.", icon: Droplet },
];

/**
 * Painel de acessibilidade + recursos globais (pular para o conteúdo, guia de
 * leitura, ouvir seleção, atalho Alt + A). Montado uma vez na raiz do app.
 */
export function AcessibilidadeHost() {
  const prefs = useA11y();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey && !event.ctrlKey && !event.metaKey && (event.key === "a" || event.key === "A")) {
        event.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <SkipLink />
      {open ? <Painel prefs={prefs} onClose={() => setOpen(false)} /> : null}
      {prefs.guiaLeitura ? <GuiaLeitura /> : null}
      {prefs.ouvirSelecao ? <OuvirSelecao /> : null}
    </>
  );
}

function SkipLink() {
  return (
    <a
      href="#conteudo"
      className="a11y-skip"
      onClick={(event) => {
        // O site usa rotas no hash: mudar o hash para #conteudo quebraria a rota.
        event.preventDefault();
        const alvo = document.getElementById("conteudo") || document.querySelector("main");
        if (alvo instanceof HTMLElement) {
          if (!alvo.hasAttribute("tabindex")) alvo.setAttribute("tabindex", "-1");
          alvo.focus();
          alvo.scrollIntoView({ block: "start" });
        }
      }}
    >
      Pular para o conteúdo
    </a>
  );
}

function Painel({ prefs, onClose }: { prefs: A11yPrefs; onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const voltarFoco = useRef<Element | null>(null);

  useEffect(() => {
    voltarFoco.current = document.activeElement;
    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      if (voltarFoco.current instanceof HTMLElement) voltarFoco.current.focus();
    };
  }, []);

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      // Prende o Tab dentro do painel enquanto ele está aberto.
      const itens = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"),
      ).filter((el) => !el.hasAttribute("disabled"));
      if (!itens.length) return;
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      if (event.shiftKey && document.activeElement === primeiro) {
        event.preventDefault();
        ultimo.focus();
      } else if (!event.shiftKey && document.activeElement === ultimo) {
        event.preventDefault();
        primeiro.focus();
      }
    },
    [onClose],
  );

  const count = activeCount(prefs);

  return (
    <div className="a11y-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="a11y-titulo"
        aria-describedby="a11y-desc"
        className="a11y-panel"
        onKeyDown={onKeyDown}
      >
        <header className="a11y-panel__head">
          <span className="a11y-panel__icon" aria-hidden="true">
            <Accessibility className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="a11y-titulo" className="a11y-panel__title">Acessibilidade</h2>
            <p id="a11y-desc" className="a11y-panel__desc">Ajustes que valem no site inteiro e ficam salvos neste aparelho. Atalho: Alt + A.</p>
          </div>
          <button type="button" className="a11y-icon-btn" onClick={onClose} aria-label="Fechar o painel de acessibilidade" data-autofocus>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="a11y-panel__body">
          <fieldset className="a11y-group">
            <legend className="a11y-group__label">
              <ALargeSmall className="h-4 w-4" aria-hidden="true" /> Tamanho do texto
            </legend>
            <div className="a11y-scale" role="radiogroup" aria-label="Tamanho do texto">
              {TEXT_SCALES.map((scale) => {
                const ativo = prefs.textScale === scale.value;
                return (
                  <button
                    key={scale.value}
                    type="button"
                    role="radio"
                    aria-checked={ativo}
                    className={`a11y-scale__opt${ativo ? " is-on" : ""}`}
                    onClick={() => setA11y({ textScale: scale.value })}
                  >
                    <span className="a11y-scale__aa" style={{ fontSize: `${0.85 + (scale.value - 1) * 1.6}rem` }} aria-hidden="true">
                      Aa
                    </span>
                    {scale.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <ul className="a11y-toggles">
            {TOGGLES.map((item) => {
              const on = Boolean(prefs[item.key]);
              const Icon = item.icon;
              const id = `a11y-${item.key}`;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-describedby={`${id}-hint`}
                    className={`a11y-toggle${on ? " is-on" : ""}`}
                    onClick={() => setA11y({ [item.key]: !on } as Partial<A11yPrefs>)}
                  >
                    <span className="a11y-toggle__icon" aria-hidden="true">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="a11y-toggle__text">
                      <span className="a11y-toggle__label">{item.label}</span>
                      <span id={`${id}-hint`} className="a11y-toggle__hint">{item.hint}</span>
                    </span>
                    <span className="a11y-switch" aria-hidden="true">
                      <span className="a11y-switch__dot" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <footer className="a11y-panel__foot">
          <p className="a11y-panel__status" aria-live="polite">
            {count ? `${count} ${count === 1 ? "ajuste ligado" : "ajustes ligados"}` : "Tudo no padrão"}
          </p>
          <button type="button" className="a11y-reset" onClick={resetA11y} disabled={!count}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Voltar ao padrão
          </button>
        </footer>
      </div>
    </div>
  );
}

/** Máscara de leitura: escurece em cima e embaixo, deixa a faixa do mouse clara. */
function GuiaLeitura() {
  const topRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let frame = 0;
    let y = window.innerHeight / 2;
    const paint = () => {
      frame = 0;
      const faixa = Math.max(48, parseFloat(getComputedStyle(document.documentElement).fontSize) * 3);
      const topo = Math.max(0, y - faixa / 2);
      if (topRef.current) topRef.current.style.height = `${topo}px`;
      if (bottomRef.current) bottomRef.current.style.top = `${topo + faixa}px`;
    };
    const onMove = (event: PointerEvent) => {
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="a11y-guia" aria-hidden="true">
      <div ref={topRef} className="a11y-guia__top" />
      <div ref={bottomRef} className="a11y-guia__bottom" />
    </div>
  );
}

/** Botão "Ouvir" ao lado do texto selecionado, com a voz do próprio navegador. */
function OuvirSelecao() {
  const [pos, setPos] = useState<{ x: number; y: number; texto: string } | null>(null);
  const [falando, setFalando] = useState(false);
  const suportado = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    if (!suportado) return;
    let timer = 0;
    const onChange = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const sel = window.getSelection();
        const texto = sel?.toString().trim() || "";
        if (!sel || sel.rangeCount === 0 || texto.length < 2) {
          setPos(null);
          return;
        }
        const anchor = sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement;
        if (anchor?.closest("input, textarea, [contenteditable='true'], .a11y-ouvir")) {
          setPos(null);
          return;
        }
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        if (!rect.width && !rect.height) {
          setPos(null);
          return;
        }
        const x = Math.min(window.innerWidth - 120, Math.max(8, rect.left + rect.width / 2 - 50));
        const y = rect.top > 56 ? rect.top - 48 : rect.bottom + 8;
        setPos({ x, y, texto: texto.slice(0, 4000) });
      }, 180);
    };
    document.addEventListener("selectionchange", onChange);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("selectionchange", onChange);
      window.speechSynthesis.cancel();
    };
  }, [suportado]);

  if (!suportado || !pos) return null;

  const falar = () => {
    const synth = window.speechSynthesis;
    if (falando) {
      synth.cancel();
      setFalando(false);
      return;
    }
    synth.cancel();
    const fala = new SpeechSynthesisUtterance(pos.texto);
    fala.lang = "pt-BR";
    const voz = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("pt-br")) || synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("pt"));
    if (voz) fala.voice = voz;
    fala.rate = 0.95;
    fala.onend = () => setFalando(false);
    fala.onerror = () => setFalando(false);
    setFalando(true);
    synth.speak(fala);
  };

  return (
    <button
      type="button"
      className="a11y-ouvir"
      style={{ left: pos.x, top: pos.y }}
      // Sem isso o clique desfaz a seleção antes de o botão ler.
      onMouseDown={(event) => event.preventDefault()}
      onClick={falar}
      aria-label={falando ? "Parar a leitura" : "Ouvir o texto selecionado"}
    >
      <Volume2 className="h-4 w-4" aria-hidden="true" />
      {falando ? "Parar" : "Ouvir"}
    </button>
  );
}

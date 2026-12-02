import React, { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Plus, RotateCcw, X } from "lucide-react";
import { compile, solveEquation, tidyNumber, variablesOf } from "../../shared/calc.mjs";

/**
 * Plotador de gráficos (um mini-GeoGebra no papel quadriculado).
 *
 * Até 4 funções de x ao mesmo tempo. Arrastar move o plano, a roda do mouse
 * (ou os botões) dá zoom, e cada função mostra as raízes, onde corta o eixo y,
 * os pontos de máximo/mínimo (o vértice, na parábola) e uma tabela de valores.
 * Tudo calculado no navegador pelo mesmo interpretador da calculadora.
 */

/** Caneta azul, margem vermelha, verde e roxo fixos (os marca-textos são claros demais para linha fina). */
const CORES = ["rgb(var(--pen))", "rgb(var(--margin-line))", "#059669", "#7c3aed"];
const W = 640;
const H = 420;

type Funcao = { id: number; expr: string };
type Janela = { cx: number; cy: number; escala: number }; // escala = unidades por metade da largura

const br = (n: number) => tidyNumber(Math.abs(n) < 1e-9 ? 0 : n).replace(".", ",");

function compilar(expr: string): { fn: ((x: number) => number) | null; erro?: string } {
  const limpa = expr.trim().replace(/^y\s*=\s*/i, "").replace(/^f\(x\)\s*=\s*/i, "");
  if (!limpa) return { fn: null };
  try {
    const vars = variablesOf(limpa).filter((v) => v !== "x");
    if (vars.length) return { fn: null, erro: `Use só a letra x (apareceu "${vars[0]}").` };
    const f = compile(limpa);
    return {
      fn: (x: number) => {
        try {
          return f({ x });
        } catch {
          return NaN;
        }
      },
    };
  } catch (erro) {
    return { fn: null, erro: (erro as Error).message || "Expressão incompleta." };
  }
}

/** Máximos e mínimos locais por troca de sinal da inclinação, refinados por busca ternária. */
function extremos(fn: (x: number) => number, x0: number, x1: number) {
  const n = 600;
  const passo = (x1 - x0) / n;
  const pontos: Array<{ x: number; y: number; tipo: "máximo" | "mínimo" }> = [];
  let antes = fn(x0 + passo) - fn(x0);
  for (let i = 1; i < n && pontos.length < 6; i += 1) {
    const xa = x0 + i * passo;
    const agora = fn(xa + passo) - fn(xa);
    if (Number.isFinite(antes) && Number.isFinite(agora) && antes !== 0 && Math.sign(antes) !== Math.sign(agora)) {
      const maximo = antes > 0;
      let a = xa - passo;
      let b = xa + passo;
      for (let k = 0; k < 60; k += 1) {
        const m1 = a + (b - a) / 3;
        const m2 = b - (b - a) / 3;
        const melhor = maximo ? fn(m1) > fn(m2) : fn(m1) < fn(m2);
        if (melhor) b = m2;
        else a = m1;
      }
      const x = (a + b) / 2;
      const y = fn(x);
      // Descarta "picos" de assíntota (1/x, tg x), onde y explode.
      if (Number.isFinite(y) && Math.abs(y) < 1e6) pontos.push({ x: Math.round(x * 1e6) / 1e6, y, tipo: maximo ? "máximo" : "mínimo" });
    }
    if (agora !== 0) antes = agora;
  }
  return pontos;
}

function passoDaGrade(alcance: number) {
  const bruto = alcance / 6;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const base = bruto / potencia;
  return (base < 1.5 ? 1 : base < 3.5 ? 2 : base < 7.5 ? 5 : 10) * potencia;
}

const EXEMPLOS = ["x^2 - 4x + 3", "sen(x)", "2x + 1", "1/x", "sqrt(x)", "x^3 - 3x", "2^x", "abs(x - 2)"];

export function Graficos({ askMine }: { askMine: (text: string) => void }) {
  const [funcoes, setFuncoes] = useState<Funcao[]>([{ id: 1, expr: "x^2 - 4x + 3" }]);
  const [janela, setJanela] = useState<Janela>({ cx: 2, cy: 1, escala: 8 });
  const [ponto, setPonto] = useState<{ x: number; y: number; cor: number } | null>(null);
  const [tabelaDe, setTabelaDe] = useState({ inicio: "-3", fim: "3", passo: "1" });
  const arrasto = useRef<{ x: number; y: number; j: Janela } | null>(null);
  const proximoId = useRef(2);

  const compiladas = useMemo(() => funcoes.map((f) => ({ ...f, ...compilar(f.expr) })), [funcoes]);

  const aspecto = H / W;
  const x0 = janela.cx - janela.escala;
  const x1 = janela.cx + janela.escala;
  const y0 = janela.cy - janela.escala * aspecto;
  const y1 = janela.cy + janela.escala * aspecto;
  const px = (x: number) => ((x - x0) / (x1 - x0)) * W;
  const py = (y: number) => H - ((y - y0) / (y1 - y0)) * H;

  const curvas = useMemo(
    () =>
      compiladas.map((f) => {
        if (!f.fn) return "";
        const n = 700;
        let d = "";
        let solta = true;
        let anterior = NaN;
        for (let i = 0; i <= n; i += 1) {
          const x = x0 + ((x1 - x0) * i) / n;
          const y = f.fn(x);
          const fora = !Number.isFinite(y) || Math.abs(y - janela.cy) > janela.escala * 40;
          // Salto enorme entre vizinhos = assíntota: levanta a caneta.
          const salto = Number.isFinite(anterior) && Math.abs(y - anterior) > (y1 - y0) * 3;
          if (fora || salto) {
            solta = true;
            anterior = fora ? NaN : y;
            if (fora) continue;
          }
          d += `${solta ? "M" : "L"}${px(x).toFixed(1)},${py(y).toFixed(1)}`;
          solta = false;
          anterior = y;
        }
        return d;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [compiladas, x0, x1, y0, y1],
  );

  const analises = useMemo(
    () =>
      compiladas.map((f) => {
        if (!f.fn) return null;
        const limpa = f.expr.trim().replace(/^y\s*=\s*/i, "");
        let raizes: number[] = [];
        try {
          raizes = solveEquation(limpa, "x", { min: x0, max: x1, steps: 4000 }).slice(0, 6);
        } catch {
          raizes = [];
        }
        const corteY = f.fn(0);
        return { raizes, corteY: Number.isFinite(corteY) ? corteY : null, extremos: extremos(f.fn, x0, x1) };
      }),
    [compiladas, x0, x1],
  );

  const grade = passoDaGrade(x1 - x0);
  const linhasV: number[] = [];
  for (let v = Math.ceil(x0 / grade) * grade; v <= x1; v += grade) linhasV.push(Number(v.toPrecision(10)));
  const linhasH: number[] = [];
  for (let v = Math.ceil(y0 / grade) * grade; v <= y1; v += grade) linhasH.push(Number(v.toPrecision(10)));

  const zoom = (fator: number, foco?: { x: number; y: number }) =>
    setJanela((j) => {
      const escala = Math.min(1e5, Math.max(0.05, j.escala * fator));
      if (!foco) return { ...j, escala };
      // Mantém o ponto sob o mouse parado durante o zoom.
      return { escala, cx: foco.x - (foco.x - j.cx) * (escala / j.escala), cy: foco.y - (foco.y - j.cy) * (escala / j.escala) };
    });

  // React registra onWheel como passivo (não dá para impedir a rolagem da página): listener próprio.
  const svgRef = useRef<SVGSVGElement>(null);
  const rodaRef = useRef<(event: WheelEvent) => void>(() => {});
  rodaRef.current = (event: WheelEvent) => {
    const svg = svgRef.current;
    if (!svg) return;
    event.preventDefault();
    zoom(event.deltaY > 0 ? 1.15 : 1 / 1.15, coordDoEvento(event, svg));
  };
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const ouvir = (event: WheelEvent) => rodaRef.current(event);
    svg.addEventListener("wheel", ouvir, { passive: false });
    return () => svg.removeEventListener("wheel", ouvir);
  }, []);

  const coordDoEvento = (event: { clientX: number; clientY: number }, svg: SVGSVGElement) => {
    const caixa = svg.getBoundingClientRect();
    return {
      x: x0 + ((event.clientX - caixa.left) / caixa.width) * (x1 - x0),
      y: y1 - ((event.clientY - caixa.top) / caixa.height) * (y1 - y0),
    };
  };

  const tabela = useMemo(() => {
    const ini = Number(tabelaDe.inicio.replace(",", "."));
    const fim = Number(tabelaDe.fim.replace(",", "."));
    const passo = Math.abs(Number(tabelaDe.passo.replace(",", ".")));
    if (!Number.isFinite(ini) || !Number.isFinite(fim) || !(passo > 0) || fim < ini) return [];
    const xs: number[] = [];
    for (let x = ini; x <= fim + 1e-9 && xs.length < 41; x += passo) xs.push(Number(x.toPrecision(10)));
    return xs;
  }, [tabelaDe]);

  const corDe = (i: number) => CORES[i % CORES.length];

  return (
    <div className="graf">
      <div className="graf-lado">
        <section className="graf-cartao">
          <h3>Funções</h3>
          <ul className="graf-lista">
            {compiladas.map((f, i) => (
              <li key={f.id}>
                <span className="graf-bolinha" style={{ background: corDe(i) }} aria-hidden />
                <label className="graf-campo">
                  <span>y =</span>
                  <input
                    value={f.expr}
                    onChange={(event) => setFuncoes((lista) => lista.map((item) => (item.id === f.id ? { ...item, expr: event.target.value } : item)))}
                    placeholder="ex.: x^2 - 4x + 3"
                    aria-label={`Função ${i + 1}`}
                    spellCheck={false}
                    autoComplete="off"
                  />
                </label>
                {funcoes.length > 1 ? (
                  <button type="button" className="graf-icone" aria-label={`Remover função ${i + 1}`} onClick={() => setFuncoes((lista) => lista.filter((item) => item.id !== f.id))}>
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
                {f.erro ? <small className="graf-erro">{f.erro}</small> : null}
              </li>
            ))}
          </ul>
          <div className="graf-acoes">
            {funcoes.length < 4 ? (
              <button type="button" className="graf-botao" onClick={() => setFuncoes((lista) => [...lista, { id: proximoId.current++, expr: "" }])}>
                <Plus className="h-4 w-4" /> Outra função
              </button>
            ) : null}
            <button type="button" className="graf-botao" onClick={() => setJanela({ cx: 0, cy: 0, escala: 10 })}>
              <RotateCcw className="h-4 w-4" /> Centralizar
            </button>
          </div>
          <div className="graf-exemplos" aria-label="Exemplos">
            {EXEMPLOS.map((e) => (
              <button key={e} type="button" onClick={() => setFuncoes((lista) => lista.map((item, i) => (i === lista.length - 1 ? { ...item, expr: e } : item)))}>
                {e}
              </button>
            ))}
          </div>
          <p className="graf-nota">sen, cos e tg usam radianos aqui. Arraste o gráfico para mover e use a roda do mouse para zoom.</p>
        </section>

        {compiladas.map((f, i) => {
          const a = analises[i];
          if (!f.fn || !a) return null;
          return (
            <section key={f.id} className="graf-cartao graf-analise" style={{ borderLeftColor: corDe(i) }}>
              <h3>y = {f.expr.trim()}</h3>
              <dl>
                <dt>Raízes (corta o eixo x)</dt>
                <dd>{a.raizes.length ? a.raizes.map((r) => `x = ${br(r)}`).join("  ·  ") : "nenhuma na parte visível"}</dd>
                <dt>Corta o eixo y</dt>
                <dd>{a.corteY === null ? "não corta (x = 0 fora do domínio)" : `(0; ${br(a.corteY)})`}</dd>
                <dt>Máximos e mínimos</dt>
                <dd>
                  {a.extremos.length
                    ? a.extremos.map((p) => `${p.tipo} em (${br(p.x)}; ${br(p.y)})`).join("  ·  ")
                    : "nenhum na parte visível"}
                </dd>
              </dl>
              <button type="button" className="graf-mine" onClick={() => askMine(`Me explica passo a passo a função y = ${f.expr.trim()}: domínio, raízes, vértice ou extremos, e como é o gráfico.`)}>
                <Bot className="h-4 w-4" /> Pedir à Mine para explicar
              </button>
            </section>
          );
        })}
      </div>

      <div className="graf-principal">
        <figure className="graf-quadro">
          <div className="graf-zoom">
            <button type="button" onClick={() => zoom(0.5)} aria-label="Aproximar">+</button>
            <button type="button" onClick={() => zoom(2)} aria-label="Afastar">−</button>
          </div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Plano cartesiano com ${compiladas.filter((f) => f.fn).length} função(ões), x de ${br(x0)} a ${br(x1)}`}
            ref={svgRef}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              arrasto.current = { x: event.clientX, y: event.clientY, j: janela };
            }}
            onPointerUp={() => {
              arrasto.current = null;
            }}
            onPointerMove={(event) => {
              const svg = event.currentTarget;
              if (arrasto.current) {
                const caixa = svg.getBoundingClientRect();
                const dx = ((event.clientX - arrasto.current.x) / caixa.width) * (x1 - x0);
                const dy = ((event.clientY - arrasto.current.y) / caixa.height) * (y1 - y0);
                const j = arrasto.current.j;
                setJanela({ ...j, cx: j.cx - dx, cy: j.cy + dy });
                return;
              }
              // Lê a curva mais próxima do ponteiro.
              const c = coordDoEvento(event, svg);
              const x = c.x;
              let melhor: { x: number; y: number; cor: number } | null = null;
              compiladas.forEach((f, i) => {
                if (!f.fn) return;
                const y = f.fn(x);
                if (!Number.isFinite(y)) return;
                if (!melhor || Math.abs(y - c.y) < Math.abs(melhor.y - c.y)) melhor = { x, y, cor: i };
              });
              setPonto(melhor);
            }}
            onPointerLeave={() => {
              arrasto.current = null;
              setPonto(null);
            }}
          >
            {linhasV.map((v) => (
              <line key={`v${v}`} x1={px(v)} x2={px(v)} y1={0} y2={H} className="graf-grade" />
            ))}
            {linhasH.map((v) => (
              <line key={`h${v}`} x1={0} x2={W} y1={py(v)} y2={py(v)} className="graf-grade" />
            ))}
            {y0 <= 0 && y1 >= 0 ? <line x1={0} x2={W} y1={py(0)} y2={py(0)} className="graf-eixo" /> : null}
            {x0 <= 0 && x1 >= 0 ? <line x1={px(0)} x2={px(0)} y1={0} y2={H} className="graf-eixo" /> : null}
            {linhasV.filter((v) => v !== 0).map((v) => (
              <text key={`tv${v}`} x={px(v) + 3} y={Math.min(H - 4, Math.max(12, py(0) + 13))} className="graf-num">
                {br(v)}
              </text>
            ))}
            {linhasH.filter((v) => v !== 0).map((v) => (
              <text key={`th${v}`} x={Math.min(W - 30, Math.max(3, px(0) + 4))} y={py(v) - 3} className="graf-num">
                {br(v)}
              </text>
            ))}
            {curvas.map((d, i) => (d ? <path key={compiladas[i].id} d={d} className="graf-curva" style={{ stroke: corDe(i) }} /> : null))}
            {analises.map((a, i) =>
              a ? (
                <g key={`p${compiladas[i].id}`}>
                  {a.raizes.map((r) => <circle key={`r${r}`} cx={px(r)} cy={py(0)} r={4.5} className="graf-marca" style={{ stroke: corDe(i) }} />)}
                  {a.extremos.map((p) => <circle key={`e${p.x}`} cx={px(p.x)} cy={py(p.y)} r={4.5} className="graf-marca graf-marca--extremo" style={{ fill: corDe(i) }} />)}
                </g>
              ) : null,
            )}
            {ponto ? <circle cx={px(ponto.x)} cy={py(ponto.y)} r={6} className="graf-cursor" style={{ fill: corDe(ponto.cor) }} /> : null}
          </svg>
          <figcaption className="graf-leitura" aria-live="polite">
            {ponto ? `x = ${br(ponto.x)}  →  y = ${br(ponto.y)}` : `x de ${br(x0)} a ${br(x1)}. Passe o mouse ou o dedo sobre o gráfico.`}
          </figcaption>
        </figure>

        <section className="graf-cartao">
          <div className="graf-tabela-topo">
            <h3>Tabela de valores</h3>
            <label>
              de <input value={tabelaDe.inicio} onChange={(e) => setTabelaDe((t) => ({ ...t, inicio: e.target.value }))} inputMode="decimal" aria-label="x inicial" />
            </label>
            <label>
              até <input value={tabelaDe.fim} onChange={(e) => setTabelaDe((t) => ({ ...t, fim: e.target.value }))} inputMode="decimal" aria-label="x final" />
            </label>
            <label>
              passo <input value={tabelaDe.passo} onChange={(e) => setTabelaDe((t) => ({ ...t, passo: e.target.value }))} inputMode="decimal" aria-label="passo" />
            </label>
          </div>
          <div className="graf-tabela-rolo">
            <table className="graf-tabela">
              <thead>
                <tr>
                  <th scope="col">x</th>
                  {compiladas.map((f, i) => (f.fn ? <th key={f.id} scope="col" style={{ color: corDe(i) }}>y = {f.expr.trim() || "…"}</th> : null))}
                </tr>
              </thead>
              <tbody>
                {tabela.map((x) => (
                  <tr key={x}>
                    <th scope="row">{br(x)}</th>
                    {compiladas.map((f) => {
                      if (!f.fn) return null;
                      const y = f.fn(x);
                      return <td key={f.id}>{Number.isFinite(y) ? br(y) : "—"}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

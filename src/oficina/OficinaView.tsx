import React, { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Check, CheckCircle2, Circle, Code2, Lightbulb, Loader2, Play, RotateCcw, Trophy, X } from "lucide-react";
import { PageHeader, go, uid, type AppData, type Session, type User, type useMemoUserData } from "../main";
import { celebrateFrom, floatXp, mineSays } from "../caderno";
import { runCode, type RunLine } from "../chat/runner";
import { askMineTask } from "../mineTask";
import {
  DESAFIOS,
  LINGUAGENS,
  MARCADOR_RETORNO,
  NIVEIS,
  codigoTesteJs,
  paginaComChecagens,
  saidaConfere,
  valoresIguais,
  type Desafio,
  type TesteES,
  type TesteFuncao,
} from "../../shared/oficina.mjs";
import { codigoXp, codigosPorDia } from "../../shared/xp.mjs";
import "./oficina.css";

/**
 * Oficina de Código (#/oficina): desafios de Python, JavaScript e HTML/CSS
 * com testes automáticos que rodam no próprio navegador (Pyodide e iframe
 * isolado, os mesmos do chat da Mine). Dicas em três degraus e, se ainda
 * travar, a Mine olha o código e dá uma pista sem entregar a resposta.
 * O primeiro acerto de cada desafio vale XP (shared/xp.mjs → codigoXp).
 */

type Resultado = { ok: boolean; titulo: string; detalhe?: string; esperado?: string; obtido?: string };
type Progresso = Record<string, { codigo?: string; feito?: boolean; dicas?: number }>;

const chave = (userId: string) => `minerva:oficina:${userId}`;

function lerProgresso(userId: string): Progresso {
  try {
    return JSON.parse(localStorage.getItem(chave(userId)) || "{}") || {};
  } catch {
    return {};
  }
}

function coletarSaida(linhas: RunLine[]) {
  let texto = "";
  for (const linha of linhas) {
    if (linha.kind === "stdout") texto += linha.raw ? linha.text : `${linha.text}\n`;
  }
  return texto;
}

function erroDe(linhas: RunLine[]) {
  return linhas.filter((l) => l.kind === "error" || l.kind === "stderr").map((l) => l.text).join("\n").trim();
}

async function rodarPython(desafio: Desafio, codigo: string): Promise<Resultado[]> {
  const resultados: Resultado[] = [];
  for (const [indice, teste] of ((desafio.testes || []) as TesteES[]).entries()) {
    const linhas: RunLine[] = [];
    await runCode("python", codigo, { onLine: (l) => linhas.push(l) }, teste.entrada);
    const saida = coletarSaida(linhas);
    const erro = erroDe(linhas);
    const ok = !erro && saidaConfere(saida, teste.saida);
    resultados.push({
      ok,
      titulo: `Teste ${indice + 1}${teste.entrada.length ? ` · entrada: ${teste.entrada.join(", ")}` : ""}`,
      esperado: teste.saida,
      obtido: erro ? erro.split("\n").slice(-3).join("\n") : saida.trim() || "(nada foi escrito)",
      detalhe: erro ? "O programa deu erro." : undefined,
    });
  }
  return resultados;
}

async function rodarJs(desafio: Desafio, codigo: string): Promise<Resultado[]> {
  const resultados: Resultado[] = [];
  for (const [indice, teste] of ((desafio.testes || []) as TesteFuncao[]).entries()) {
    const linhas: RunLine[] = [];
    await runCode("javascript", codigoTesteJs(codigo, desafio.funcao || "", teste.args), { onLine: (l) => linhas.push(l) });
    const marcada = linhas.find((l) => l.kind === "stdout" && l.text.startsWith(MARCADOR_RETORNO));
    const erro = erroDe(linhas);
    let obtido: unknown = undefined;
    try {
      obtido = marcada ? JSON.parse(marcada.text.slice(MARCADOR_RETORNO.length) || "null") : undefined;
    } catch {
      obtido = undefined;
    }
    const ok = Boolean(marcada) && valoresIguais(obtido, teste.esperado);
    resultados.push({
      ok,
      titulo: `Teste ${indice + 1} · ${desafio.funcao}(${teste.args.map((a) => JSON.stringify(a)).join(", ")})`,
      esperado: JSON.stringify(teste.esperado),
      obtido: erro || (marcada ? JSON.stringify(obtido) ?? "undefined" : "a função não devolveu nada"),
    });
  }
  return resultados;
}

function rodarHtml(desafio: Desafio, codigo: string, host: HTMLElement): Promise<Resultado[]> {
  const checagens = desafio.checagens || [];
  return new Promise((resolve) => {
    const token = `of-${Math.random().toString(36).slice(2)}`;
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:absolute;width:800px;height:600px;left:-9999px;top:0;border:0";
    let timer = 0;
    const fim = (resultados: boolean[] | null) => {
      window.clearTimeout(timer);
      window.removeEventListener("message", ouvir);
      frame.remove();
      resolve(checagens.map((c, i) => ({ ok: Boolean(resultados?.[i]), titulo: c.descricao })));
    };
    const ouvir = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow || event.data?.oficina !== token) return;
      fim(event.data.resultados);
    };
    window.addEventListener("message", ouvir);
    timer = window.setTimeout(() => fim(null), 5000);
    frame.srcdoc = paginaComChecagens(codigo, checagens, token);
    host.appendChild(frame);
  });
}

export function OficinaView({ data, user, update }: { data: ReturnType<typeof useMemoUserData>; user: User; update: (next: (draft: AppData) => AppData) => void }) {
  const [progresso, setProgresso] = useState<Progresso>(() => lerProgresso(user.id));
  const [desafioId, setDesafioId] = useState<string>(() => DESAFIOS.find((d) => !lerProgresso(user.id)[d.id]?.feito)?.id || DESAFIOS[0].id);
  const desafio = DESAFIOS.find((d) => d.id === desafioId) || DESAFIOS[0];
  // A aba de linguagem sempre começa na linguagem do desafio aberto.
  const [linguagem, setLinguagem] = useState<string>(() => desafio.linguagem);
  /** Último desafio aberto em cada linguagem, para a troca de aba voltar nele. */
  const ultimoPorLinguagem = useRef<Record<string, string>>({ [desafio.linguagem]: desafio.id });
  const [codigo, setCodigo] = useState(() => progresso[desafio.id]?.codigo ?? desafio.inicial);
  const [rodando, setRodando] = useState(false);
  const [status, setStatus] = useState("");
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [dicaMine, setDicaMine] = useState<{ carregando: boolean; texto: string }>({ carregando: false, texto: "" });
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(chave(user.id), JSON.stringify(progresso));
    } catch {
      /* sem armazenamento */
    }
  }, [progresso, user.id]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const abrir = (id: string) => {
    const proximo = DESAFIOS.find((d) => d.id === id) || DESAFIOS[0];
    ultimoPorLinguagem.current[proximo.linguagem] = proximo.id;
    setLinguagem(proximo.linguagem);
    setDesafioId(proximo.id);
    setCodigo(progresso[proximo.id]?.codigo ?? proximo.inicial);
    setResultados(null);
    setDicaMine({ carregando: false, texto: "" });
    abortRef.current?.abort();
  };

  /**
   * Trocar a aba de linguagem troca também o desafio aberto: o último aberto
   * naquela linguagem ou, se nunca abriu nenhum, o primeiro ainda não resolvido.
   * (Antes só filtrava a lista e o editor continuava no desafio da outra aba.)
   */
  const trocarLinguagem = (id: string) => {
    if (id === desafio.linguagem) {
      setLinguagem(id);
      return;
    }
    const daLinguagem = DESAFIOS.filter((d) => d.linguagem === id);
    const alvo = ultimoPorLinguagem.current[id] || daLinguagem.find((d) => !progresso[d.id]?.feito)?.id || daLinguagem[0]?.id;
    if (alvo) abrir(alvo);
    else setLinguagem(id);
  };

  const mudarCodigo = (texto: string) => {
    setCodigo(texto);
    setProgresso((atual) => ({ ...atual, [desafio.id]: { ...atual[desafio.id], codigo: texto } }));
  };

  const dicasUsadas = progresso[desafio.id]?.dicas || 0;
  const feito = Boolean(progresso[desafio.id]?.feito);
  const feitosHoje = useMemo(() => {
    const inicio = new Date();
    inicio.setHours(0, 0, 0, 0);
    return data.sessions.filter((s) => s.kind === "Código" && s.createdAt >= inicio.getTime()).length;
  }, [data.sessions]);

  const rodar = async () => {
    setRodando(true);
    setResultados(null);
    setStatus(desafio.linguagem === "python" ? "Preparando o Python (a primeira vez demora um pouco)…" : "Rodando os testes…");
    try {
      const lista =
        desafio.linguagem === "python"
          ? await rodarPython(desafio, codigo)
          : desafio.linguagem === "javascript"
            ? await rodarJs(desafio, codigo)
            : await rodarHtml(desafio, codigo, hostRef.current || document.body);
      setResultados(lista);
      const passou = lista.length > 0 && lista.every((r) => r.ok);
      if (passou && !feito) {
        const xp = feitosHoje < codigosPorDia ? codigoXp(desafio.nivel, dicasUsadas) : 0;
        setProgresso((atual) => ({ ...atual, [desafio.id]: { ...atual[desafio.id], codigo, feito: true } }));
        const session: Session = {
          id: uid("session"),
          userId: user.id,
          subjectId: "oficina",
          title: `Oficina de Código: ${desafio.titulo}`,
          kind: "Código",
          createdAt: Date.now(),
          xpEarned: xp,
          correctAnswers: lista.length,
          questionsAnswered: lista.length,
        };
        update((draft) => ({ ...draft, sessions: [...draft.sessions, session] }));
        window.setTimeout(() => {
          if (xp) floatXp(`+${xp} XP`, botaoRef.current);
          celebrateFrom(botaoRef.current, { count: 26 });
        }, 60);
        mineSays(xp ? "Todos os testes passaram! Programadora orgulhosa aqui 💻" : "Passou! (O XP de código de hoje já bateu o teto.)", "wow");
      } else if (passou) {
        mineSays("Passou de novo. Código redondo!", "happy");
      } else {
        mineSays(`${lista.filter((r) => r.ok).length} de ${lista.length} testes passaram. Olha o que falhou.`, "think");
      }
    } finally {
      setRodando(false);
      setStatus("");
    }
  };

  const proximaDica = () => setProgresso((atual) => ({ ...atual, [desafio.id]: { ...atual[desafio.id], dicas: Math.min(desafio.dicas.length, (atual[desafio.id]?.dicas || 0) + 1) } }));

  const pedirMine = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setDicaMine({ carregando: true, texto: "" });
    const falhas = (resultados || []).filter((r) => !r.ok).slice(0, 3);
    const contexto = [
      `Desafio: ${desafio.titulo} (${desafio.linguagem}, ${desafio.nivel})`,
      `Enunciado: ${desafio.enunciado}`,
      `Exemplo: ${desafio.exemplo}`,
      `Nivel da dica: ${Math.min(3, dicasUsadas + 1)}`,
      `Codigo do aluno:\n${codigo.slice(0, 3000)}`,
      resultados ? `Testes: ${resultados.filter((r) => r.ok).length} de ${resultados.length} passaram.` : "Ele ainda nao rodou os testes.",
      ...falhas.map((f) => `Falhou: ${f.titulo}. Esperado: ${f.esperado ?? "-"}. Obtido: ${f.obtido ?? "-"}`),
    ].join("\n");
    try {
      const texto = await askMineTask({ task: "oficina-dica", prompt: "Me de uma dica para o meu codigo, sem a resposta pronta.", context: contexto, outputTokens: 260 }, { signal: controller.signal, timeoutMs: 45_000 });
      setDicaMine({ carregando: false, texto });
      proximaDica();
    } catch (erro) {
      if (!controller.signal.aborted) setDicaMine({ carregando: false, texto: erro instanceof Error ? erro.message : "A Mine não respondeu agora." });
    }
  };

  const lista = DESAFIOS.filter((d) => d.linguagem === linguagem);
  const total = DESAFIOS.length;
  const feitos = DESAFIOS.filter((d) => progresso[d.id]?.feito).length;
  const passaram = resultados?.filter((r) => r.ok).length || 0;

  return (
    <div className="ofi-page">
      <PageHeader
        eyebrow="Oficina de Código"
        title="Programe e teste no navegador"
        subtitle="Desafios de lógica em Python, JavaScript e HTML/CSS com testes automáticos. A Mine dá dicas sem entregar a resposta, e cada desafio novo vale XP."
      />

      <div className="ofi-grade">
        <aside className="ofi-lado">
          <div className="ofi-placar">
            <Trophy className="h-5 w-5" aria-hidden />
            <span>
              <b>
                {feitos} de {total}
              </b>{" "}
              desafios resolvidos
            </span>
            <i style={{ width: `${(feitos / total) * 100}%` }} aria-hidden />
          </div>
          <div className="ofi-ling" role="tablist" aria-label="Linguagem">
            {LINGUAGENS.map((l) => (
              <button key={l.id} type="button" role="tab" aria-selected={linguagem === l.id} onClick={() => trocarLinguagem(l.id)}>
                {l.nome}
              </button>
            ))}
          </div>
          {NIVEIS.map((nivel) => {
            const doNivel = lista.filter((d) => d.nivel === nivel.id);
            if (!doNivel.length) return null;
            return (
              <section key={nivel.id} className="ofi-nivel">
                <p className="ofi-nivel-nome">{nivel.nome}</p>
                <ul>
                  {doNivel.map((d) => (
                    <li key={d.id}>
                      <button type="button" aria-current={d.id === desafio.id || undefined} onClick={() => abrir(d.id)}>
                        {progresso[d.id]?.feito ? <CheckCircle2 className="h-4 w-4 ofi-ok" aria-label="resolvido" /> : <Circle className="h-4 w-4" aria-hidden />}
                        <span>{d.titulo}</span>
                        <small>+{codigoXp(d.nivel, 0)} XP</small>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </aside>

        <main className="ofi-principal">
          <section className="ofi-enunciado">
            <p className="ofi-tag">
              {LINGUAGENS.find((l) => l.id === desafio.linguagem)?.nome} · {NIVEIS.find((n) => n.id === desafio.nivel)?.nome}
              {feito ? (
                <span className="ofi-feito">
                  <Check className="h-3.5 w-3.5" /> resolvido
                </span>
              ) : null}
            </p>
            <h2>{desafio.titulo}</h2>
            <p>{desafio.enunciado}</p>
            <p className="ofi-exemplo">
              <b>Exemplo:</b> <code>{desafio.exemplo}</code>
            </p>
            {desafio.linguagem === "python" ? <p className="ofi-nota">Leia com input() sem mensagem dentro (ex.: input(), não input("Digite:")) e escreva só a resposta com print().</p> : null}
          </section>

          <div className={`ofi-trabalho ${desafio.linguagem === "html" ? "is-html" : ""}`}>
            <div className="ofi-editor">
              <div className="ofi-editor-topo">
                <Code2 className="h-4 w-4" aria-hidden />
                <span>{desafio.linguagem === "html" ? "index.html" : desafio.linguagem === "python" ? "main.py" : "main.js"}</span>
                <button type="button" className="ofi-mini" onClick={() => mudarCodigo(desafio.inicial)} title="Voltar ao código inicial">
                  <RotateCcw className="h-3.5 w-3.5" /> recomeçar
                </button>
              </div>
              <textarea
                ref={editorRef}
                value={codigo}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                aria-label="Seu código"
                onChange={(e) => mudarCodigo(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Tab" && !e.shiftKey) {
                    e.preventDefault();
                    const alvo = e.currentTarget;
                    const { selectionStart: ini, selectionEnd: fim } = alvo;
                    const novo = `${codigo.slice(0, ini)}    ${codigo.slice(fim)}`;
                    mudarCodigo(novo);
                    window.requestAnimationFrame(() => alvo.setSelectionRange(ini + 4, ini + 4));
                  } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    if (!rodando) void rodar();
                  }
                }}
              />
            </div>
            {desafio.linguagem === "html" ? (
              <div className="ofi-previa">
                <div className="ofi-editor-topo">
                  <span>Prévia</span>
                </div>
                <iframe title="Prévia da página" sandbox="allow-scripts" srcDoc={codigo} />
              </div>
            ) : null}
          </div>

          <div className="ofi-acoes">
            <button ref={botaoRef} type="button" className="ofi-rodar" onClick={rodar} disabled={rodando}>
              {rodando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Rodar testes <kbd>Ctrl+Enter</kbd>
            </button>
            <button type="button" className="ofi-sec" onClick={proximaDica} disabled={dicasUsadas >= desafio.dicas.length}>
              <Lightbulb className="h-4 w-4" /> {dicasUsadas >= desafio.dicas.length ? "Sem mais dicas" : `Dica ${dicasUsadas + 1} de ${desafio.dicas.length}`}
            </button>
            <button type="button" className="ofi-sec" onClick={pedirMine} disabled={dicaMine.carregando}>
              {dicaMine.carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />} Mine, olha meu código
            </button>
            {!feito ? <small className="ofi-xp">vale {codigoXp(desafio.nivel, dicasUsadas)} XP (cada dica tira 3)</small> : null}
          </div>
          {status ? <p className="ofi-status">{status}</p> : null}

          {dicasUsadas || dicaMine.texto ? (
            <section className="ofi-dicas" aria-live="polite">
              {desafio.dicas.slice(0, dicasUsadas).map((dica, i) => (
                <p key={i}>
                  <Lightbulb className="h-4 w-4" aria-hidden /> <b>Dica {i + 1}:</b> {dica}
                </p>
              ))}
              {dicaMine.texto ? (
                <p className="ofi-dica-mine">
                  <Bot className="h-4 w-4" aria-hidden /> <b>Mine:</b> {dicaMine.texto}
                </p>
              ) : null}
            </section>
          ) : null}

          {resultados ? (
            <section className="ofi-resultados" aria-live="polite">
              <p className={`ofi-resumo ${passaram === resultados.length ? "is-ok" : ""}`}>
                {passaram === resultados.length ? "Todos os testes passaram!" : `${passaram} de ${resultados.length} testes passaram`}
              </p>
              <ul>
                {resultados.map((r, i) => (
                  <li key={i} className={r.ok ? "is-ok" : "is-falha"}>
                    <span className="ofi-icone">{r.ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}</span>
                    <div>
                      <strong>{r.titulo}</strong>
                      {!r.ok && (r.esperado !== undefined || r.obtido !== undefined) ? (
                        <div className="ofi-comparar">
                          {r.detalhe ? <p>{r.detalhe}</p> : null}
                          {r.esperado !== undefined ? (
                            <div>
                              <small>esperado</small>
                              <pre>{r.esperado}</pre>
                            </div>
                          ) : null}
                          {r.obtido !== undefined ? (
                            <div>
                              <small>seu programa</small>
                              <pre>{r.obtido}</pre>
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
              {passaram === resultados.length ? (
                <button
                  type="button"
                  className="ofi-sec"
                  onClick={() => {
                    const proximo = DESAFIOS.find((d) => !progresso[d.id]?.feito && d.id !== desafio.id);
                    if (proximo) {
                      setLinguagem(proximo.linguagem);
                      abrir(proximo.id);
                    } else go("ranking");
                  }}
                >
                  Próximo desafio →
                </button>
              ) : null}
            </section>
          ) : null}
          <div ref={hostRef} aria-hidden />
        </main>
      </div>
    </div>
  );
}

export default OficinaView;

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Clock, Flag, Loader2, NotebookTabs, Target, Timer, X } from "lucide-react";
import { MineRichText } from "../chat/MineRichText";
import { mineHeaders } from "../mineAuth";
import { mineSays } from "../caderno";
import {
  AREAS_SIMULADO,
  RITMO_ENEM_SEGUNDOS,
  TAMANHOS_SIMULADO,
  diagnosticoSimulado,
  enemParaQuiz,
  formatarDuracao,
  type Diagnostico,
  type QuestaoEnem,
} from "../../shared/simulado.mjs";
import type { QuizQuestion } from "../../shared/study-parsers.mjs";

/**
 * Simulado ENEM cronometrado: questões oficiais (2009–2023), relógio correndo,
 * cartão-resposta para pular e voltar, tempo gasto em cada questão e, no fim,
 * o diagnóstico por área. Os erros podem ir para o caderno de erros da aba.
 *
 * O simulado em andamento fica no navegador: fechar a aba não perde nada.
 */

type Simulado = {
  id: string;
  area: string; // "misto" ou uma área
  questoes: QuestaoEnem[];
  respostas: Array<string | null>;
  marcadas: boolean[];
  /** Segundos gastos em cada questão (com fração; arredonda só na tela). */
  tempos: number[];
  atual: number;
  inicio: number;
  /** Quando o aluno abriu a questão atual. Fica no estado (e não num ref) para o fechamento ser uma função pura. */
  entrouEm: number;
};

/**
 * Soma ao tempo da questão aberta o que passou desde `entrouEm` e recomeça a
 * contar dali. Pura: o mesmo estado e o mesmo `agora` dão o mesmo resultado,
 * então o Strict Mode pode repetir o atualizador sem perder segundos.
 */
function fecharTempo(simulado: Simulado, agora: number): Simulado {
  const passou = Math.max(0, (agora - (simulado.entrouEm || agora)) / 1000);
  const tempos = [...simulado.tempos];
  tempos[simulado.atual] = (tempos[simulado.atual] || 0) + passou;
  return { ...simulado, tempos, entrouEm: agora };
}

/** Tempo de prova até agora: o já somado mais a questão aberta. É o que o relógio mostra e o que o resultado usa. */
function tempoDecorrido(simulado: Simulado, agora: number) {
  return simulado.tempos.reduce((soma, t) => soma + (t || 0), 0) + Math.max(0, (agora - (simulado.entrouEm || agora)) / 1000);
}

export type FimSimulado = {
  id: string;
  titulo: string;
  area: string;
  diagnostico: Diagnostico;
  erros: Array<{ indice: number; questao: QuizQuestion; marcada: number | null; certa: false; area: string }>;
};

const LETRAS = ["A", "B", "C", "D", "E"];
const chaveSimulado = (userId: string) => `minerva:simulado-enem:${userId}`;

function lerSimulado(userId: string): Simulado | null {
  try {
    const bruto = JSON.parse(localStorage.getItem(chaveSimulado(userId)) || "null");
    if (!bruto || !Array.isArray(bruto.questoes) || !bruto.questoes.length) return null;
    // Retomando: o tempo em que ficou fora da prova (pausado) não conta.
    return { ...bruto, entrouEm: Date.now() };
  } catch {
    return null;
  }
}

function TextoEnem({ texto }: { texto: string }) {
  const partes = texto.split(/!\[[^\]]*\]\((https:\/\/[^)\s]+)\)/);
  return (
    <>
      {partes.map((parte, index) =>
        index % 2 ? (
          <img key={`${parte}-${index}`} src={parte} alt="Figura da questão" loading="lazy" className="sim-figura" />
        ) : parte.trim() ? (
          <MineRichText key={index} text={parte.replace(/!\[[^\]]*\]\([^)]*\)/g, "")} />
        ) : null,
      )}
    </>
  );
}

async function buscar(area: string, quantidade: number, signal: AbortSignal): Promise<QuestaoEnem[]> {
  const response = await fetch("/api/enem", {
    method: "POST",
    headers: mineHeaders(),
    body: JSON.stringify({ disciplina: area, quantidade, simulado: true }),
    signal,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Não consegui buscar as questões do ENEM agora.");
  const lista = (Array.isArray(data.questoes) ? data.questoes : []) as QuestaoEnem[];
  return lista.filter((q) => q.alternativas?.length >= 4 && q.gabarito).map((q) => ({ ...q, area }));
}

export function SimuladoEnem({ userId, onSair, onTerminar }: { userId: string; onSair: () => void; onTerminar: (fim: FimSimulado) => void }) {
  const [simulado, setSimulado] = useState<Simulado | null>(() => lerSimulado(userId));
  const [area, setArea] = useState("misto");
  const [quantidade, setQuantidade] = useState(TAMANHOS_SIMULADO[0]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [agora, setAgora] = useState(Date.now());
  const [confirmarEntrega, setConfirmarEntrega] = useState(false);
  const [fim, setFim] = useState<FimSimulado | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Último estado, para gravar o tempo da questão aberta quando a tela sai (pausar e sair).
  const ultimoRef = useRef<Simulado | null>(simulado);
  ultimoRef.current = simulado;

  useEffect(
    () => () => {
      abortRef.current?.abort();
      const ultimo = ultimoRef.current;
      if (ultimo) localStorage.setItem(chaveSimulado(userId), JSON.stringify(fecharTempo(ultimo, Date.now())));
    },
    [userId],
  );
  useEffect(() => {
    if (simulado) localStorage.setItem(chaveSimulado(userId), JSON.stringify(simulado));
    else localStorage.removeItem(chaveSimulado(userId));
  }, [simulado, userId]);
  useEffect(() => {
    if (!simulado || fim) return;
    const timer = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [simulado, fim]);

  const irPara = (indice: number) => {
    const instante = Date.now();
    setSimulado((atual) => {
      if (!atual) return atual;
      const destino = Math.max(0, Math.min(atual.questoes.length - 1, indice));
      if (destino === atual.atual) return atual;
      return { ...fecharTempo(atual, instante), atual: destino };
    });
  };

  const comecar = async () => {
    setErro("");
    setCarregando(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      let questoes: QuestaoEnem[] = [];
      if (area === "misto") {
        const areas = Object.keys(AREAS_SIMULADO);
        const porArea = Math.ceil(quantidade / areas.length);
        const lotes = await Promise.all(areas.map((item) => buscar(item, porArea, controller.signal).catch(() => [] as QuestaoEnem[])));
        // Intercala as áreas e corta no tamanho pedido.
        for (let i = 0; i < porArea; i += 1) lotes.forEach((lote) => lote[i] && questoes.push(lote[i]));
        questoes = questoes.slice(0, quantidade);
      } else {
        questoes = (await buscar(area, quantidade, controller.signal)).slice(0, quantidade);
      }
      if (questoes.length < Math.min(10, quantidade)) throw new Error("O banco do ENEM devolveu poucas questões agora. Tente de novo em instantes.");
      const agoraInicio = Date.now();
      setSimulado({
        id: `sim-${Date.now().toString(36)}`,
        area,
        questoes,
        respostas: questoes.map(() => null),
        marcadas: questoes.map(() => false),
        tempos: questoes.map(() => 0),
        atual: 0,
        inicio: agoraInicio,
        entrouEm: agoraInicio,
      });
      mineSays("Relógio correndo! Questão difícil? Marca e pula. ⏱️", "happy");
    } catch (error) {
      if (!controller.signal.aborted) setErro(error instanceof Error ? error.message : "Não consegui montar o simulado.");
    } finally {
      setCarregando(false);
    }
  };

  const entregar = () => {
    if (!simulado) return;
    const fechado = fecharTempo(simulado, Date.now());
    const diagnostico = diagnosticoSimulado(fechado.questoes, fechado.respostas, fechado.tempos);
    const titulo = `Simulado ENEM · ${simulado.area === "misto" ? "todas as áreas" : AREAS_SIMULADO[simulado.area]}`;
    // Em branco só vira erro do caderno se ele fez pelo menos metade: simulado
    // abandonado no começo não pode encher o caderno de questões nunca lidas.
    const contaBrancos = diagnostico.emBranco <= diagnostico.total / 2;
    const erros = diagnostico.itens
      .filter((item) => !item.certa && (item.marcada !== null || contaBrancos))
      .map((item) => {
        const questao = enemParaQuiz(fechado.questoes[item.indice]);
        const marcada = item.marcada ? LETRAS.indexOf(item.marcada) : null;
        return { indice: item.indice, questao, marcada: marcada !== null && marcada >= 0 ? marcada : null, certa: false as const, area: fechado.questoes[item.indice].area || "matematica" };
      });
    const resultado: FimSimulado = { id: simulado.id, titulo, area: simulado.area, diagnostico, erros };
    setFim(resultado);
    ultimoRef.current = null;
    setSimulado(null);
    setConfirmarEntrega(false);
    onTerminar(resultado);
    window.scrollTo({ top: 0 });
    if (diagnostico.percentual >= 70) mineSays(`${diagnostico.percentual}% de acerto. Isso é nota de aprovação!`, "wow");
    else mineSays("Agora a parte boa: ver onde travou e estudar isso.", "think");
  };

  // ───────────── tela de resultado ─────────────
  if (fim) return <ResultadoSimulado fim={fim} onSair={onSair} onOutro={() => setFim(null)} />;

  // ───────────── tela de montar ─────────────
  if (!simulado) {
    return (
      <div className="sim">
        <button type="button" className="prv-link" onClick={onSair}>
          <ArrowLeft className="h-4 w-4" /> voltar às provas
        </button>
        <section className="prv-card sim-montar">
          <p className="caderno-note">simulado ENEM</p>
          <h1>Questões oficiais, relógio de verdade</h1>
          <p className="prv-dica">
            Questões reais das provas de 2009 a 2023 com o gabarito oficial. A meta de ritmo é {formatarDuracao(RITMO_ENEM_SEGUNDOS)} por questão. No fim você vê acertos por área, tempo médio e as questões que mais te seguraram.
          </p>
          <p className="prv-label">Área</p>
          <div className="prv-chips" role="radiogroup" aria-label="Área do simulado">
            {[["misto", "Todas as áreas"], ...Object.entries(AREAS_SIMULADO)].map(([id, nome]) => (
              <button key={id} type="button" role="radio" aria-checked={area === id} className={`prv-chip ${area === id ? "is-on" : ""}`} onClick={() => setArea(id)}>
                {nome}
              </button>
            ))}
          </div>
          <p className="prv-label">Tamanho</p>
          <div className="prv-chips" role="radiogroup" aria-label="Quantidade de questões">
            {TAMANHOS_SIMULADO.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={quantidade === n} className={`prv-chip ${quantidade === n ? "is-on" : ""}`} onClick={() => setQuantidade(n)}>
                {n} questões · ~{Math.round((n * RITMO_ENEM_SEGUNDOS) / 60)} min
              </button>
            ))}
          </div>
          {erro ? (
            <p className="prv-erro" role="alert">
              {erro}
            </p>
          ) : null}
          <div className="prv-acoes">
            <button type="button" className="prv-btn caderno-btn-pen" onClick={comecar} disabled={carregando}>
              {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Timer className="h-4 w-4" />} {carregando ? "Buscando questões…" : "Começar simulado"}
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ───────────── prova ─────────────
  const q = simulado.questoes[simulado.atual];
  const decorrido = Math.round(tempoDecorrido(simulado, agora));
  const meta = simulado.questoes.length * RITMO_ENEM_SEGUNDOS;
  const respondidas = simulado.respostas.filter(Boolean).length;
  const marcada = simulado.respostas[simulado.atual];

  return (
    <div className="sim">
      <div className="sim-barra">
        <button type="button" className="prv-link" onClick={onSair} title="O simulado fica salvo; volte quando quiser">
          <ArrowLeft className="h-4 w-4" /> pausar e sair
        </button>
        <span className={`sim-relogio ${decorrido > meta ? "is-estourou" : ""}`} aria-label={`Tempo decorrido ${formatarDuracao(decorrido)}`}>
          <Clock className="h-4 w-4" /> {formatarDuracao(decorrido)} <small>/ meta {formatarDuracao(meta)}</small>
        </span>
        <span className="sim-contagem">
          {respondidas}/{simulado.questoes.length} respondidas
        </span>
      </div>

      <div className="sim-grade">
        <article className="prv-card sim-questao" aria-labelledby="sim-titulo">
          <p className="sim-fonte" id="sim-titulo">
            Questão {simulado.atual + 1} · {q.fonte} · {AREAS_SIMULADO[q.area || ""] || ""}
          </p>
          {q.texto_base ? (
            <div className="sim-texto">
              <TextoEnem texto={q.texto_base} />
            </div>
          ) : null}
          {(q.figuras || []).map((url) => (
            <img key={url} src={url} alt="Figura da questão" loading="lazy" className="sim-figura" />
          ))}
          {q.comando ? <p className="sim-comando">{q.comando}</p> : null}
          <div className="sim-alternativas" role="radiogroup" aria-label={`Alternativas da questão ${simulado.atual + 1}`}>
            {q.alternativas.map((alt) => (
              <button
                key={alt.letra}
                type="button"
                role="radio"
                aria-checked={marcada === alt.letra}
                className={`sim-alt ${marcada === alt.letra ? "is-on" : ""}`}
                onClick={() =>
                  setSimulado((atual) => {
                    if (!atual) return atual;
                    const respostas = [...atual.respostas];
                    respostas[atual.atual] = respostas[atual.atual] === alt.letra ? null : alt.letra;
                    return { ...atual, respostas };
                  })
                }
              >
                <b>{alt.letra}</b>
                <span>
                  {alt.texto ? <MineRichText text={alt.texto} /> : null}
                  {alt.imagem ? <img src={alt.imagem} alt={`Alternativa ${alt.letra}`} loading="lazy" className="sim-figura" /> : null}
                </span>
              </button>
            ))}
          </div>
          <div className="sim-nav">
            <button type="button" className="prv-btn prv-btn-ghost" onClick={() => irPara(simulado.atual - 1)} disabled={simulado.atual === 0}>
              <ArrowLeft className="h-4 w-4" /> Anterior
            </button>
            <button
              type="button"
              className={`prv-btn prv-btn-ghost ${simulado.marcadas[simulado.atual] ? "is-on" : ""}`}
              aria-pressed={simulado.marcadas[simulado.atual]}
              onClick={() =>
                setSimulado((atual) => {
                  if (!atual) return atual;
                  const marcadas = [...atual.marcadas];
                  marcadas[atual.atual] = !marcadas[atual.atual];
                  return { ...atual, marcadas };
                })
              }
            >
              <Flag className="h-4 w-4" /> {simulado.marcadas[simulado.atual] ? "Marcada para revisar" : "Revisar depois"}
            </button>
            {simulado.atual < simulado.questoes.length - 1 ? (
              <button type="button" className="prv-btn caderno-btn-pen" onClick={() => irPara(simulado.atual + 1)}>
                Próxima <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" className="prv-btn caderno-btn-pen" onClick={() => setConfirmarEntrega(true)}>
                <Check className="h-4 w-4" /> Entregar
              </button>
            )}
          </div>
        </article>

        <aside className="prv-card sim-cartao" aria-label="Cartão-resposta">
          <p className="caderno-note">cartão-resposta</p>
          <ol className="sim-bolhas">
            {simulado.questoes.map((_, indice) => (
              <li key={indice}>
                <button
                  type="button"
                  onClick={() => irPara(indice)}
                  className={`${indice === simulado.atual ? "is-atual" : ""} ${simulado.respostas[indice] ? "is-feita" : ""} ${simulado.marcadas[indice] ? "is-revisar" : ""}`}
                  aria-label={`Questão ${indice + 1}${simulado.respostas[indice] ? `, marcou ${simulado.respostas[indice]}` : ", em branco"}${simulado.marcadas[indice] ? ", para revisar" : ""}`}
                  aria-current={indice === simulado.atual || undefined}
                >
                  <span>{indice + 1}</span>
                  <b>{simulado.respostas[indice] || "·"}</b>
                </button>
              </li>
            ))}
          </ol>
          <p className="prv-dica sim-legenda">
            <i className="is-feita" /> respondida <i className="is-revisar" /> revisar
          </p>
          {confirmarEntrega ? (
            <div className="sim-confirma" role="alertdialog" aria-label="Confirmar entrega">
              <p>
                {simulado.questoes.length - respondidas ? `Ainda há ${simulado.questoes.length - respondidas} em branco. ` : ""}Entregar agora?
              </p>
              <div className="prv-acoes">
                <button type="button" className="prv-btn caderno-btn-pen" onClick={entregar}>
                  <Check className="h-4 w-4" /> Entregar
                </button>
                <button type="button" className="prv-btn prv-btn-ghost" onClick={() => setConfirmarEntrega(false)}>
                  <X className="h-4 w-4" /> Continuar
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="prv-btn prv-btn-ghost sim-entregar" onClick={() => setConfirmarEntrega(true)}>
              <Check className="h-4 w-4" /> Entregar simulado
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}

function ResultadoSimulado({ fim, onSair, onOutro }: { fim: FimSimulado; onSair: () => void; onOutro: () => void }) {
  const d = fim.diagnostico;
  const ritmoTexto = useMemo(
    () =>
      ({
        "no-ritmo": "No ritmo do ENEM",
        "um-pouco-lento": "Um pouco acima do ritmo",
        lento: "Bem acima do ritmo",
        "sem-tempo": "—",
      })[d.ritmo],
    [d.ritmo],
  );
  return (
    <div className="sim">
      <section className="prv-card sim-resultado">
        <p className="caderno-note">{fim.titulo}</p>
        <h1>
          {d.acertos} de {d.total} <small>({d.percentual}%)</small>
        </h1>
        <div className="sim-numeros">
          <span>
            <Clock className="h-4 w-4" /> {formatarDuracao(d.tempoTotal)} no total
          </span>
          <span>
            <Timer className="h-4 w-4" /> {formatarDuracao(d.media)} por questão · {ritmoTexto}
          </span>
          <span>
            <Target className="h-4 w-4" /> {d.emBranco} em branco
          </span>
        </div>

        <h2>Por área</h2>
        <ul className="sim-areas">
          {d.areas.map((a) => (
            <li key={a.area}>
              <span className="sim-area-nome">{a.nome}</span>
              <span className="sim-area-barra" aria-hidden>
                <i style={{ width: `${a.percentual}%` }} />
              </span>
              <b>
                {a.acertos}/{a.total}
              </b>
              <small>{formatarDuracao(a.mediaTempo)}/questão</small>
            </li>
          ))}
        </ul>

        {d.lentas.length ? (
          <>
            <h2>Onde o relógio mais correu</h2>
            <ul className="sim-lentas">
              {d.lentas.map((item) => (
                <li key={item.indice}>
                  Questão {item.indice + 1}: {formatarDuracao(item.tempo)} {item.certa ? "· acertou" : "· errou"}
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {d.dicas.length ? (
          <ul className="sim-dicas">
            {d.dicas.map((dica) => (
              <li key={dica}>💡 {dica}</li>
            ))}
          </ul>
        ) : null}

        {fim.erros.length ? (
          <p className="prv-dica">
            <NotebookTabs className="inline h-4 w-4" /> {fim.erros.length} {fim.erros.length === 1 ? "questão foi" : "questões foram"} para o caderno de erros, com o gabarito oficial, prontas para estudar.
          </p>
        ) : null}
        <div className="prv-acoes">
          <button type="button" className="prv-btn caderno-btn-pen" onClick={onSair}>
            <NotebookTabs className="h-4 w-4" /> Ir ao caderno de erros
          </button>
          <button type="button" className="prv-btn prv-btn-ghost" onClick={onOutro}>
            <Timer className="h-4 w-4" /> Outro simulado
          </button>
        </div>
      </section>
    </div>
  );
}

import React, { useMemo, useState } from "react";
import { BookMarked, Check, Copy, LineChart, Search } from "lucide-react";
import { EIXOS_REPERTORIO, TIPOS_REPERTORIO, buscarRepertorios, eixoDoBanco, evolucaoCompetencias } from "../../shared/repertorios.mjs";
import { competencias } from "../../shared/redacao.mjs";
import type { Session } from "../main";
import "./redacao-extras.css";

/**
 * Peças novas da aba Redação (dez/2026):
 *  - EvolucaoCompetencias: gráfico C1–C5 ao longo das redações corrigidas.
 *  - BancoRepertorios: leis, pensadores, livros, filmes e fatos por eixo,
 *    para consultar sem sair da folha.
 */

const CORES_C = ["#2563eb", "#dc2626", "#059669", "#d97706", "#7c3aed"];

export function EvolucaoCompetencias({ historico }: { historico: Session[] }) {
  const evolucao = useMemo(() => evolucaoCompetencias(historico.map((item) => item.notas || [])), [historico]);
  const [destaque, setDestaque] = useState<number | null>(null);
  if (!evolucao.total) return null;

  const W = 420;
  const H = 180;
  const margem = { esq: 30, dir: 10, topo: 10, base: 22 };
  const n = evolucao.total;
  const px = (i: number) => margem.esq + (n === 1 ? (W - margem.esq - margem.dir) / 2 : (i / (n - 1)) * (W - margem.esq - margem.dir));
  const py = (nota: number) => margem.topo + (1 - nota / 200) * (H - margem.topo - margem.base);

  return (
    <section className="red-card rex-evolucao" aria-label="Evolução das competências">
      <div className="red-card-top">
        <p className="caderno-note">
          <LineChart className="mr-1 inline h-4 w-4" /> evolução C1 a C5
        </p>
        <span className="rex-total">{n} {n === 1 ? "redação" : "redações"}</span>
      </div>
      {evolucao.resumo ? <p className="rex-resumo">{evolucao.resumo}.</p> : null}
      <svg viewBox={`0 0 ${W} ${H}`} className="rex-grafico" role="img" aria-label={`Notas por competência nas últimas ${n} redações`}>
        {[0, 40, 80, 120, 160, 200].map((nota) => (
          <g key={nota}>
            <line x1={margem.esq} x2={W - margem.dir} y1={py(nota)} y2={py(nota)} className="rex-grade" />
            <text x={margem.esq - 6} y={py(nota) + 3} className="rex-eixo" textAnchor="end">
              {nota}
            </text>
          </g>
        ))}
        {evolucao.competencias.map((c, indice) => {
          const apagada = destaque !== null && destaque !== c.id;
          const d = c.serie.map((nota, i) => `${i ? "L" : "M"}${px(i).toFixed(1)},${py(nota).toFixed(1)}`).join(" ");
          return (
            <g key={c.id} opacity={apagada ? 0.15 : 1}>
              <path d={d} fill="none" stroke={CORES_C[indice]} strokeWidth={destaque === c.id ? 3.5 : 2.2} strokeLinejoin="round" strokeLinecap="round" />
              {c.serie.map((nota, i) => (
                <circle key={i} cx={px(i)} cy={py(nota)} r={destaque === c.id ? 4 : 2.8} fill={CORES_C[indice]} />
              ))}
            </g>
          );
        })}
        {evolucao.competencias[0].serie.map((_, i) => (
          <text key={i} x={px(i)} y={H - 6} className="rex-eixo" textAnchor="middle">
            {i + 1}ª
          </text>
        ))}
      </svg>
      <ul className="rex-legenda">
        {evolucao.competencias.map((c, indice) => (
          <li key={c.id}>
            <button
              type="button"
              aria-pressed={destaque === c.id}
              onClick={() => setDestaque(destaque === c.id ? null : c.id)}
              className={evolucao.maisFraca === c.id ? "is-fraca" : ""}
              title={competencias[indice].texto}
            >
              <i style={{ background: CORES_C[indice] }} aria-hidden />
              <b>C{c.id}</b> {competencias[indice].curta}
              <span className="rex-num">
                {n > 1 ? `${c.primeira} → ${c.ultima}` : c.ultima}
                {c.travada ? " · parada" : ""}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BancoRepertorios({ eixoInicial = "", compacto = false }: { eixoInicial?: string; compacto?: boolean }) {
  const [eixo, setEixo] = useState(() => eixoDoBanco(eixoInicial));
  const [tipo, setTipo] = useState("");
  const [busca, setBusca] = useState("");
  const [copiado, setCopiado] = useState("");
  const lista = useMemo(() => buscarRepertorios({ eixo, tipo, busca }), [eixo, tipo, busca]);

  const copiar = async (id: string, texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(id);
      window.setTimeout(() => setCopiado(""), 1500);
    } catch {
      /* sem permissão: segue sem copiar */
    }
  };

  return (
    <details className={`red-card rex-banco ${compacto ? "is-compacto" : ""}`} open={!compacto}>
      <summary>
        <BookMarked className="h-4 w-4" aria-hidden /> Banco de repertórios <small>{lista.length}</small>
      </summary>
      <label className="rex-busca">
        <Search className="h-4 w-4" aria-hidden />
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar: vacina, redes, racismo…" aria-label="Buscar repertório" />
      </label>
      <div className="rex-chips" role="group" aria-label="Eixo temático">
        {["", ...EIXOS_REPERTORIO].map((item) => (
          <button key={item || "todos"} type="button" aria-pressed={eixo === item} onClick={() => setEixo(item)}>
            {item || "Todos"}
          </button>
        ))}
      </div>
      <div className="rex-chips is-tipo" role="group" aria-label="Tipo de repertório">
        {["", ...TIPOS_REPERTORIO].map((item) => (
          <button key={item || "todos"} type="button" aria-pressed={tipo === item} onClick={() => setTipo(item)}>
            {item || "Qualquer tipo"}
          </button>
        ))}
      </div>
      <ul className="rex-lista">
        {lista.map((item) => (
          <li key={item.id}>
            <p className="rex-tipo">{item.tipo}</p>
            <p className="rex-titulo">{item.titulo}</p>
            <p className="rex-texto">{item.texto}</p>
            <p className="rex-uso">
              <b>Como usar:</b> {item.uso}
            </p>
            <button type="button" className="rex-copiar" onClick={() => copiar(item.id, `${item.titulo}: ${item.texto}`)}>
              {copiado === item.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copiado === item.id ? "copiado" : "copiar"}
            </button>
          </li>
        ))}
        {!lista.length ? <li className="rex-vazio">Nada com esse filtro. Tente outro eixo ou palavra.</li> : null}
      </ul>
    </details>
  );
}

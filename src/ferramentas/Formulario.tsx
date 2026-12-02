import React, { useMemo, useState } from "react";
import { Bot, Search } from "lucide-react";
import { FORMULAS, MATERIAS_FORMULAS, buscarFormulas, resolverFormula, type Formula } from "../../shared/formulas.mjs";

/**
 * Formulário vivo ("cola do bem"): o aluno acha a fórmula, escolhe qual letra
 * quer descobrir, preenche as outras e vê o passo a passo como no caderno.
 * A conta é exata porque cada fórmula já vem isolada para cada letra
 * (shared/formulas.mjs).
 */
export function Formulario({ askMine }: { askMine: (text: string) => void }) {
  const [busca, setBusca] = useState("");
  const [materia, setMateria] = useState("");
  const [abertaId, setAbertaId] = useState<string>(FORMULAS[0].id);
  const lista = useMemo(() => buscarFormulas(busca, materia), [busca, materia]);
  const aberta = FORMULAS.find((f) => f.id === abertaId) || FORMULAS[0];

  return (
    <div className="form-vivo">
      <aside className="form-lista graf-cartao">
        <label className="form-busca">
          <Search className="h-4 w-4" aria-hidden />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar: velocidade, mol, juros…" aria-label="Buscar fórmula" />
        </label>
        <div className="form-filtros" role="group" aria-label="Matéria">
          {["", ...MATERIAS_FORMULAS].map((m) => (
            <button key={m || "todas"} type="button" aria-pressed={materia === m} onClick={() => setMateria(m)}>
              {m || "Todas"}
            </button>
          ))}
        </div>
        <ul>
          {lista.map((f) => (
            <li key={f.id}>
              <button type="button" aria-current={f.id === aberta.id || undefined} onClick={() => setAbertaId(f.id)}>
                <strong>{f.nome}</strong>
                <small>
                  {f.materia} · {f.assunto}
                </small>
                <code>{f.equacao}</code>
              </button>
            </li>
          ))}
          {!lista.length ? <li className="form-vazio">Nenhuma fórmula com esse nome. Tente outra palavra.</li> : null}
        </ul>
      </aside>
      <FormulaAberta key={aberta.id} formula={aberta} askMine={askMine} />
    </div>
  );
}

function FormulaAberta({ formula, askMine }: { formula: Formula; askMine: (text: string) => void }) {
  const alvos = Object.keys(formula.resolve);
  const [alvo, setAlvo] = useState(alvos[0]);
  const [valores, setValores] = useState<Record<string, string>>({});
  const precisa = formula.vars.filter((v) => v.id !== alvo && new RegExp(`\\b${v.id}\\b`).test(formula.resolve[alvo]));
  const preenchidas = precisa.every((v) => (valores[v.id] || "").trim());
  const resultado = preenchidas ? resolverFormula(formula, alvo, valores) : null;
  const nomeAlvo = formula.vars.find((v) => v.id === alvo)?.nome || alvo;

  return (
    <section className="form-aberta graf-cartao" aria-labelledby="form-titulo">
      <p className="form-materia">
        {formula.materia} · {formula.assunto}
      </p>
      <h3 id="form-titulo">{formula.nome}</h3>
      <p className="form-equacao">{formula.equacao}</p>

      <fieldset className="form-alvo">
        <legend>Quero descobrir</legend>
        {alvos.map((id) => {
          const v = formula.vars.find((item) => item.id === id);
          return (
            <button key={id} type="button" aria-pressed={alvo === id} onClick={() => setAlvo(id)}>
              {v?.nome || id}
            </button>
          );
        })}
      </fieldset>

      <div className="form-campos">
        {precisa.map((v) => (
          <label key={v.id}>
            <span>
              {v.nome} <code>{v.id}</code>
            </span>
            <span className="form-entrada">
              <input
                value={valores[v.id] || ""}
                onChange={(e) => setValores((atual) => ({ ...atual, [v.id]: e.target.value }))}
                inputMode="decimal"
                placeholder="0"
                autoComplete="off"
              />
              {v.unidade ? <em>{v.unidade}</em> : null}
            </span>
          </label>
        ))}
      </div>

      <div className="form-resultado" aria-live="polite">
        {!preenchidas ? (
          <p className="form-espera">Preencha os valores para ver a conta montada.</p>
        ) : resultado && resultado.ok ? (
          <>
            <ol className="form-passos">
              <li>
                <small>Isola {nomeAlvo}</small>
                <code>{resultado.passos[0]}</code>
              </li>
              <li>
                <small>Troca as letras pelos valores</small>
                <code>{resultado.passos[1]}</code>
              </li>
              <li>
                <small>Resultado</small>
                <strong>{resultado.passos[2]}</strong>
              </li>
            </ol>
            <button
              type="button"
              className="graf-mine"
              onClick={() =>
                askMine(
                  `Usei a fórmula ${formula.nome} (${formula.equacao}) e achei ${nomeAlvo} = ${resultado.texto} com ${precisa
                    .map((v) => `${v.nome} = ${valores[v.id]} ${v.unidade}`.trim())
                    .join(", ")}. Me explica o raciocínio e quando usar essa fórmula numa questão.`,
                )
              }
            >
              <Bot className="h-4 w-4" /> Pedir à Mine para explicar
            </button>
          </>
        ) : (
          <p className="form-erro">{resultado && !resultado.ok ? resultado.erro : ""}</p>
        )}
      </div>
      {formula.dica ? <p className="form-dica">💡 {formula.dica}</p> : null}
      <p className="graf-nota">Aceita vírgula e conta pronta: "3*10^8", "0,05", "72/3,6".</p>
    </section>
  );
}

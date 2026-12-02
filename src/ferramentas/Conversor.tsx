import React, { useState } from "react";
import { ArrowLeftRight, Copy } from "lucide-react";
import { CONSTANTES, GRANDEZAS, converter } from "../../shared/conversor.mjs";
import { evaluate, tidyNumber } from "../../shared/calc.mjs";

/** Conversor de unidades (velocidade, temperatura, energia…) e constantes de prova. */
export function Conversor() {
  const [grandezaId, setGrandezaId] = useState("velocidade");
  const grandeza = GRANDEZAS.find((g) => g.id === grandezaId) || GRANDEZAS[0];
  const [de, setDe] = useState(grandeza.unidades[1]?.id || grandeza.unidades[0].id);
  const [para, setPara] = useState(grandeza.unidades[0].id);
  const [valor, setValor] = useState("72");
  const [copiada, setCopiada] = useState("");

  let numero = NaN;
  try {
    numero = valor.trim() ? evaluate(valor.replace(",", ".")) : NaN;
  } catch {
    numero = NaN;
  }
  const resultado = converter(grandeza.id, numero, de, para);
  const simbolo = (id: string) => grandeza.unidades.find((u) => u.id === id)?.simbolo || id;
  const br = (n: number) => (Number.isFinite(n) ? tidyNumber(n).replace(".", ",") : "—");

  const trocarGrandeza = (id: string) => {
    const nova = GRANDEZAS.find((g) => g.id === id) || GRANDEZAS[0];
    setGrandezaId(nova.id);
    setDe(nova.unidades[0].id);
    setPara(nova.unidades[1]?.id || nova.unidades[0].id);
  };

  const copiar = async (texto: string, id: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiada(id);
      window.setTimeout(() => setCopiada(""), 1400);
    } catch {
      /* sem permissão de área de transferência: só não copia */
    }
  };

  return (
    <div className="conv">
      <section className="graf-cartao conv-principal">
        <div className="form-filtros" role="group" aria-label="Grandeza">
          {GRANDEZAS.map((g) => (
            <button key={g.id} type="button" aria-pressed={g.id === grandeza.id} onClick={() => trocarGrandeza(g.id)}>
              {g.nome}
            </button>
          ))}
        </div>
        <div className="conv-linha">
          <label>
            <span>Valor</span>
            <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" aria-label="Valor a converter" />
          </label>
          <label>
            <span>De</span>
            <select value={de} onChange={(e) => setDe(e.target.value)}>
              {grandeza.unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome} ({u.simbolo})
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="graf-icone conv-trocar" aria-label="Inverter unidades" onClick={() => { setDe(para); setPara(de); }}>
            <ArrowLeftRight className="h-5 w-5" />
          </button>
          <label>
            <span>Para</span>
            <select value={para} onChange={(e) => setPara(e.target.value)}>
              {grandeza.unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome} ({u.simbolo})
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="conv-resultado" aria-live="polite">
          {br(numero)} {simbolo(de)} = <strong>{br(resultado)} {simbolo(para)}</strong>
        </p>
        {grandeza.dica ? <p className="form-dica">💡 {grandeza.dica}</p> : null}
        <details className="conv-todas">
          <summary>Ver em todas as unidades</summary>
          <ul>
            {grandeza.unidades.map((u) => (
              <li key={u.id}>
                <span>{u.nome}</span>
                <strong>
                  {br(converter(grandeza.id, numero, de, u.id))} {u.simbolo}
                </strong>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section className="graf-cartao">
        <h3>Constantes que caem em prova</h3>
        <ul className="conv-constantes">
          {CONSTANTES.map((c) => {
            const texto = `${tidyNumber(c.valor).replace(".", ",")} ${c.unidade}`;
            return (
              <li key={c.id}>
                <span className="conv-simbolo">{c.simbolo}</span>
                <span>
                  <strong>{c.nome}</strong>
                  <small>
                    {texto}
                    {c.nota ? ` · ${c.nota}` : ""}
                  </small>
                </span>
                <button type="button" className="graf-icone" aria-label={`Copiar ${c.nome}`} onClick={() => copiar(String(c.valor), c.id)}>
                  {copiada === c.id ? "✓" : <Copy className="h-4 w-4" />}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

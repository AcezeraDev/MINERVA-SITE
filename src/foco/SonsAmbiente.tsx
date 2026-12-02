import React, { useEffect, useState } from "react";
import { CloudRain, Coffee, Library, Volume2, VolumeX, Waves, Wind } from "lucide-react";
import "./sons-ambiente.css";

/**
 * Sons de ambiente do Foco (dez/2026), gerados na hora com Web Audio: nada de
 * arquivo para baixar, nem YouTube aberto em outra aba. O som é um motor único
 * do módulo, então continua tocando se o aluno trocar de tela do site.
 *
 *  - marrom: ruído marrom (integração do branco), grave e constante;
 *  - chuva: ruído rosa filtrado + pingos curtos aleatórios;
 *  - café: murmúrio (ruído em banda de voz com volume ondulando) + tilintar;
 *  - biblioteca: ar-condicionado bem baixo + folha virando de vez em quando;
 *  - vento: ruído com filtro que passeia devagar.
 */

export type SomId = "marrom" | "chuva" | "cafe" | "biblioteca" | "vento";

const SONS: Array<{ id: SomId; nome: string; icone: typeof Waves }> = [
  { id: "chuva", nome: "Chuva", icone: CloudRain },
  { id: "biblioteca", nome: "Biblioteca", icone: Library },
  { id: "cafe", nome: "Café", icone: Coffee },
  { id: "marrom", nome: "Ruído marrom", icone: Waves },
  { id: "vento", nome: "Vento", icone: Wind },
];

const PREFS = "minerva:foco-som";

type Motor = { ctx: AudioContext; mestre: GainNode; parar: () => void; som: SomId };
let motor: Motor | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((fn) => fn());

function bufferDeRuido(ctx: AudioContext, tipo: "branco" | "rosa" | "marrom", segundos = 4) {
  const tamanho = Math.floor(ctx.sampleRate * segundos);
  const buffer = ctx.createBuffer(2, tamanho, ctx.sampleRate);
  for (let canal = 0; canal < 2; canal += 1) {
    const dados = buffer.getChannelData(canal);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, ultimo = 0;
    for (let i = 0; i < tamanho; i += 1) {
      const branco = Math.random() * 2 - 1;
      if (tipo === "branco") dados[i] = branco * 0.5;
      else if (tipo === "marrom") {
        ultimo = (ultimo + 0.02 * branco) / 1.02;
        dados[i] = ultimo * 3.5;
      } else {
        // Filtro de Paul Kellet para ruído rosa.
        b0 = 0.99886 * b0 + branco * 0.0555179;
        b1 = 0.99332 * b1 + branco * 0.0750759;
        b2 = 0.969 * b2 + branco * 0.153852;
        b3 = 0.8665 * b3 + branco * 0.3104856;
        b4 = 0.55 * b4 + branco * 0.5329522;
        b5 = -0.7616 * b5 - branco * 0.016898;
        dados[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + branco * 0.5362) * 0.11;
        b6 = branco * 0.115926;
      }
    }
  }
  return buffer;
}

function fonteEmLoop(ctx: AudioContext, buffer: AudioBuffer) {
  const fonte = ctx.createBufferSource();
  fonte.buffer = buffer;
  fonte.loop = true;
  fonte.start();
  return fonte;
}

/** Estalo curto de ruído filtrado (pingo, tilintar, folha). */
function estalo(ctx: AudioContext, destino: AudioNode, ruido: AudioBuffer, { freq, q, duracao, volume }: { freq: number; q: number; duracao: number; volume: number }) {
  const fonte = ctx.createBufferSource();
  fonte.buffer = ruido;
  const filtro = ctx.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.frequency.value = freq;
  filtro.Q.value = q;
  const ganho = ctx.createGain();
  const t = ctx.currentTime;
  ganho.gain.setValueAtTime(0.0001, t);
  ganho.gain.exponentialRampToValueAtTime(volume, t + 0.005);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
  fonte.connect(filtro).connect(ganho).connect(destino);
  fonte.start(t, Math.random() * 3);
  fonte.stop(t + duracao + 0.05);
}

function montar(ctx: AudioContext, destino: AudioNode, som: SomId): () => void {
  const timers: number[] = [];
  const fontes: AudioScheduledSourceNode[] = [];
  const repetir = (fn: () => void, min: number, max: number) => {
    const agendar = () => {
      timers.push(window.setTimeout(() => {
        fn();
        agendar();
      }, min + Math.random() * (max - min)));
    };
    agendar();
  };

  if (som === "marrom") {
    const f = fonteEmLoop(ctx, bufferDeRuido(ctx, "marrom"));
    const passa = ctx.createBiquadFilter();
    passa.type = "lowpass";
    passa.frequency.value = 900;
    f.connect(passa).connect(destino);
    fontes.push(f);
  } else if (som === "chuva") {
    const rosa = bufferDeRuido(ctx, "rosa");
    const f = fonteEmLoop(ctx, rosa);
    const passa = ctx.createBiquadFilter();
    passa.type = "lowpass";
    passa.frequency.value = 5200;
    const alta = ctx.createBiquadFilter();
    alta.type = "highpass";
    alta.frequency.value = 280;
    const g = ctx.createGain();
    g.gain.value = 0.9;
    f.connect(alta).connect(passa).connect(g).connect(destino);
    fontes.push(f);
    const branco = bufferDeRuido(ctx, "branco", 2);
    repetir(() => estalo(ctx, destino, branco, { freq: 2500 + Math.random() * 3500, q: 6, duracao: 0.04 + Math.random() * 0.05, volume: 0.05 + Math.random() * 0.12 }), 25, 140);
  } else if (som === "cafe") {
    const rosa = bufferDeRuido(ctx, "rosa");
    const f = fonteEmLoop(ctx, rosa);
    const voz = ctx.createBiquadFilter();
    voz.type = "bandpass";
    voz.frequency.value = 520;
    voz.Q.value = 0.9;
    const murmurio = ctx.createGain();
    murmurio.gain.value = 0.55;
    // O volume do murmúrio sobe e desce como conversa de mesa vizinha.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.35;
    const lfoGanho = ctx.createGain();
    lfoGanho.gain.value = 0.25;
    lfo.connect(lfoGanho).connect(murmurio.gain);
    lfo.start();
    f.connect(voz).connect(murmurio).connect(destino);
    fontes.push(f, lfo);
    const branco = bufferDeRuido(ctx, "branco", 2);
    repetir(() => estalo(ctx, destino, branco, { freq: 3800 + Math.random() * 2500, q: 40, duracao: 0.25, volume: 0.04 + Math.random() * 0.05 }), 2500, 9000);
  } else if (som === "biblioteca") {
    const f = fonteEmLoop(ctx, bufferDeRuido(ctx, "marrom"));
    const passa = ctx.createBiquadFilter();
    passa.type = "lowpass";
    passa.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.value = 0.45;
    f.connect(passa).connect(g).connect(destino);
    fontes.push(f);
    const rosa = bufferDeRuido(ctx, "rosa", 2);
    repetir(() => estalo(ctx, destino, rosa, { freq: 1800 + Math.random() * 1500, q: 0.8, duracao: 0.35 + Math.random() * 0.3, volume: 0.05 + Math.random() * 0.05 }), 6000, 16000);
  } else {
    const f = fonteEmLoop(ctx, bufferDeRuido(ctx, "rosa"));
    const filtro = ctx.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = 700;
    filtro.Q.value = 0.7;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGanho = ctx.createGain();
    lfoGanho.gain.value = 450;
    lfo.connect(lfoGanho).connect(filtro.frequency);
    lfo.start();
    f.connect(filtro).connect(destino);
    fontes.push(f, lfo);
  }

  return () => {
    timers.forEach((timer) => window.clearTimeout(timer));
    fontes.forEach((fonte) => {
      try {
        fonte.stop();
      } catch {
        /* já parada */
      }
    });
  };
}

function lerPrefs(): { som?: SomId; volume?: number } {
  try {
    return JSON.parse(localStorage.getItem(PREFS) || "{}");
  } catch {
    return {};
  }
}

export function tocarSom(som: SomId, volume: number) {
  pararSom();
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  const mestre = ctx.createGain();
  mestre.gain.setValueAtTime(0, ctx.currentTime);
  mestre.gain.linearRampToValueAtTime(volume, ctx.currentTime + 1.2);
  mestre.connect(ctx.destination);
  const parar = montar(ctx, mestre, som);
  motor = { ctx, mestre, parar, som };
  avisar();
}

export function pararSom() {
  if (!motor) return;
  const atual = motor;
  motor = null;
  const t = atual.ctx.currentTime;
  atual.mestre.gain.cancelScheduledValues(t);
  atual.mestre.gain.setValueAtTime(atual.mestre.gain.value, t);
  atual.mestre.gain.linearRampToValueAtTime(0, t + 0.4);
  window.setTimeout(() => {
    atual.parar();
    void atual.ctx.close();
  }, 450);
  avisar();
}

function ajustarVolume(volume: number) {
  if (!motor) return;
  motor.mestre.gain.setTargetAtTime(volume, motor.ctx.currentTime, 0.1);
}

export function SonsAmbiente() {
  const [, setVersao] = useState(0);
  const [volume, setVolume] = useState(() => lerPrefs().volume ?? 0.5);
  useEffect(() => {
    const ouvir = () => setVersao((v) => v + 1);
    ouvintes.add(ouvir);
    return () => {
      ouvintes.delete(ouvir);
    };
  }, []);
  const tocando = motor?.som ?? null;

  const escolher = (som: SomId) => {
    if (tocando === som) pararSom();
    else tocarSom(som, volume);
    try {
      localStorage.setItem(PREFS, JSON.stringify({ som, volume }));
    } catch {
      /* sem armazenamento */
    }
  };

  return (
    <div className="sons-amb">
      <div className="sons-amb__topo">
        <strong>Sons de ambiente</strong>
        <small>gerados aqui mesmo, sem abrir outra aba</small>
      </div>
      <div className="sons-amb__lista" role="group" aria-label="Som de ambiente">
        {SONS.map((item) => {
          const Icone = item.icone;
          const ligado = tocando === item.id;
          return (
            <button key={item.id} type="button" aria-pressed={ligado} className={ligado ? "is-on" : ""} onClick={() => escolher(item.id)}>
              <Icone className="h-5 w-5" aria-hidden />
              <span>{item.nome}</span>
              {ligado ? <i className="sons-amb__onda" aria-hidden><b /><b /><b /></i> : null}
            </button>
          );
        })}
      </div>
      <label className="sons-amb__volume">
        {volume === 0 ? <VolumeX className="h-4 w-4" aria-hidden /> : <Volume2 className="h-4 w-4" aria-hidden />}
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          aria-label="Volume do som de ambiente"
          onChange={(event) => {
            const valor = Number(event.target.value);
            setVolume(valor);
            ajustarVolume(valor);
            try {
              localStorage.setItem(PREFS, JSON.stringify({ ...lerPrefs(), volume: valor }));
            } catch {
              /* sem armazenamento */
            }
          }}
        />
      </label>
      {tocando ? (
        <button type="button" className="sons-amb__parar" onClick={pararSom}>
          Parar o som
        </button>
      ) : null}
    </div>
  );
}

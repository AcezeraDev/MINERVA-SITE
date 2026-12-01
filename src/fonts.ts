// As seis letras do caderno servidas pelo próprio site (antes vinham do
// Google Fonts): sem pedido a outro domínio no primeiro carregamento, sem
// depender de rede de terceiros e com cache junto do resto do app.
//
// Usamos apenas o subset `latin` (cobre todo o português com acentos e ç),
// evitando empacotar centenas de KB de alfabetos não usados (ex.: Devanagari).
//
// - Anybody (títulos): variável em peso e largura, por isso o corte "standard".
// - Atkinson Hyperlegible Next (texto): variável em peso.
// - DM Mono (números e rótulos), Gochi Hand, Kalam e Patrick Hand (letra à mão).
import "@fontsource-variable/anybody/standard.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource/dm-mono/latin-400.css";
import "@fontsource/dm-mono/latin-500.css";
import "@fontsource/gochi-hand/latin-400.css";
import "@fontsource/kalam/latin-400.css";
import "@fontsource/kalam/latin-700.css";
import "@fontsource/patrick-hand/latin-400.css";

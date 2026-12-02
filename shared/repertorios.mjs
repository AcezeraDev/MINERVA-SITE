/**
 * Banco de repertórios socioculturais da aba Redação (dez/2026).
 *
 * Repertório "legitimado" que costuma funcionar no ENEM: leis, autores,
 * livros, filmes e fatos. Cada item traz a ideia em uma frase e uma dica de
 * como encaixar no parágrafo (`uso`). Tudo conferido; nada de citação
 * inventada: quando a frase não é literal, o texto diz "defende que".
 */

export const EIXOS_REPERTORIO = ["Educação", "Tecnologia", "Meio ambiente", "Saúde", "Cidadania", "Cultura"];
export const TIPOS_REPERTORIO = ["Lei", "Pensador", "Livro", "Filme", "Fato histórico", "Dado"];

/** @type {Array<{ id: string; eixos: string[]; tipo: string; titulo: string; texto: string; uso: string }>} */
export const REPERTORIOS = [
  // ── Leis ──
  { id: "cf-205", eixos: ["Educação", "Cidadania"], tipo: "Lei", titulo: "Constituição Federal, art. 205", texto: "A educação é direito de todos e dever do Estado e da família, visando ao pleno desenvolvimento da pessoa, ao preparo para a cidadania e à qualificação para o trabalho.", uso: "Abra a introdução mostrando que a lei garante, mas a realidade não cumpre." },
  { id: "cf-196", eixos: ["Saúde", "Cidadania"], tipo: "Lei", titulo: "Constituição Federal, art. 196", texto: "A saúde é direito de todos e dever do Estado, garantida por políticas sociais e econômicas.", uso: "Bom contraste com filas do SUS, falta de saneamento ou saúde mental sem atendimento." },
  { id: "cf-225", eixos: ["Meio ambiente", "Cidadania"], tipo: "Lei", titulo: "Constituição Federal, art. 225", texto: "Todos têm direito ao meio ambiente ecologicamente equilibrado, e cabe ao poder público e à coletividade defendê-lo para as presentes e futuras gerações.", uso: "Serve para qualquer tema ambiental; o \"coletividade\" ajuda a dividir a responsabilidade na proposta." },
  { id: "cf-5", eixos: ["Cidadania"], tipo: "Lei", titulo: "Constituição Federal, art. 5º", texto: "Todos são iguais perante a lei, sem distinção de qualquer natureza.", uso: "Base para temas de preconceito, desigualdade e acesso a direitos." },
  { id: "eca", eixos: ["Educação", "Cidadania"], tipo: "Lei", titulo: "Estatuto da Criança e do Adolescente (Lei 8.069/1990)", texto: "Garante proteção integral a crianças e adolescentes, com prioridade absoluta em direitos como educação, saúde e convivência familiar.", uso: "Temas de trabalho infantil, evasão escolar, violência e exposição de menores nas redes." },
  { id: "lgpd", eixos: ["Tecnologia", "Cidadania"], tipo: "Lei", titulo: "Lei Geral de Proteção de Dados (Lei 13.709/2018)", texto: "Regula o uso de dados pessoais por empresas e governo, exigindo finalidade clara e consentimento.", uso: "Temas de privacidade, algoritmos e venda de dados." },
  { id: "marco-civil", eixos: ["Tecnologia"], tipo: "Lei", titulo: "Marco Civil da Internet (Lei 12.965/2014)", texto: "Estabelece princípios, garantias e deveres para o uso da internet no Brasil, como neutralidade da rede e privacidade.", uso: "Mostre que já existe regra, mas falta fiscalização e educação digital." },
  { id: "maria-da-penha", eixos: ["Cidadania", "Saúde"], tipo: "Lei", titulo: "Lei Maria da Penha (Lei 11.340/2006)", texto: "Cria mecanismos para coibir a violência doméstica e familiar contra a mulher.", uso: "Temas de violência de gênero; cite que a lei é reconhecida pela ONU como uma das mais avançadas do mundo." },
  { id: "estatuto-idoso", eixos: ["Cidadania", "Saúde"], tipo: "Lei", titulo: "Estatuto da Pessoa Idosa (Lei 10.741/2003)", texto: "Garante prioridade e proteção aos direitos das pessoas com 60 anos ou mais.", uso: "Temas de envelhecimento, abandono e etarismo." },
  { id: "lbi", eixos: ["Cidadania", "Educação"], tipo: "Lei", titulo: "Lei Brasileira de Inclusão (Lei 13.146/2015)", texto: "Assegura direitos e liberdades da pessoa com deficiência, incluindo educação inclusiva e acessibilidade.", uso: "Temas de inclusão escolar, acessibilidade e capacitismo." },
  { id: "pnrs", eixos: ["Meio ambiente"], tipo: "Lei", titulo: "Política Nacional de Resíduos Sólidos (Lei 12.305/2010)", texto: "Define a responsabilidade compartilhada pelo ciclo de vida dos produtos e incentiva reciclagem e logística reversa.", uso: "Lixo, consumo e reciclagem; a \"responsabilidade compartilhada\" rende ótimo agente na proposta." },
  // ── Pensadores ──
  { id: "paulo-freire", eixos: ["Educação"], tipo: "Pensador", titulo: "Paulo Freire, Pedagogia da Autonomia", texto: "Defende que ensinar não é transferir conhecimento, mas criar as possibilidades para a sua produção ou a sua construção.", uso: "Para criticar a educação \"decoreba\" e defender ensino crítico." },
  { id: "bauman", eixos: ["Tecnologia", "Cultura"], tipo: "Pensador", titulo: "Zygmunt Bauman, Modernidade Líquida", texto: "Descreve uma sociedade de relações frágeis e passageiras, marcada pelo consumo e pela instabilidade.", uso: "Redes sociais, relações superficiais, consumismo e ansiedade." },
  { id: "durkheim", eixos: ["Cidadania"], tipo: "Pensador", titulo: "Émile Durkheim, fato social", texto: "Fatos sociais são maneiras de agir e pensar exteriores ao indivíduo e que exercem coerção sobre ele.", uso: "Mostre que um problema (racismo, machismo) é estrutural, não só individual." },
  { id: "hannah-arendt", eixos: ["Cidadania"], tipo: "Pensador", titulo: "Hannah Arendt, banalidade do mal", texto: "Mostrou como pessoas comuns podem praticar o mal ao seguir ordens sem refletir.", uso: "Discurso de ódio, violência normalizada e omissão diante de injustiças." },
  { id: "bourdieu", eixos: ["Educação", "Cultura"], tipo: "Pensador", titulo: "Pierre Bourdieu, capital cultural", texto: "Analisa como o acesso desigual a bens culturais reproduz as desigualdades sociais, inclusive na escola.", uso: "Desigualdade educacional e acesso à cultura." },
  { id: "byung-chul-han", eixos: ["Saúde", "Tecnologia"], tipo: "Pensador", titulo: "Byung-Chul Han, Sociedade do Cansaço", texto: "Defende que a cobrança por desempenho constante gera esgotamento, ansiedade e depressão.", uso: "Saúde mental, burnout e pressão por produtividade." },
  { id: "milton-santos", eixos: ["Cidadania", "Tecnologia"], tipo: "Pensador", titulo: "Milton Santos, Por uma outra globalização", texto: "Critica uma globalização que aprofunda desigualdades e defende outra, mais humana.", uso: "Exclusão digital, desigualdade regional e acesso a tecnologia." },
  { id: "djamila", eixos: ["Cidadania"], tipo: "Pensador", titulo: "Djamila Ribeiro, Pequeno Manual Antirracista", texto: "Defende que não basta não ser racista: é preciso ser antirracista e agir contra o racismo estrutural.", uso: "Racismo estrutural e papel de cada cidadão." },
  { id: "kant", eixos: ["Educação", "Cidadania"], tipo: "Pensador", titulo: "Immanuel Kant, sobre a educação", texto: "Defende que o ser humano só se torna humano pela educação.", uso: "Abertura forte para temas de educação." },
  // ── Livros ──
  { id: "vidas-secas", eixos: ["Cidadania", "Cultura"], tipo: "Livro", titulo: "Vidas Secas, Graciliano Ramos (1938)", texto: "Retrata a família de Fabiano, retirantes do sertão, desumanizados pela seca e pela miséria.", uso: "Fome, desigualdade, migração e invisibilidade social." },
  { id: "quarto-despejo", eixos: ["Cidadania", "Saúde"], tipo: "Livro", titulo: "Quarto de Despejo, Carolina Maria de Jesus (1960)", texto: "Diário de uma mulher negra e catadora na favela do Canindé, em São Paulo, marcado pela fome.", uso: "Fome, moradia, racismo e voz das periferias." },
  { id: "1984", eixos: ["Tecnologia", "Cidadania"], tipo: "Livro", titulo: "1984, George Orwell (1949)", texto: "Imagina um Estado que vigia tudo pelo \"Grande Irmão\" e controla a informação.", uso: "Vigilância digital, privacidade, fake news e manipulação." },
  { id: "admiravel", eixos: ["Tecnologia", "Cultura"], tipo: "Livro", titulo: "Admirável Mundo Novo, Aldous Huxley (1932)", texto: "Sociedade controlada pelo prazer imediato e pelo consumo, sem pensamento crítico.", uso: "Entretenimento excessivo, alienação e consumo." },
  { id: "capitaes", eixos: ["Educação", "Cidadania"], tipo: "Livro", titulo: "Capitães da Areia, Jorge Amado (1937)", texto: "Meninos abandonados vivem nas ruas de Salvador, entre o crime e a falta de oportunidades.", uso: "Infância abandonada, evasão escolar e violência urbana." },
  { id: "primavera-silenciosa", eixos: ["Meio ambiente", "Saúde"], tipo: "Livro", titulo: "Primavera Silenciosa, Rachel Carson (1962)", texto: "Denunciou os efeitos dos pesticidas sobre a natureza e a saúde e ajudou a criar o movimento ambientalista.", uso: "Agrotóxicos, poluição e saúde pública." },
  { id: "o-cortico", eixos: ["Cidadania", "Saúde"], tipo: "Livro", titulo: "O Cortiço, Aluísio Azevedo (1890)", texto: "Mostra como o meio e a pobreza moldam a vida dos moradores de um cortiço no Rio.", uso: "Moradia precária, desigualdade urbana e determinismo social." },
  // ── Filmes e séries ──
  { id: "dilema-redes", eixos: ["Tecnologia", "Saúde"], tipo: "Filme", titulo: "O Dilema das Redes (2020)", texto: "Documentário em que ex-funcionários de big techs explicam como os algoritmos prendem a atenção e influenciam comportamentos.", uso: "Vício em redes, polarização, saúde mental de jovens." },
  { id: "black-mirror", eixos: ["Tecnologia"], tipo: "Filme", titulo: "Black Mirror, \"Queda Livre\" (2016)", texto: "Episódio em que as pessoas vivem em função de notas dadas umas às outras em um aplicativo.", uso: "Busca por aprovação nas redes e aparência de vida perfeita." },
  { id: "estrelas-alem", eixos: ["Cidadania", "Educação"], tipo: "Filme", titulo: "Estrelas Além do Tempo (2016)", texto: "Matemáticas negras da NASA enfrentam racismo e machismo nos anos 1960.", uso: "Mulheres na ciência, racismo e meritocracia questionada." },
  { id: "que-horas", eixos: ["Cidadania", "Educação"], tipo: "Filme", titulo: "Que Horas Ela Volta? (2015)", texto: "Filha de uma empregada doméstica presta vestibular e expõe a divisão social dentro da casa dos patrões.", uso: "Desigualdade social, acesso à universidade e trabalho doméstico." },
  { id: "wall-e", eixos: ["Meio ambiente", "Tecnologia"], tipo: "Filme", titulo: "WALL·E (2008)", texto: "A Terra fica soterrada de lixo e a humanidade vive sedentária, dependente de máquinas.", uso: "Consumismo, lixo e sedentarismo." },
  { id: "escritores-liberdade", eixos: ["Educação"], tipo: "Filme", titulo: "Escritores da Liberdade (2007)", texto: "Professora transforma uma turma desacreditada usando a escrita sobre as próprias vidas.", uso: "Papel do professor, educação como transformação e evasão." },
  { id: "coringa", eixos: ["Saúde", "Cidadania"], tipo: "Filme", titulo: "Coringa (2019)", texto: "Homem com transtorno mental perde acesso ao tratamento e é marginalizado pela sociedade.", uso: "Saúde mental, abandono do poder público e estigma." },
  // ── Fatos históricos ──
  { id: "revolta-vacina", eixos: ["Saúde", "Cidadania"], tipo: "Fato histórico", titulo: "Revolta da Vacina (1904)", texto: "Rio de Janeiro: a população se revoltou contra a vacinação obrigatória contra a varíola, imposta sem diálogo.", uso: "Desinformação sobre vacinas e importância de campanhas que expliquem, não só obriguem." },
  { id: "abolicao", eixos: ["Cidadania"], tipo: "Fato histórico", titulo: "Lei Áurea (1888)", texto: "Aboliu a escravidão no Brasil sem nenhuma política de inclusão dos libertos.", uso: "Raiz histórica do racismo estrutural e da desigualdade." },
  { id: "rio-92", eixos: ["Meio ambiente"], tipo: "Fato histórico", titulo: "Rio-92 (Eco-92)", texto: "Conferência da ONU no Rio de Janeiro que consolidou o conceito de desenvolvimento sustentável.", uso: "O Brasil já foi protagonista ambiental: cobre coerência hoje." },
  { id: "mariana", eixos: ["Meio ambiente", "Cidadania"], tipo: "Fato histórico", titulo: "Rompimento da barragem em Mariana (2015)", texto: "A lama de rejeitos de mineração destruiu Bento Rodrigues e atingiu o Rio Doce até o mar.", uso: "Fiscalização ambiental falha e responsabilidade de empresas." },
  { id: "agenda-2030", eixos: ["Meio ambiente", "Educação", "Saúde", "Cidadania"], tipo: "Fato histórico", titulo: "Agenda 2030 da ONU (ODS)", texto: "Em 2015, a ONU definiu 17 Objetivos de Desenvolvimento Sustentável, como educação de qualidade (ODS 4) e saúde e bem-estar (ODS 3).", uso: "Cabe em quase todo tema: mostre que o problema também é meta mundial." },
  { id: "semana-22", eixos: ["Cultura"], tipo: "Fato histórico", titulo: "Semana de Arte Moderna (1922)", texto: "Artistas buscaram uma arte com identidade brasileira, rompendo com modelos europeus.", uso: "Valorização da cultura nacional e acesso à arte." },
  // ── Dados ──
  { id: "pisa", eixos: ["Educação"], tipo: "Dado", titulo: "PISA (OCDE)", texto: "Nas edições recentes, o Brasil ficou abaixo da média dos países da OCDE em leitura, matemática e ciências.", uso: "Prova de que o problema educacional é mensurável; evite citar número exato se não tiver certeza." },
  { id: "oms-depressao", eixos: ["Saúde"], tipo: "Dado", titulo: "OMS e saúde mental", texto: "A Organização Mundial da Saúde aponta a depressão como uma das principais causas de incapacidade no mundo.", uso: "Mostre a dimensão do problema antes de propor políticas de cuidado." },
  { id: "ibge-internet", eixos: ["Tecnologia", "Educação"], tipo: "Dado", titulo: "IBGE e acesso à internet", texto: "As pesquisas do IBGE mostram que milhões de brasileiros ainda não usam internet, sobretudo os mais pobres e os idosos.", uso: "Exclusão digital e ensino remoto." },
];

function normalizar(texto) {
  return String(texto || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Eixo da proposta → eixo do banco (as propostas usam nomes um pouco diferentes). */
export function eixoDoBanco(eixo) {
  const n = normalizar(eixo);
  if (/educ|escol|ensin/.test(n)) return "Educação";
  if (/tecnolog|digital|rede|internet|virtual/.test(n)) return "Tecnologia";
  if (/ambient|clima|sustent|natureza/.test(n)) return "Meio ambiente";
  if (/saude|mental|corpo|aliment/.test(n)) return "Saúde";
  if (/cultur|arte|leitura/.test(n)) return "Cultura";
  if (/cidad|direit|social|violen|consumo|economi|trabalho/.test(n)) return "Cidadania";
  return "";
}

export function buscarRepertorios({ eixo = "", tipo = "", busca = "" } = {}) {
  const termos = normalizar(busca).split(/\s+/).filter(Boolean);
  return REPERTORIOS.filter((item) => {
    if (eixo && !item.eixos.includes(eixo)) return false;
    if (tipo && item.tipo !== tipo) return false;
    if (!termos.length) return true;
    const alvo = normalizar(`${item.titulo} ${item.texto} ${item.uso} ${item.eixos.join(" ")}`);
    return termos.every((termo) => alvo.includes(termo));
  });
}

/**
 * Evolução das 5 competências ao longo das redações (notas de 0 a 200).
 * Devolve, por competência, a primeira e a última nota, a média das 3
 * últimas, se está "travada" (sem subir nas 3 últimas) e um resumo em frase.
 * @param {number[][]} notasPorRedacao em ordem cronológica
 */
export function evolucaoCompetencias(notasPorRedacao) {
  const validas = (notasPorRedacao || []).filter((notas) => Array.isArray(notas) && notas.length === 5);
  if (!validas.length) return { total: 0, competencias: [], resumo: "" };
  const competencias = [0, 1, 2, 3, 4].map((indice) => {
    const serie = validas.map((notas) => Number(notas[indice]) || 0);
    const primeira = serie[0];
    const ultima = serie[serie.length - 1];
    const ultimas = serie.slice(-3);
    const media = Math.round(ultimas.reduce((s, n) => s + n, 0) / ultimas.length);
    const travada = serie.length >= 3 && ultimas.every((n) => n <= ultimas[0]) && ultimas[0] < 200;
    return { id: indice + 1, serie, primeira, ultima, variacao: ultima - primeira, media, travada };
  });
  const maisSubiu = [...competencias].sort((a, b) => b.variacao - a.variacao)[0];
  const maisFraca = [...competencias].sort((a, b) => a.media - b.media || a.variacao - b.variacao)[0];
  const partes = [];
  const subiu = validas.length >= 2 && maisSubiu.variacao > 0;
  if (subiu && maisFraca && maisSubiu.id === maisFraca.id && maisFraca.media < 200) {
    // A que mais subiu ainda é a mais fraca: uma frase só, sem se contradizer.
    partes.push(`C${maisSubiu.id} subiu de ${maisSubiu.primeira} → ${maisSubiu.ultima}, mas ainda tem a menor média (${maisFraca.media})`);
  } else {
    if (subiu) partes.push(`C${maisSubiu.id} foi de ${maisSubiu.primeira} → ${maisSubiu.ultima}`);
    if (maisFraca && maisFraca.media < 200) {
      const parada = maisFraca.travada ? `está parada em ${maisFraca.ultima}` : `tem a menor média (${maisFraca.media})`;
      partes.push(`${partes.length ? "mas " : ""}C${maisFraca.id} ${parada}`);
    }
  }
  const outraTravada = competencias.find((c) => c.travada && c.id !== maisFraca?.id);
  if (outraTravada) partes.push(`e C${outraTravada.id} está parada em ${outraTravada.ultima}`);
  return { total: validas.length, competencias, maisFraca: maisFraca?.id, resumo: partes.join(", ") };
}

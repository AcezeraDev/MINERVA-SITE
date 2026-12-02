/**
 * Oficina de Código (#/oficina, dez/2026): desafios curtos de lógica e
 * programação com testes automáticos, pensados para o Técnico em
 * Desenvolvimento de Sistemas.
 *
 * - Python: testes de entrada e saída (o programa lê com input() e escreve
 *   com print()). Roda no Pyodide do navegador (src/chat/runner.ts).
 * - JavaScript: testes de função (chama a função com argumentos e compara o
 *   retorno). Roda no iframe isolado do runner.
 * - HTML/CSS: checagens no DOM da página montada num iframe isolado.
 *
 * Aqui ficam só os dados e as funções puras (montar o código de teste e
 * comparar saídas), para os testes do node conferirem.
 */

/** @typedef {"iniciante" | "intermediario" | "avancado"} Nivel */
/** @typedef {{ entrada: string[]; saida: string }} TesteES */
/** @typedef {{ args: unknown[]; esperado: unknown }} TesteFuncao */
/** @typedef {{ descricao: string; js: string }} Checagem */

export const NIVEIS = [
  { id: "iniciante", nome: "Iniciante" },
  { id: "intermediario", nome: "Intermediário" },
  { id: "avancado", nome: "Avançado" },
];

export const LINGUAGENS = [
  { id: "python", nome: "Python" },
  { id: "javascript", nome: "JavaScript" },
  { id: "html", nome: "HTML e CSS" },
];

export const DESAFIOS = [
  // ───────────── Python · iniciante ─────────────
  {
    id: "py-ola", linguagem: "python", nivel: "iniciante", titulo: "Olá, nome!",
    enunciado: "Leia um nome e escreva a saudação exatamente assim: Olá, NOME!",
    exemplo: "Entrada: Ana → Saída: Olá, Ana!",
    inicial: "nome = input()\n# escreva a saudação aqui\n",
    testes: [{ entrada: ["Ana"], saida: "Olá, Ana!" }, { entrada: ["Davi"], saida: "Olá, Davi!" }],
    dicas: ["Use print() com o texto e a variável juntos.", "Uma f-string ajuda: f\"Olá, {nome}!\"", "print(f\"Olá, {nome}!\")"],
  },
  {
    id: "py-media", linguagem: "python", nivel: "iniciante", titulo: "Média do bimestre",
    enunciado: "Leia duas notas (uma por linha) e escreva a média com uma casa decimal.",
    exemplo: "Entrada: 7 e 8 → Saída: 7.5",
    inicial: "n1 = float(input())\nn2 = float(input())\n",
    testes: [{ entrada: ["7", "8"], saida: "7.5" }, { entrada: ["10", "5"], saida: "7.5" }, { entrada: ["6", "6"], saida: "6.0" }],
    dicas: ["A média é a soma dividida por 2.", "Para uma casa decimal, formate: f\"{valor:.1f}\"", "print(f\"{(n1 + n2) / 2:.1f}\")"],
  },
  {
    id: "py-par", linguagem: "python", nivel: "iniciante", titulo: "Par ou ímpar",
    enunciado: "Leia um número inteiro e escreva PAR ou IMPAR.",
    exemplo: "Entrada: 4 → Saída: PAR",
    inicial: "n = int(input())\n",
    testes: [{ entrada: ["4"], saida: "PAR" }, { entrada: ["7"], saida: "IMPAR" }, { entrada: ["0"], saida: "PAR" }],
    dicas: ["O resto da divisão por 2 diz se é par.", "Em Python o resto é o operador %.", "if n % 2 == 0: print(\"PAR\") senão print(\"IMPAR\")"],
  },
  {
    id: "py-aprovado", linguagem: "python", nivel: "iniciante", titulo: "Aprovado, recuperação ou reprovado",
    enunciado: "Leia a média final. Escreva APROVADO se for 6 ou mais, RECUPERACAO se for de 4 até menos de 6, e REPROVADO abaixo de 4.",
    exemplo: "Entrada: 5 → Saída: RECUPERACAO",
    inicial: "media = float(input())\n",
    testes: [{ entrada: ["6"], saida: "APROVADO" }, { entrada: ["5"], saida: "RECUPERACAO" }, { entrada: ["3.9"], saida: "REPROVADO" }, { entrada: ["4"], saida: "RECUPERACAO" }],
    dicas: ["São três caminhos: use if, elif e else.", "Teste do maior para o menor: primeiro >= 6, depois >= 4.", "if media >= 6: ... elif media >= 4: ... else: ..."],
  },
  {
    id: "py-tabuada", linguagem: "python", nivel: "iniciante", titulo: "Tabuada",
    enunciado: "Leia um número N e escreva a tabuada de 1 a 10, uma linha por conta, no formato: N x I = RESULTADO",
    exemplo: "Entrada: 3 → primeira linha: 3 x 1 = 3",
    inicial: "n = int(input())\n",
    testes: [
      { entrada: ["3"], saida: Array.from({ length: 10 }, (_, i) => `3 x ${i + 1} = ${3 * (i + 1)}`).join("\n") },
      { entrada: ["7"], saida: Array.from({ length: 10 }, (_, i) => `7 x ${i + 1} = ${7 * (i + 1)}`).join("\n") },
    ],
    dicas: ["Um laço for repete as 10 contas.", "range(1, 11) vai de 1 a 10.", "for i in range(1, 11): print(f\"{n} x {i} = {n * i}\")"],
  },
  {
    id: "py-celsius", linguagem: "python", nivel: "iniciante", titulo: "Celsius para Fahrenheit",
    enunciado: "Leia uma temperatura em °C e escreva em °F com uma casa decimal (F = 1,8·C + 32).",
    exemplo: "Entrada: 100 → Saída: 212.0",
    inicial: "c = float(input())\n",
    testes: [{ entrada: ["100"], saida: "212.0" }, { entrada: ["0"], saida: "32.0" }, { entrada: ["37"], saida: "98.6" }],
    dicas: ["Monte a fórmula com * e +.", "Formate com :.1f para ficar com uma casa.", "print(f\"{1.8 * c + 32:.1f}\")"],
  },
  // ───────────── Python · intermediário ─────────────
  {
    id: "py-soma-lista", linguagem: "python", nivel: "intermediario", titulo: "Soma até o zero",
    enunciado: "Leia números inteiros, um por linha, até aparecer 0. Escreva a soma de todos (o zero não conta).",
    exemplo: "Entrada: 5, 3, 2, 0 → Saída: 10",
    inicial: "soma = 0\n",
    testes: [{ entrada: ["5", "3", "2", "0"], saida: "10" }, { entrada: ["0"], saida: "0" }, { entrada: ["-4", "10", "0"], saida: "6" }],
    dicas: ["Você não sabe quantos números vêm: use while.", "Leia antes do laço e de novo no fim de cada volta.", "n = int(input())\nwhile n != 0:\n    soma += n\n    n = int(input())"],
  },
  {
    id: "py-maior", linguagem: "python", nivel: "intermediario", titulo: "Maior e menor",
    enunciado: "A primeira linha diz quantos números virão (N). Depois vêm N números inteiros. Escreva o maior e o menor separados por espaço.",
    exemplo: "Entrada: 3, 8, -2, 5 → Saída: 8 -2",
    inicial: "n = int(input())\n",
    testes: [{ entrada: ["3", "8", "-2", "5"], saida: "8 -2" }, { entrada: ["1", "7"], saida: "7 7" }, { entrada: ["4", "1", "2", "3", "4"], saida: "4 1" }],
    dicas: ["Guarde os números numa lista.", "max() e min() funcionam em listas.", "nums = [int(input()) for _ in range(n)]\nprint(max(nums), min(nums))"],
  },
  {
    id: "py-palindromo", linguagem: "python", nivel: "intermediario", titulo: "Palíndromo",
    enunciado: "Leia uma palavra e escreva SIM se ela é igual de trás para frente (ignore maiúsculas) e NAO se não for.",
    exemplo: "Entrada: Arara → Saída: SIM",
    inicial: "palavra = input()\n",
    testes: [{ entrada: ["Arara"], saida: "SIM" }, { entrada: ["python"], saida: "NAO" }, { entrada: ["Osso"], saida: "SIM" }],
    dicas: ["Deixe tudo minúsculo com .lower().", "texto[::-1] inverte uma string.", "p = palavra.lower()\nprint(\"SIM\" if p == p[::-1] else \"NAO\")"],
  },
  {
    id: "py-vogais", linguagem: "python", nivel: "intermediario", titulo: "Contando vogais",
    enunciado: "Leia uma frase e escreva quantas vogais (a, e, i, o, u, sem acento) ela tem, maiúsculas ou minúsculas.",
    exemplo: "Entrada: Ola Mundo → Saída: 4",
    inicial: "frase = input()\n",
    testes: [{ entrada: ["Ola Mundo"], saida: "4" }, { entrada: ["xyz"], saida: "0" }, { entrada: ["AEIOU aeiou"], saida: "10" }],
    dicas: ["Percorra cada letra com for.", "Teste se a letra está em \"aeiou\" depois de .lower().", "print(sum(1 for l in frase.lower() if l in \"aeiou\"))"],
  },
  // ───────────── Python · avançado ─────────────
  {
    id: "py-primos", linguagem: "python", nivel: "avancado", titulo: "Primos até N",
    enunciado: "Leia N e escreva todos os números primos de 2 até N, separados por espaço.",
    exemplo: "Entrada: 10 → Saída: 2 3 5 7",
    inicial: "n = int(input())\n",
    testes: [{ entrada: ["10"], saida: "2 3 5 7" }, { entrada: ["2"], saida: "2" }, { entrada: ["30"], saida: "2 3 5 7 11 13 17 19 23 29" }],
    dicas: ["Faça uma função eh_primo(x) que testa divisores.", "Só precisa testar divisores até a raiz quadrada de x.", "Junte a lista com \" \".join(map(str, primos))."],
  },
  {
    id: "py-fibonacci", linguagem: "python", nivel: "avancado", titulo: "Fibonacci",
    enunciado: "Leia N (N ≥ 1) e escreva os N primeiros termos da sequência de Fibonacci começando em 0 1, separados por espaço.",
    exemplo: "Entrada: 6 → Saída: 0 1 1 2 3 5",
    inicial: "n = int(input())\n",
    testes: [{ entrada: ["6"], saida: "0 1 1 2 3 5" }, { entrada: ["1"], saida: "0" }, { entrada: ["10"], saida: "0 1 1 2 3 5 8 13 21 34" }],
    dicas: ["Cada termo é a soma dos dois anteriores.", "Guarde os dois últimos em a e b e troque: a, b = b, a + b.", "Cuidado com N = 1: só o 0."],
  },
  // ───────────── JavaScript ─────────────
  {
    id: "js-dobro", linguagem: "javascript", nivel: "iniciante", titulo: "Função dobro",
    enunciado: "Escreva a função dobro(n) que devolve o dobro de n.",
    exemplo: "dobro(4) → 8",
    funcao: "dobro",
    inicial: "function dobro(n) {\n  // devolva o dobro\n}\n",
    testes: [{ args: [4], esperado: 8 }, { args: [0], esperado: 0 }, { args: [-3], esperado: -6 }],
    dicas: ["Use return para devolver o valor.", "Multiplique por 2.", "return n * 2;"],
  },
  {
    id: "js-contar", linguagem: "javascript", nivel: "intermediario", titulo: "Contar aprovados",
    enunciado: "Escreva aprovados(notas) que recebe uma lista de notas e devolve quantas são maiores ou iguais a 6.",
    exemplo: "aprovados([5, 6, 9]) → 2",
    funcao: "aprovados",
    inicial: "function aprovados(notas) {\n  \n}\n",
    testes: [{ args: [[5, 6, 9]], esperado: 2 }, { args: [[]], esperado: 0 }, { args: [[10, 10, 2, 7]], esperado: 3 }],
    dicas: ["Percorra a lista com for...of ou use filter.", "filter devolve uma lista nova com os que passam no teste.", "return notas.filter((n) => n >= 6).length;"],
  },
  {
    id: "js-inverter", linguagem: "javascript", nivel: "avancado", titulo: "Frequência de palavras",
    enunciado: "Escreva frequencia(texto) que devolve um objeto com quantas vezes cada palavra aparece (tudo em minúsculas, separe por espaços).",
    exemplo: "frequencia(\"a b a\") → { a: 2, b: 1 }",
    funcao: "frequencia",
    inicial: "function frequencia(texto) {\n  const contagem = {};\n  \n  return contagem;\n}\n",
    testes: [{ args: ["a b a"], esperado: { a: 2, b: 1 } }, { args: ["Oi oi OI"], esperado: { oi: 3 } }, { args: ["um dois  tres"], esperado: { um: 1, dois: 1, tres: 1 } }],
    dicas: ["Use toLowerCase() e split.", "Espaços duplos geram palavra vazia: filtre com .filter(Boolean).", "contagem[p] = (contagem[p] || 0) + 1"],
  },
  // ───────────── HTML e CSS ─────────────
  {
    id: "html-titulo", linguagem: "html", nivel: "iniciante", titulo: "Minha primeira página",
    enunciado: "Monte uma página com um título <h1> escrito \"Minerva\" e um parágrafo <p> com qualquer texto.",
    exemplo: "<h1>Minerva</h1><p>...</p>",
    inicial: "<!doctype html>\n<html lang=\"pt-BR\">\n<body>\n  \n</body>\n</html>\n",
    checagens: [
      { descricao: "Tem um <h1> escrito Minerva", js: "(document.querySelector('h1')||{}).textContent?.trim()==='Minerva'" },
      { descricao: "Tem um parágrafo <p> com texto", js: "!!document.querySelector('p') && document.querySelector('p').textContent.trim().length>0" },
    ],
    dicas: ["Tags abrem e fecham: <h1>...</h1>.", "Coloque dentro do <body>.", "<h1>Minerva</h1>\n<p>Meu site de estudos</p>"],
  },
  {
    id: "html-lista", linguagem: "html", nivel: "intermediario", titulo: "Lista de matérias com link",
    enunciado: "Crie uma lista não ordenada (<ul>) com pelo menos 3 matérias e um link <a> que aponte para https://www.gov.br/inep.",
    exemplo: "<ul><li>Matemática</li>…</ul>",
    inicial: "<!doctype html>\n<html lang=\"pt-BR\">\n<body>\n  \n</body>\n</html>\n",
    checagens: [
      { descricao: "Tem uma <ul> com 3 ou mais <li>", js: "document.querySelectorAll('ul li').length>=3" },
      { descricao: "Tem um link para https://www.gov.br/inep", js: "[...document.querySelectorAll('a')].some(a=>a.getAttribute('href')==='https://www.gov.br/inep')" },
    ],
    dicas: ["Cada item da lista é um <li> dentro da <ul>.", "O endereço do link vai no atributo href.", "<a href=\"https://www.gov.br/inep\">INEP</a>"],
  },
  {
    id: "css-cartao", linguagem: "html", nivel: "avancado", titulo: "Cartão centralizado com CSS",
    enunciado: "Crie um <div class=\"cartao\"> com fundo de qualquer cor (diferente de transparente), cantos arredondados (border-radius) e centralize-o na tela com flexbox no <body> (display: flex; justify-content: center).",
    exemplo: "body { display: flex; justify-content: center; }",
    inicial: "<!doctype html>\n<html lang=\"pt-BR\">\n<head>\n<style>\n  \n</style>\n</head>\n<body>\n  <div class=\"cartao\">Olá!</div>\n</body>\n</html>\n",
    checagens: [
      { descricao: "O .cartao tem cor de fundo", js: "(()=>{const c=document.querySelector('.cartao');if(!c)return false;const b=getComputedStyle(c).backgroundColor;return b!=='rgba(0, 0, 0, 0)'&&b!=='transparent'})()" },
      { descricao: "O .cartao tem cantos arredondados", js: "(()=>{const c=document.querySelector('.cartao');return !!c&&parseFloat(getComputedStyle(c).borderTopLeftRadius)>0})()" },
      { descricao: "O body usa display: flex", js: "getComputedStyle(document.body).display==='flex'" },
      { descricao: "O body centraliza com justify-content: center", js: "getComputedStyle(document.body).justifyContent==='center'" },
    ],
    dicas: ["Escreva o CSS dentro da tag <style>.", "Seletores: .cartao { } e body { }.", "body { display: flex; justify-content: center; } .cartao { background: #fde68a; border-radius: 16px; }"],
  },
];

/** Normaliza saída de programa: tira espaços do fim, linhas vazias das pontas e \r. */
export function normalizarSaida(texto) {
  return String(texto ?? "")
    .replace(/\r/g, "")
    .split("\n")
    .map((linha) => linha.replace(/\s+$/, ""))
    .join("\n")
    .replace(/^\n+|\n+$/g, "");
}

/**
 * Compara a saída do aluno com a esperada. Aceita texto antes na mesma linha
 * (o "Digite: " de um input("Digite: ") fica grudado na linha da resposta) e
 * linhas a mais antes, desde que as últimas linhas terminem com as esperadas.
 */
export function saidaConfere(obtida, esperada) {
  const linhasObtidas = normalizarSaida(obtida).split("\n").filter((linha) => linha.trim() !== "");
  const linhasEsperadas = normalizarSaida(esperada).split("\n").filter((linha) => linha.trim() !== "");
  if (!linhasEsperadas.length) return linhasObtidas.length === 0;
  if (linhasObtidas.length < linhasEsperadas.length) return false;
  const fim = linhasObtidas.slice(-linhasEsperadas.length);
  return linhasEsperadas.every((linha, i) => {
    const alvo = linha.trim();
    const obtida = fim[i].trim();
    if (obtida === alvo) return true;
    // Sobra só um "prompt" antes (termina em espaço, ":" "?" ">" ou "="), nunca um dígito ou letra colada.
    return obtida.endsWith(alvo) && /[\s:?>=]$/.test(obtida.slice(0, obtida.length - alvo.length));
  });
}

/** Igualdade profunda simples para o retorno das funções JS (JSON). */
export function valoresIguais(a, b) {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 1e-9;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => valoresIguais(a[k], b[k]));
}

/** Código JS de um teste: o do aluno + a chamada que imprime o retorno em JSON com um marcador. */
export function codigoTesteJs(codigo, funcao, args) {
  return `${codigo}\n;console.log("__MINE_RETORNO__" + JSON.stringify(${funcao}(...${JSON.stringify(args)})));`;
}

export const MARCADOR_RETORNO = "__MINE_RETORNO__";

/** Página HTML do aluno + script que roda as checagens e avisa a página de cima. */
export function paginaComChecagens(html, checagens, token) {
  const script = `<script>window.addEventListener("load",function(){var r=[];${checagens
    .map((c, i) => `try{r[${i}]=!!(${c.js})}catch(e){r[${i}]=false}`)
    .join(";")};parent.postMessage({oficina:${JSON.stringify(token)},resultados:r},"*")});<\/script>`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${script}</body>`) : `${html}${script}`;
}

export function desafiosDe(linguagem, nivel) {
  return DESAFIOS.filter((d) => (!linguagem || d.linguagem === linguagem) && (!nivel || d.nivel === nivel));
}

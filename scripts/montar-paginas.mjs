// Monta uma página por ano-base a partir dos painéis originais em referencias/.
// Uso: node scripts/montar-paginas.mjs
//
// Cada painel original é mantido como está (dados, campos, filtros, gráficos, textos e notas).
// Só muda a "casca":
//   - o CSS de cada arquivo dá lugar a assets/painel.css (visual padrão do hub);
//   - as cores fixas dos gráficos passam a vir do tema (claro/escuro) via assets/painel.js;
//   - o logo embutido em base64 dá lugar a logo.png / logo-dark.png, com botão de tema;
//   - a barra de ferramentas vira a barra de filtros fixa, com o seletor de ano-base;
//   - abaixo dos quadros de totais entra o botão de abrir/fechar todas as seções;
//   - o painel ganha o modo embutido do hub (?embed=1), via assets/painel.js.
// O ano mais recente vira index.html; os demais, <ano>.html.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const pasta = raiz + "referencias/";

function trocar(html, de, para, arq, vezes = 1) {
  const n = typeof de === "string" ? html.split(de).length - 1 : (html.match(new RegExp(de.source, de.flags.includes("g") ? de.flags : de.flags + "g")) || []).length;
  if (vezes !== "*" && n !== vezes) throw new Error(`${arq}: esperava ${vezes} ocorrência(s) de ${de}, achei ${n}`);
  return typeof de === "string" ? html.split(de).join(para) : html.replace(new RegExp(de.source, de.flags.includes("g") ? de.flags : de.flags + "g"), para);
}

const paineis = readdirSync(pasta).filter((f) => f.endsWith(".html")).map((arq) => {
  const html = readFileSync(pasta + arq, "utf8");
  const ano = Number(html.match(/<div class="eyebrow">[^<]*ano-base (\d{4})/)[1]);
  return { arq, html, ano };
}).sort((a, b) => b.ano - a.ano);

const pagina = (p, i) => (i === 0 ? "index.html" : `${p.ano}.html`);
const href = (p, i) => (i === 0 ? "./" : `${p.ano}.html`);

paineis.forEach((p, i) => {
  let h = p.html;
  const arq = p.arq;

  // CSS próprio → visual do hub
  h = trocar(h, /<style>[\s\S]*?<\/style>\n?/, "", arq, 2);
  h = trocar(h, /(<title>[^<]*<\/title>\n)/, `$1<meta name="description" content="Estimativa de brasileiros residentes no exterior, ano-base ${p.ano}. Fonte: Ministério das Relações Exteriores." />\n<link rel="stylesheet" href="assets/painel.css" />\n<script src="assets/painel.js"></script>\n`, arq);

  // logo em base64 → logos claro/escuro; botão de tema
  h = trocar(h, /<img class="idb-logo"[^>]*>/, `<img class="logo logo-light" src="logo.png" alt="Instituto Diáspora Brasil" width="171" height="64" />\n  <img class="logo logo-dark" src="logo-dark.png" alt="Instituto Diáspora Brasil" width="171" height="64" />`, arq);
  h = trocar(h, `<div class="wrap">\n`, `<div class="wrap">\n<button class="theme-toggle" id="themeToggle" type="button" aria-label="Alternar tema">🌓 Tema</button>\n`, arq);

  // linha acima do título: publicação e ano-base em negrito (o órgão fica em texto normal)
  h = trocar(h, /<div class="eyebrow">([^<·]*·\s*)([^<]*ano-base \d{4})<\/div>/, `<div class="eyebrow">$1<strong>$2</strong></div>`, arq);

  // barra de ferramentas → barra de filtros com ano-base e abrir/fechar seções
  const opcoes = paineis.map((q, j) =>
    `<option value="${q.ano}" data-href="${href(q, j)}"${q.ano === p.ano ? " selected" : ""}>${q.ano}</option>`).join("");
  h = trocar(h, /<div class="toolbar">\s*\n(\s*)<div class="legend">/, `<div class="toolbar filters">
  <div class="bar-left">
    <img class="bar-logo logo-light" src="logo.png" alt="Instituto Diáspora Brasil" width="75" height="28" />
    <img class="bar-logo logo-dark" src="logo-dark.png" alt="Instituto Diáspora Brasil" width="75" height="28" />
    <label class="year-pick">Ano-base <select id="yearSelect" aria-label="Ano-base">${opcoes}</select></label>
$1<div class="legend">`, arq);
  h = trocar(h, `  <div class="controls">\n`, `  </div>\n  <div class="controls">\n`, arq);
  // abrir/fechar todas as seções: logo abaixo dos quadros de totais, antes da seção 01
  h = trocar(h, `<div class="kpis" id="kpis"></div>\n`, `<div class="kpis" id="kpis"></div>\n\n<div class="sec-actions">\n  <button class="btn" id="toggleAll" type="button" aria-pressed="false">Abrir todas as seções</button>\n</div>\n`, arq);

  // cores fixas dos gráficos → cores do tema
  const ini = h.indexOf("<script>\n", h.indexOf('<script id="payload"'));
  let js = h.slice(ini);
  js = trocar(js, /const C = \{[^}]*\};/, "const C = idbCores();", arq);
  js = trocar(js, /const CORES = \[[^\]]*\];/, "const CORES = idbRampa();", arq);
  js = trocar(js, `"#FFFFFF"`, "C.card", arq, "*");
  js = trocar(js, `"rgba(27,122,107,.10)"`, "C.fbFill", arq, "*");
  js = trocar(js, `"rgba(27,122,107,.08)"`, "C.fbFill2", arq, "*");
  js = trocar(js, "backgroundColor:C.ink", "backgroundColor:C.tip", arq, "*");
  // ao trocar o tema, refaz os gráficos com as cores novas
  const fim = js.lastIndexOf("})();");
  if (fim < 0) throw new Error(`${arq}: fim do script principal não encontrado`);
  js = js.slice(0, fim) +
    "window.idbRedesenhar = () => { Object.assign(C, idbCores()); CORES.splice(0, CORES.length, ...idbRampa()); Chart.defaults.color = C.muted; buildAll(); };\n" +
    js.slice(fim);
  h = h.slice(0, ini) + js;

  if (/#[0-9A-Fa-f]{6}"/.test(js.replace(/idb[A-Za-z]*\(\)/g, ""))) console.warn(`${arq}: ainda há cor fixa no script`);
  writeFileSync(raiz + pagina(p, i), h);
  console.log(`${p.ano} ← ${arq} → ${pagina(p, i)}`);
});

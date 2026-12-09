// Brasileiros no Mundo — comportamento comum às páginas de cada ano-base.
// Carregado no <head>, antes do script do painel original: o painel lê as cores
// por idbCores() e idbRampa(), que acompanham o tema (claro/escuro).

// Embutido no site do Instituto (iframe ou ?embed=1): marca a página antes de pintar
// e força o tema claro, como o hub espera.
if (new URLSearchParams(location.search).has("embed") || window.self !== window.top) {
  document.documentElement.setAttribute("data-embed", "");
  document.documentElement.setAttribute("data-theme", "light");
}

function idbVar(nome) {
  return getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
}
// Cores do tema em hexadecimal → rgb(a). O Chart.js não entende color-mix(), então a mistura é feita aqui.
function idbRgb(hex) {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
}
function idbMistura(a, b, pesoA) {
  const x = idbRgb(a), y = idbRgb(b);
  return `rgb(${x.map((v, i) => Math.round(v * pesoA + y[i] * (1 - pesoA))).join(",")})`;
}
function idbAlfa(hex, a) {
  return `rgba(${idbRgb(hex).join(",")},${a})`;
}
// Cores dos gráficos (mesmas chaves do objeto C dos painéis originais)
function idbCores() {
  const fb = idbVar("--seq-3");
  return {
    fb, usb: idbVar("--amber"), other: idbVar("--gray"),
    ink: idbVar("--text-primary"), line: idbVar("--gridline"), muted: idbVar("--text-muted"),
    flag: idbVar("--red"), card: idbVar("--surface-1"), tip: idbVar("--tip"),
    fbFill: idbAlfa(fb, 0.12), fbFill2: idbAlfa(fb, 0.08),
  };
}
// Escala de 8 tons para as regiões, do --seq-4 ao --seq-1 (no escuro, do mais claro ao mais escuro)
function idbRampa() {
  const forte = idbVar("--seq-4"), fraco = idbVar("--seq-1");
  return Array.from({ length: 8 }, (_, i) => idbMistura(forte, fraco, 1 - i * 0.11));
}

document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const redesenhar = () => window.idbRedesenhar && window.idbRedesenhar();

  // ---- tema ----
  document.getElementById("themeToggle")?.addEventListener("click", () => {
    root.setAttribute("data-theme", root.getAttribute("data-theme") === "dark" ? "light" : "dark");
    redesenhar();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (!root.hasAttribute("data-theme")) redesenhar(); });

  // ---- ano-base: cada ano é uma página; a troca mantém ?embed=1 ----
  const anoSel = document.getElementById("yearSelect");
  anoSel?.addEventListener("change", () => {
    const opt = anoSel.selectedOptions[0];
    location.href = opt.dataset.href + location.search;
  });

  // ---- seções recolhíveis: começam fechadas; abrem pela seta ou todas de uma vez ----
  const secoes = [...document.querySelectorAll(".wrap > section")].filter((s) => s.querySelector(":scope > .sec-head"));
  const btnTodas = document.getElementById("toggleAll");
  const redimensionar = () => {
    if (window.Chart) Object.values(window.Chart.instances).forEach((c) => c.resize());
  };
  function abrir(sec, aberta) {
    sec.classList.toggle("is-open", aberta);
    sec.querySelector(":scope > .sec-head").setAttribute("aria-expanded", String(aberta));
    sec.querySelector(":scope > .sec-body").hidden = !aberta;
  }
  function atualizarBotao() {
    if (!btnTodas) return;
    const todas = secoes.every((s) => s.classList.contains("is-open"));
    btnTodas.textContent = todas ? "Fechar todas as seções" : "Abrir todas as seções";
    btnTodas.setAttribute("aria-pressed", String(todas));
  }
  secoes.forEach((sec, i) => {
    const head = sec.querySelector(":scope > .sec-head");
    const body = document.createElement("div");
    body.className = "sec-body";
    body.id = `secao-${i + 1}`;
    while (head.nextSibling) body.append(head.nextSibling);
    sec.append(body);
    head.setAttribute("role", "button");
    head.setAttribute("tabindex", "0");
    head.setAttribute("aria-controls", body.id);
    head.title = "Abrir ou fechar esta seção";
    const seta = document.createElement("span");
    seta.className = "sec-chevron";
    seta.setAttribute("aria-hidden", "true");
    head.prepend(seta);
    const alternar = () => { abrir(sec, !sec.classList.contains("is-open")); redimensionar(); atualizarBotao(); };
    head.addEventListener("click", alternar);
    head.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alternar(); } });
    abrir(sec, false);
  });
  btnTodas?.addEventListener("click", () => {
    const abrirTodas = !secoes.every((s) => s.classList.contains("is-open"));
    secoes.forEach((s) => abrir(s, abrirTodas));
    redimensionar();
    atualizarBotao();
  });
  atualizarBotao();

  // ---- barra de filtros: sombra só enquanto está presa no topo ----
  const bar = document.querySelector(".filters");
  if (bar) {
    const presa = () => bar.classList.toggle("is-stuck", getComputedStyle(bar).position === "sticky" && Math.round(bar.getBoundingClientRect().top) <= 8);
    addEventListener("scroll", presa, { passive: true });
    addEventListener("resize", presa);
    presa();
  }

  // ---- embutido: informa a altura ao hub para o iframe crescer junto (só a altura é enviada) ----
  if (root.hasAttribute("data-embed") && window.parent !== window) {
    let ultima = 0;
    new ResizeObserver(() => {
      const altura = Math.ceil(document.body.getBoundingClientRect().height);
      if (altura === ultima) return;
      ultima = altura;
      window.parent.postMessage({ type: "idb-dashboard-height", height: altura }, "*");
    }).observe(document.body);
  }
});

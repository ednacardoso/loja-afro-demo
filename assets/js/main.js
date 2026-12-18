/* Menu, filtro da prateleira, guia de contas, pedido e links do WhatsApp */
(() => {
  // TROQUE AQUI: número com DDI e DDD, só dígitos. Ex.: "5511912345678"
  const WHATSAPP = "5500000000000";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const canal = new URLSearchParams(location.search).get("utm_source") || "site";
  const linkWa = (msg, origem) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`${msg} [${canal}/${origem}]`)}`;

  // Cada botão leva uma mensagem que identifica de onde veio o contato
  $$(".js-wa").forEach(a => {
    a.href = linkWa(a.dataset.msg || "Olá! Vim pelo site e quero falar com a loja.", a.dataset.origem);
    a.target = "_blank";
    a.rel = "noopener";
  });

  // Menu do celular
  const menu = $("#menu"), btn = $(".menu-btn");
  const abrir = v => {
    menu.classList.toggle("aberto", v);
    btn.setAttribute("aria-expanded", v);
    btn.textContent = v ? "Fechar" : "Menu";
  };
  btn.addEventListener("click", () => abrir(!menu.classList.contains("aberto")));
  menu.addEventListener("click", e => { if (e.target.closest("a")) abrir(false); });
  addEventListener("keydown", e => {
    if (e.key === "Escape" && menu.classList.contains("aberto")) { abrir(false); btn.focus(); }
  });

  // Filtro da prateleira
  const filtros = $$(".chip[data-f]");
  filtros.forEach(c => c.addEventListener("click", () => {
    filtros.forEach(x => x.setAttribute("aria-pressed", x === c));
    $$(".prod").forEach(p => { p.hidden = c.dataset.f !== "todos" && !p.dataset.p.split(" ").includes(c.dataset.f); });
  }));

  // Pedido
  const form = $("#form");
  const mensagem = () => {
    const d = new FormData(form), nome = d.get("nome").trim(), det = d.get("detalhe").trim();
    return `Olá!${nome ? ` Meu nome é ${nome}.` : ""} Procuro: ${d.get("produto")}${det ? ` (${det})` : ""}. Quero ${d.get("receber")}.`;
  };
  const atualiza = () => { $("#previa").textContent = mensagem(); };
  form.addEventListener("input", atualiza);
  form.addEventListener("submit", e => {
    e.preventDefault();
    window.open(linkWa(mensagem(), "pedido"), "_blank", "noopener");
  });
  // Clicar num produto já deixa ele escolhido no pedido
  const escolher = (produto, detalhe = "") => { $("#produto").value = produto; $("#detalhe").value = detalhe; atualiza(); };
  $$("[data-produto]").forEach(p => p.addEventListener("click", () => escolher(p.dataset.produto, p.dataset.detalhe)));
  atualiza();

  /* ---------- Guia de contas ----------
     u = Umbanda, c = Candomblé Ketu: [descrição, cores que se repetem no fio].
     Confira com quem entende do fundamento antes de publicar. */
  const BR = "#ffffff", PT = "#17121a", VM = "#e0182d", AE = "#1d3fa8", AC = "#7cc4f2", VD = "#1f9447", AM = "#ffc21f",
    MR = "#6d3a1c", LR = "#ff8124", LI = "#a77bd8", TQ = "#22b8c4", CR = "#d9f1fb", VN = "#6e0f22";
  const SANTOS = {
    "Oxalá": { u: ["branca", [BR]], c: ["branca leitosa", [BR]] },
    "Exu": { u: ["vermelha e preta", [VM, PT]], c: ["vermelha e preta", [VM, PT]] },
    "Ogum": { u: ["vermelha", [VM]], c: ["azul-escura", [AE]] },
    "Oxóssi": { u: ["verde", [VD]], c: ["azul-turquesa", [TQ]] },
    "Xangô": { u: ["marrom", [MR]], c: ["vermelha e branca", [VM, BR]] },
    "Iansã": { u: ["amarela ou laranja", [AM, LR]], c: ["marrom-avermelhada", [VN]] },
    "Oxum": { u: ["azul-royal ou dourada", [AE, AM]], c: ["amarelo-ouro", [AM]] },
    "Iemanjá": { u: ["azul-clara", [AC]], c: ["cristal transparente", [CR]] },
    "Nanã": { u: ["lilás", [LI]], c: ["branca com azul", [BR, BR, AE]] },
    "Obaluaê": { u: ["branca e preta", [BR, PT]], c: ["preta, vermelha e branca", [PT, VM, BR]] },
    "Preto Velho": { u: ["preta e branca", [PT, PT, BR, BR]] },
  };
  const colar = $("#colar"), N = 72, NS = "http://www.w3.org/2000/svg";
  // Peneira de palha embaixo das contas
  colar.innerHTML = `<circle cx="210" cy="232" r="246" fill="#b98444"/><circle cx="210" cy="232" r="232" fill="#f3dfb2"/>` +
    [205, 178, 151, 124, 97, 70, 43, 16].map((r, i) => `<circle cx="210" cy="232" r="${r}" fill="none" stroke="#dcbd80" stroke-width="13" stroke-dasharray="15 12" stroke-dashoffset="${i * 9}"/>`).join("");
  const g = colar.appendChild(document.createElementNS(NS, "g"));
  const conta = (tipo, attrs) => {
    const e = g.appendChild(document.createElementNS(NS, tipo));
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };
  // Contorno do colar em forma de gota, com contas a distâncias iguais
  const curva = t => { const a = t * Math.PI * 2; return [210 + 150 * Math.sin(a) * (1 - .26 * Math.pow((1 - Math.cos(a)) / 2, 2)), 212 - 196 * Math.cos(a)]; };
  const pts = [], TOT = 2000;
  let comp = 0;
  for (let i = 0; i <= TOT; i++) {
    const p = curva(i / TOT), a = pts[i - 1];
    if (a) comp += Math.hypot(p[0] - a.x, p[1] - a.y);
    pts.push({ x: p[0], y: p[1], d: comp });
  }
  const contas = [];
  for (let i = 0, j = 0; i < N; i++) {
    while (pts[j].d < (i + .5) / N * comp) j++;
    const { x, y } = pts[j];
    contas.push(conta("circle", { cx: x, cy: y, r: 7.6, stroke: "#2a140a", "stroke-opacity": .55 }));
    conta("circle", { cx: x - 2.4, cy: y - 2.600, r: 2, fill: "#fff", opacity: .6 });
  }
  const firma = conta("rect", { x: 199, y: 404, width: 22, height: 40, rx: 8, stroke: "#2a140a", "stroke-opacity": .55 });
  conta("rect", { x: 203, y: 409, width: 4, height: 28, rx: 2, fill: "#fff", opacity: .5 });

  const santos = $("#santos");
  let trad = "u", atual = "Ogum";
  Object.keys(SANTOS).forEach(n => {
    const b = santos.appendChild(document.createElement("button"));
    b.type = "button"; b.textContent = n;
    b.addEventListener("click", () => { atual = n; pintar(); });
  });
  const pintar = () => {
    if (!SANTOS[atual][trad]) atual = "Oxalá";
    const [desc, cores] = SANTOS[atual][trad];
    contas.forEach((c, i) => {
      c.style.transitionDelay = `${Math.min(i, N - 1 - i) * 14}ms`;
      c.setAttribute("fill", cores[i % cores.length]);
    });
    firma.setAttribute("fill", cores[0]);
    $("#fio-nome").textContent = `Guia de ${atual}`;
    $("#fio-cor").textContent = `Conta ${desc}`;
    [...santos.children].forEach(b => {
      b.hidden = !SANTOS[b.textContent][trad];
      b.setAttribute("aria-pressed", b.textContent === atual);
    });
    $$(".trad").forEach(b => b.setAttribute("aria-pressed", b.dataset.t === trad));
  };
  $$(".trad").forEach(b => b.addEventListener("click", () => { trad = b.dataset.t; pintar(); }));
  $("#pedir-guia").addEventListener("click", () =>
    escolher("Guia ou fio de contas", `${atual}, conta ${SANTOS[atual][trad][0]}, ${trad === "u" ? "Umbanda" : "Candomblé Ketu"}`));
  pintar();

  $("#ano").textContent = new Date().getFullYear();
})();

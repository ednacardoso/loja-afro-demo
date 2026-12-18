/* Vela que fica ao lado do mouse. Ela muda de cor conforme a seção (data-vela),
   gasta um pouco a cada rolagem e ilumina as entidades (window.LUZ, usado em entidades.js).
   No celular, fica acesa no canto da tela e vai até o toque. */
(() => {
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vela = document.getElementById("vela"), clarao = document.getElementById("clarao");
  const LUZ = window.LUZ = { x: innerWidth * .6, y: innerHeight * .5, forca: 0 };

  // Cores de cima e de baixo da vela
  const CORES = { exu: ["#e0182d", "#1a1015"], almas: ["#ffffff", "#17121a"], branca: ["#ffffff", "#f1ede2"] };
  vela.innerHTML = `<svg viewBox="0 0 60 110">
    <g id="chama"><path fill="#ff8a1f" d="M30 2c10 13 11 20 10 25a10 10 0 0 1-20 0c-1-5 0-12 10-25z"/>
    <path fill="#ffd04a" d="M30 11c6 9 7 13 6 17a6.500 6.500 0 0 1-12 0c-1-4 0-8 6-17z"/>
    <path fill="#fffbe6" d="M30 21c3 4 3.500 6 3 8a3.200 3.200 0 0 1-6 0c-.5-2 0-4 3-8z"/></g>
    <path d="M30 32v9" stroke="#2a1a14" stroke-width="2"/>
    <g id="corpo" stroke="#00000040"><rect id="baixo" x="22" y="40" width="16" height="62" rx="3"/><path id="cima" d="M22 43q0-4 8-4t8 4v28H22z"/>
    <path d="M25 44v54" stroke="#fff" stroke-width="2.500" opacity=".45"/></g></svg>`;
  const $ = id => document.getElementById(id);
  const chama = $("chama"), corpo = $("corpo");

  let ax = LUZ.x, ay = LUZ.y, x = ax, y = ay, incl = 0, ultimo = 0;
  const descanso = () => { ax = innerWidth - 24; ay = innerHeight - 70; };
  const acender = () => { vela.classList.add("acesa"); clarao.classList.add("acesa"); LUZ.forca = 1; };

  let volta;
  descanso(); x = ax; y = ay;
  if (matchMedia("(pointer: coarse)").matches) acender();
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(volta);
    // Ao lado do cursor, sem cobrir o que está sendo apontado
    ax = Math.min(e.clientX + 30, innerWidth - 16); ay = e.clientY + 4;
    if (!LUZ.forca) { x = ax; y = ay; acender(); }
    vela.classList.toggle("discreta", !!e.target.closest?.("input,select,summary,details p"));
    if (calmo) quadro(0);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", e => {
    if (e.pointerType !== "mouse") return;
    vela.classList.remove("acesa"); clarao.classList.remove("acesa"); LUZ.forca = 0;
  });
  addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse") return;
    acender();
    ax = e.clientX; ay = e.clientY - 46;
    clearTimeout(volta); volta = setTimeout(descanso, 1600);
  }, { passive: true });
  addEventListener("resize", () => { if (ay > innerHeight - 70 || ax > innerWidth - 24) descanso(); });

  // Cor da vela conforme a seção que está atrás dela
  const secoes = [...document.querySelectorAll("[data-vela]")];
  let cor = "";
  const rolar = () => {
    const s = secoes.find(s => s.getBoundingClientRect().bottom > innerHeight * .5) || secoes.at(-1);
    if (s.dataset.vela !== cor) {
      cor = s.dataset.vela;
      $("cima").setAttribute("fill", CORES[cor][0]); $("baixo").setAttribute("fill", CORES[cor][1]);
    }
    const p = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
    corpo.setAttribute("transform", `translate(0 40) scale(1 ${1 - .45 * p}) translate(0 -40)`);
  };
  addEventListener("scroll", rolar, { passive: true });
  rolar();

  function quadro(t) {
    const dt = Math.min(50, t - ultimo || 16); ultimo = t;
    const k = calmo ? 1 : 1 - Math.pow(.8, dt / 16), vx = (ax - x) * k;
    x += vx; y += (ay - y) * k;
    // A chama deita para trás quando a vela anda
    incl += (Math.max(-48, Math.min(48, -vx * 3.2)) - incl) * .16;
    const s = t / 1000, treme = calmo ? 0 : Math.sin(s * 11) * .035 + Math.sin(s * 17.300) * .03 + Math.sin(s * 5.100) * .03;
    chama.setAttribute("transform", `translate(30 36) rotate(${incl + treme * 60}) scale(${1 - treme} ${1 + treme * 2.2}) translate(-30 -36)`);
    vela.style.transform = `translate(${x}px,${y}px)`;
    clarao.style.transform = `translate(${x}px,${y - 12}px) scale(${1 + treme})`;
    LUZ.x = x; LUZ.y = y - 12; LUZ.treme = treme;
    if (!calmo) requestAnimationFrame(quadro);
  }
  calmo ? quadro(0) : requestAnimationFrame(quadro);

  const b = $("apagar");
  b.addEventListener("click", () => {
    const off = document.body.classList.toggle("sem-vela");
    LUZ.apagada = off;
    b.textContent = off ? "Acender a vela" : "Apagar a vela";
  });
})();

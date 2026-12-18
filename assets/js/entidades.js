/* Exu, Preto Velho e Oxalá formados por pó de pemba, em WebGL puro (sem biblioteca).
   1. Cada figura é pintada numa tela escondida de 600x800, junto com um mapa de relevo.
   2. Sorteamos pontos dessa pintura: cada ponto vira um grão com cor, posição e relevo.
   3. Os grãos se juntam quando a .vitrine da figura entra na tela e se espalham quando ela sai.
   A luz vem da vela do mouse (window.LUZ, em vela.js). */
(() => {
  const cv = document.getElementById("palco");
  const gl = cv.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = innerWidth < 820 ? 34000 : 84000;
  const L = 600, A = 800;

  /* ---------- Pintura ----------
     t(desenho, cor, z, opções): z é a altura do relevo (0 a 255).
     opções: w = traço com essa largura, sw = balanço, em = brilho próprio, pt = tracejado */
  function pintar(desenhar) {
    const nova = () => { const c = document.createElement("canvas"); c.width = L; c.height = A; return c.getContext("2d", { willReadFrequently: true }); };
    const cor = nova(), rel = nova(), foco = [], fumaca = [];
    const t = (d, c, z, o = {}) => {
      const p = new Path2D(d);
      let r = `rgb(${z},${(o.sw || 0) * 255 | 0},${(o.em || 0) * 255 | 0})`;
      if (o.desce) { // balança só a barra do tecido
        r = rel.createLinearGradient(0, o.desce[0], 0, o.desce[1]);
        r.addColorStop(0, `rgb(${z},0,0)`); r.addColorStop(1, `rgb(${z},${(o.sw || 1) * 255 | 0},0)`);
      }
      for (const [g, f] of [[cor, c], [rel, r]]) {
        g.lineCap = o.cap || "round"; g.lineJoin = "round";
        g.setLineDash(o.pt || []);
        if (o.w) { g.lineWidth = o.w; g.strokeStyle = f; g.stroke(p); }
        else { g.fillStyle = f; g.fill(p); }
      }
    };
    const e = (x, y, a, b, c, z, o) => t(`M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`, c, z, o);
    const vela = (x, y, h, c1, c2) => {
      t(`M${x - 8} ${y - h}h16v${h}h-16z`, c2, 120); t(`M${x - 8} ${y - h}h16v${h / 2}h-16z`, c1, 120);
      t(`M${x} ${y - h - 30}q11 16 0 27q-11 -11 0 -27z`, "#ffb52e", 130, { em: 1, sw: .12 });
      foco.push([x, y - h - 16, 14, 18, 3]);
    };
    desenhar({ t, e, vela, foco, fumaca });
    return graos(cor.getImageData(0, 0, L, A).data, rel.getImageData(0, 0, L, A).data, foco, fumaca);
  }

  function graos(cor, rel, foco, fumaca) {
    // Relevo suavizado, para as bordas ficarem arredondadas
    let z = new Float32Array(L * A), b = new Float32Array(L * A), m = new Float32Array(L * A);
    for (let i = 0; i < z.length; i++) if (rel[i * 4 + 3] > 128) { z[i] = rel[i * 4]; m[i] = 1; }
    const borrar = (o, d, passo, n, m, outro) => {
      const R = 4;
      for (let j = 0; j < m; j++) {
        let s = 0;
        const at = i => o[j * outro + Math.max(0, Math.min(n - 1, i)) * passo];
        for (let i = -R; i <= R; i++) s += at(i);
        for (let i = 0; i < n; i++) { d[j * outro + i * passo] = s / (2 * R + 1); s += at(i + R + 1) - at(i - R); }
      }
    };
    for (let k = 0; k < 2; k++) for (const q of [z, m]) { borrar(q, b, 1, L, A, L); borrar(b, q, L, A, L, 1); }

    const peso = new Float32Array(L * A).fill(1);
    for (const [x, y, rx, ry, p] of foco)
      for (let j = Math.max(0, y - ry | 0); j < Math.min(A, y + ry); j++) for (let i = Math.max(0, x - rx | 0); i < Math.min(L, x + rx); i++)
        if (((i - x) / rx) ** 2 + ((j - y) / ry) ** 2 < 1) peso[j * L + i] = p;
    const ac = new Float32Array(L * A);
    let soma = 0;
    for (let i = 0; i < ac.length; i++) { if (cor[i * 4 + 3] > 140) soma += peso[i]; ac[i] = soma; }

    const d = new Float32Array(N * 12), nf = fumaca.length ? Math.round(N * .035) : 0;
    const raio = Math.sqrt(soma / N); // distância média entre grãos
    for (let n = 0; n < N; n++) {
      const o = n * 12;
      if (n < nf) {
        const f = fumaca[n % fumaca.length];
        d.set([f.x - 300 + (Math.random() - .5) * f.larg, f.y - 400, 60, f.tam * (.6 + Math.random()), ...f.cor, f.em, 0, 0, 0, f.sobe], o);
        continue;
      }
      const alvo = Math.random() * soma;
      let a = 0, c = ac.length - 1;
      while (a < c) { const m = (a + c) >> 1; ac[m] < alvo ? a = m + 1 : c = m; }
      const x = a % L, y = a / L | 0, i4 = a * 4;
      const dx = (z[a + (x < L - 2 ? 2 : 0)] - z[a - (x > 1 ? 2 : 0)]) / 4, dy = (z[a + (y < A - 2 ? 2 * L : 0)] - z[a - (y > 1 ? 2 * L : 0)]) / 4;
      const nn = Math.hypot(dx * .55, dy * .55, 1);
      d.set([x + Math.random() - 300, y + Math.random() - 400, z[a] / Math.max(.2, m[a]) * .6 + 40 * m[a], raio / Math.sqrt(peso[a]) * (2.15 + Math.random() * .5),
        cor[i4] / 255, cor[i4 + 1] / 255, cor[i4 + 2] / 255, rel[i4 + 2] / 255,
        -dx * .55 / nn, -dy * .55 / nn, rel[i4 + 1] / 255, 0], o);
    }
    return d;
  }

  /* ---------- As figuras ---------- */
  const FIGURAS = {
    exu: {
      borda: [1, .16, .1], luz: [1, .8, .7], ambiente: .85, vela: 1.35,
      desenhar({ t, e, vela, foco, fumaca }) {
        const pele = "#95593a", preto = "#3a2d40", verm = "#d0142a", ouro = "#ffc04a";
        // Capa
        t("M236 218C176 236 138 400 78 738Q110 766 150 746Q186 772 226 752H374Q414 772 450 746Q490 766 522 738C462 400 424 236 364 218Z", "#33263a", 40, { desce: [300, 740] });
        t("M246 232C204 260 176 420 118 728Q150 748 182 730Q214 752 240 738H360Q386 752 418 730Q450 748 482 728C424 420 396 260 354 232Z", verm, 24, { desce: [300, 740] });
        for (const s of [[200, 150], [222, 186], [236, 218]]) for (const m of [0, 1]) {
          const X = x => m ? 600 - x : x;
          t(`M${X(s[0] + 26)} 330Q${X(s[0])} 520 ${X(s[1])} 726`, "#7c0717", 8, { w: 9, desce: [300, 740] });
        }
        // Pernas e sapatos
        t("M250 470L260 742H296L300 520L304 742H340L350 470Z", preto, 120);
        t("M278 540L279 735M322 540L321 735", "#51424f", 135, { w: 4 });
        t("M258 738Q240 748 236 764H298V738ZM342 738Q360 748 364 764H302V738Z", "#3d2f3d", 140);
        // Casaca, colete e camisa
        t("M232 246Q300 218 368 246L362 420Q372 520 384 610L336 560L318 470H282L264 560L216 610Q228 520 238 420Z", preto, 140, { desce: [440, 640], sw: .3 });
        t("M270 238H330L340 430L300 478L260 430Z", verm, 160);
        t("M280 226H320L300 306Z", "#f6f0ea", 172);
        t("M266 238L300 330L334 238L352 250L304 400H296L248 250Z", "#3d2f40", 178);
        t("M284 240L300 250L316 240L320 262L300 254L280 262Z", verm, 200);
        t("M300 254L310 300L300 312L290 300Z", "#f03044", 198);
        for (const y of [350, 378, 406, 434]) e(300, y, 4.5, 4.5, ouro, 205, { em: .25 });
        t("M304 378Q330 412 342 384", ouro, 200, { w: 3, em: .2 });
        // Braço na cintura e braço na bengala
        t("M250 268L196 352L248 424", "#33273a", 170, { w: 42 });
        t("M234 412L248 424", "#f6f0ea", 178, { w: 34, cap: "butt" }); e(256, 430, 17, 15, pele, 190);
        t("M350 268L408 346L440 396", "#33273a", 170, { w: 42 });
        t("M449 372L474 762", "#6b3a22", 165, { w: 9 }); e(448, 364, 13, 13, ouro, 215, { em: .3 });
        t("M428 378L438 392", "#f6f0ea", 178, { w: 34, cap: "butt" }); e(450, 400, 18, 17, pele, 205);
        t("M438 394H462M438 402H463M440 410H461", "#5b321c", 196, { w: 2.5 });
        // Gola alta
        t("M262 246L222 160Q262 178 290 232Z M338 246L378 160Q338 178 310 232Z", "#e51b33", 150);
        // Cabeça
        t("M282 190H318V234L300 246L282 234Z", "#6f4026", 170);
        e(263, 172, 8, 13, "#74452a", 165); e(337, 172, 8, 13, "#74452a", 165);
        t("M264 130H336Q342 176 328 200Q314 222 300 222Q286 222 272 200Q258 176 264 130Z", pele, 200);
        t("M268 184Q270 214 300 232Q330 214 332 184Q324 200 312 197Q300 192 288 197Q276 200 268 184Z", "#1a1014", 212);
        t("M289 205Q300 211 311 205Q300 217 289 205Z", "#b0604e", 218);
        t("M274 160Q284 152 294 160M306 160Q316 152 326 160", "#1a1014", 214, { w: 5 });
        e(285, 169, 7, 4, "#fff8ee", 212); e(315, 169, 7, 4, "#fff8ee", 212);
        e(286, 169, 3.2, 3.8, "#1a0c08", 214); e(316, 169, 3.2, 3.8, "#1a0c08", 214);
        t("M300 166L299 184", "#a96a42", 228, { w: 7 }); t("M290 188Q300 193 310 188", "#5d331d", 220, { w: 4 });
        // Cartola
        t("M256 136L246 40Q300 24 354 40L344 136Z", "#43354a", 210);
        t("M254 108Q300 122 346 108L344 136H256Z", verm, 218);
        e(300, 138, 76, 13, "#54435b", 232);
        foco.push([300, 180, 46, 58, 5], [300, 320, 60, 110, 1.6]);
        vela(40, 772, 46, verm, "#2c2230"); vela(88, 786, 62, verm, "#2c2230"); vela(512, 786, 62, verm, "#2c2230"); vela(562, 772, 46, verm, "#2c2230");
        fumaca.push({ x: 300, y: 760, larg: 520, tam: 2.2, cor: [1, .5, .12], em: 1, sobe: 1.6 });
      },
    },

    "preto-velho": {
      borda: [.35, .5, 1], luz: [1, .96, .9], ambiente: .53, vela: .75,
      desenhar({ t, e, vela, foco, fumaca }) {
        const pele = "#85553b", pele2 = "#9c694b", pano = "#f3efe6", dobra = "#b9b6bd", palha = "#e3b866", barba = "#ffffff";
        // Banco de madeira
        t("M214 640L190 772M386 640L410 772M262 640V756M338 640V756", "#6e3d1d", 50, { w: 18 });
        t("M180 612H420V644H180Z", "#93552a", 80);
        // Tronco
        t("M214 350Q300 300 386 350Q408 480 402 622H198Q192 480 214 350Z", pano, 120);
        t("M240 470Q250 550 238 616M360 470Q350 550 362 616M300 380V600", dobra, 112, { w: 4 });
        // Pernas dobradas e pés descalços
        t("M256 606L208 640L206 736", pano, 165, { w: 70, cap: "butt" }); t("M344 606L392 640L394 736", pano, 165, { w: 70, cap: "butt" });
        t("M226 650Q214 690 220 734M374 650Q386 690 380 734", dobra, 158, { w: 4 });
        t("M172 722H240M360 722H428", dobra, 170, { w: 5 });
        t("M184 734H228V752Q232 778 200 778Q164 778 170 764Z", pele, 180); t("M416 734H372V752Q368 778 400 778Q436 778 430 764Z", pele, 180);
        t("M178 772L182 764M190 774L192 765M202 775V766M422 772L418 764M410 774L408 765M398 775V766", pele2, 190, { w: 4 });
        // Bengala, braço e mão
        t("M150 772L162 520Q162 486 190 490Q208 496 204 514", "#8a5128", 150, { w: 11 });
        t("M236 372L180 462", pano, 160, { w: 58 }); t("M180 462L176 506", pele, 168, { w: 30 });
        t("M152 464L210 472", dobra, 170, { w: 6 });
        e(174, 514, 24, 18, pele2, 190); t("M160 508L157 524M170 508V528M181 508L183 528", "#4b2a19", 182, { w: 2.5 });
        // Contas de lágrimas-de-nossa-senhora, pretas e brancas
        t("M252 350Q262 500 300 520Q338 500 348 350", "#fffdf5", 168, { w: 9, pt: [.1, 22] });
        t("M252 350Q262 500 300 520Q338 500 348 350", "#1b1620", 168, { w: 9, pt: [.1, 10.9, .1, 11] });
        t("M300 522V556M289 534H311", "#8a5128", 172, { w: 6 });
        // Pescoço e cabeça
        t("M268 262H332V346L300 366L268 346Z", "#55311f", 130);
        e(252, 244, 10, 17, "#5e3723", 150); e(348, 244, 10, 17, "#5e3723", 150);
        t("M254 184H346Q354 246 336 282Q318 304 300 304Q282 304 264 282Q246 246 254 184Z", pele, 185);
        e(274, 258, 13, 10, pele2, 205); e(326, 258, 13, 10, pele2, 205);
        // Barba, bigode, sobrancelhas
        t("M250 246Q256 284 272 280Q286 266 300 268Q314 266 328 280Q344 284 350 246Q358 310 334 340Q316 364 300 366Q284 364 266 340Q242 310 250 246Z", barba, 200);
        t("M274 300Q278 336 296 356M326 300Q322 336 304 356M300 310V356", "#c3cad8", 192, { w: 3 });
        t("M300 268Q280 266 270 284Q286 290 300 280Q314 290 330 284Q320 266 300 268Z", barba, 220);
        t("M286 289Q300 295 314 289", "#7d3f33", 206, { w: 5 });
        t("M262 220Q276 208 290 219M310 219Q324 208 338 220", barba, 212, { w: 8 });
        // Olhos de sorriso, rugas e nariz
        t("M266 238Q277 229 288 238M312 238Q323 229 334 238", "#24110a", 205, { w: 4.5 });
        t("M270 246Q278 250 287 246M313 246Q322 250 330 246", "#4b2a19", 190, { w: 2 });
        t("M300 228V250", pele2, 222, { w: 11 }); e(300, 256, 16, 9, pele2, 228);
        t("M290 261H292M308 261H310", "#3a1f13", 210, { w: 4 });
        // Chapéu de palha com arruda
        t("M240 188Q238 104 300 100Q362 104 360 188Z", palha, 205);
        t("M248 130Q300 118 352 130M243 148Q300 136 357 148M262 114Q300 106 338 114", "#b98a3c", 198, { w: 3 });
        t("M240 162Q300 150 360 162V188H240Z", "#231b25", 212);
        t("M184 192Q236 168 300 170Q364 168 416 192Q370 216 300 214Q230 216 184 192Z", palha, 228);
        t("M200 193Q300 178 400 193M222 203Q300 194 378 203", "#b98a3c", 222, { w: 2.5 });
        t("M350 176Q372 146 378 112M360 160L344 138M366 148L388 136M372 132L358 116", "#3c7a3e", 235, { w: 4 });
        for (const [x, y] of [[378, 108], [342, 134], [392, 133], [356, 112], [386, 120], [352, 146], [382, 146]]) e(x, y, 8, 6, "#6fbf5e", 240);
        // Cachimbo e mão
        t("M306 290L362 318", "#3a2015", 232, { w: 7 });
        t("M352 300H386L382 334Q368 346 354 332Z", "#7a4020", 238); e(369, 301, 16, 5, "#ff8a2b", 240, { em: .9 });
        t("M364 372L430 466", pano, 170, { w: 58 }); t("M430 466L388 372", pano, 200, { w: 46 }); t("M390 376L378 350", pele, 215, { w: 28 });
        t("M376 390L412 376", dobra, 210, { w: 6 });
        e(374, 340, 20, 15, pele2, 244); t("M362 334H384M361 342H384", "#4b2a19", 236, { w: 2.5 });
        // Caneca de café de ágata
        t("M472 722H520V776H472Z", "#f4f7ff", 150); t("M520 734Q542 734 538 752Q534 764 520 762", "#f4f7ff", 146, { w: 6 });
        e(496, 722, 25, 7, "#2d58b8", 160); e(496, 722, 19, 4.5, "#3a1c0e", 165);
        vela(84, 778, 70, "#ffffff", "#2a2430");
        foco.push([300, 254, 60, 78, 4.5], [372, 326, 34, 34, 3]);
        const cinza = [.86, .88, .95];
        fumaca.push({ x: 369, y: 296, larg: 10, tam: 2.6, cor: cinza, em: .35, sobe: 1 }, { x: 369, y: 296, larg: 10, tam: 2.6, cor: cinza, em: .35, sobe: 1 }, { x: 496, y: 718, larg: 26, tam: 2, cor: cinza, em: .3, sobe: .5 });
      },
    },

    oxala: {
      borda: [.45, .55, .7], luz: [.99, 1, 1.03], ambiente: .63, vela: .22,
      desenhar({ t, e, foco, fumaca }) {
        const br = "#ffffff", gelo = "#c3d8ec", prata = "#9fb4ca", prata2 = "#dce8f3", pele = "#6f452f";
        // Manto
        t("M242 262C190 300 168 480 132 726Q300 776 468 726C432 480 410 300 358 262Z", "#d3e2f0", 24, { desce: [320, 740] });
        // Saia em camadas com renda
        const saia = (y1, y2, a, b, z) => {
          t(`M${300 - a} ${y1}Q300 ${y1 - 14} ${300 + a} ${y1}Q${300 + b * .9} ${(y1 + y2) / 2} ${300 + b} ${y2}Q300 ${y2 + 34} ${300 - b} ${y2}Q${300 - b * .9} ${(y1 + y2) / 2} ${300 - a} ${y1}Z`, br, z, { desce: [y1, y2 + 20], sw: .5 });
          for (let k = -3; k <= 3; k++) t(`M${300 + k * a * .27} ${y1 + 16}Q${300 + k * b * .26} ${(y1 + y2) / 2} ${300 + k * b * .28} ${y2 + 4}`, gelo, z - 14, { w: 4, desce: [y1, y2 + 20], sw: .5 });
          t(`M${300 - b + 5} ${y2 - 3}Q300 ${y2 + 30} ${300 + b - 5} ${y2 - 3}`, "#86a9cb", z + 8, { w: 7, pt: [.1, 12], desce: [y1, y2 + 20], sw: .5 });
        };
        saia(600, 738, 120, 176, 90); saia(510, 640, 92, 142, 115); saia(428, 540, 64, 108, 140);
        // Tronco, laço e faixa
        t("M232 284Q300 250 368 284L366 440H234Z", br, 150);
        t("M234 408H366V436H234Z", prata2, 172); t("M240 422H360", prata, 182, { w: 6, pt: [.1, 12] });
        t("M300 352Q246 306 222 344Q216 384 300 366Q384 384 378 344Q354 306 300 352Z", br, 190);
        t("M290 362L262 470L292 456L300 372L308 456L338 470L310 362Z", br, 186, { desce: [370, 480], sw: .4 });
        t("M236 346Q262 344 292 358M364 346Q338 344 308 358M284 384L276 452M316 384L324 452", gelo, 172, { w: 4 });
        e(300, 360, 14, 14, prata2, 205);
        // Fios de contas brancas
        t("M258 268Q270 330 300 340Q330 330 342 268", "#f8fbff", 192, { w: 8, pt: [.1, 9] });
        t("M250 270Q262 350 300 366", "#a9c3dc", 186, { w: 7, pt: [.1, 9] });
        // Braços
        t("M242 296L194 372L238 428", br, 178, { w: 44 }); t("M204 346L216 396", gelo, 168, { w: 4 });
        e(246, 434, 17, 15, pele, 200); t("M222 412L238 428", prata, 196, { w: 34, cap: "butt" });
        t("M358 296L408 366L446 344", br, 178, { w: 44 }); t("M428 354L442 346", prata, 196, { w: 34, cap: "butt" });
        // Opaxorô: cajado com discos, pingentes e a pomba
        t("M458 92V772", "#7f97b0", 170, { w: 9 }); t("M456 96V768", "#eef5fb", 180, { w: 3 });
        for (const [y, r] of [[128, 30], [186, 40], [250, 50]]) {
          for (let k = -4; k <= 4; k++) {
            const x = 458 + k * r / 4.4;
            t(`M${x} ${y + 4}V${y + 28}`, "#7f97b0", 176, { w: 2.5, sw: .12 }); e(x, y + 32, 3.6, 5, "#f4f9ff", 190, { sw: .12 });
          }
          e(458, y, r, 8, "#8fa7bf", 196); e(458, y - 3, r - 3, 5, "#f2f8fd", 206);
        }
        e(458, 88, 9, 9, prata, 190);
        t("M428 64Q424 48 438 42Q450 38 456 50Q480 44 504 58Q486 62 480 72Q464 88 446 82Q430 78 428 64Z", br, 200);
        t("M456 54Q474 24 498 18Q494 44 476 66Z", "#eaf3fb", 215, { sw: .1 }); t("M429 56L418 60L430 63Z", "#f0a43a", 200); e(438, 53, 2.500, 2.500, "#1a2446", 215);
        e(456, 342, 18, 17, pele, 214); t("M445 336H467M444 344H468M446 352H466", "#4f2e1e", 205, { w: 2.5 });
        // Rosto atrás do filá, a franja de contas
        t("M282 220H318V276H282Z", "#5c3724", 160);
        t("M262 160H338Q342 208 326 232Q312 250 300 250Q288 250 274 232Q258 208 262 160Z", pele, 180);
        for (let k = -6; k <= 6; k++) {
          const x = 300 + k * 6.600;
          t(`M${x} 182V${286 - k * k * .7}`, k % 2 ? "#ffffff" : "#cfe1f1", 205, { w: 5.8, pt: [.1, 6.400], desce: [184, 275], sw: .28 });
        }
        // Adê, a coroa
        t("M252 180Q244 116 278 96Q300 60 322 96Q356 116 348 180Z", prata2, 205);
        t("M300 76V160M274 104Q268 130 272 160M326 104Q332 130 328 160", "#8fa7bf", 198, { w: 4 });
        for (const [x, y] of [[286, 124], [314, 124], [286, 146], [314, 146], [300, 106]]) e(x, y, 4, 4, "#ffffff", 222);
        t("M248 162Q300 176 352 162V182Q300 198 248 182Z", "#8fa7bf", 220); t("M254 174Q300 188 346 174", "#ffffff", 232, { w: 7, pt: [.1, 10] });
        e(300, 70, 9, 11, "#ffffff", 220);
        foco.push([300, 170, 60, 112, 3.2], [458, 175, 62, 170, 2.6]);
        fumaca.push({ x: 300, y: 760, larg: 560, tam: 3, cor: [1, 1, 1], em: .8, sobe: 1.7 });
      },
    },
  };

  /* ---------- WebGL ---------- */
  const VS = `
  attribute vec4 a0, a1, a2, aS;
  uniform vec2 uRes, uAnc, uGiro; uniform vec4 uLuz; uniform vec3 uBorda, uCor;
  uniform float uEsc, uF, uT, uDpr, uAmb, uVela;
  varying vec4 vC;
  void main(){
    vec3 p = a0.xyz; float alfa = 1., vida = 0.;
    p.x += sin(uT*1.25 + p.y*.014 + p.x*.006)*a2.z*13.;
    p.z += cos(uT*1.05 + p.x*.02)*a2.z*16.;
    if (a2.w > 0.) {
      vida = fract(uT*(.07 + .05*aS.x) + aS.y);
      p.y -= vida*230.*a2.w;
      p.x += sin(vida*6. + aS.z*2. + uT*.5)*(5. + 30.*vida);
      alfa = sin(3.1416*pow(vida, .6))*.6;
    }
    p.z -= 110.;
    float cy = cos(uGiro.x), sy = sin(uGiro.x), cx = cos(uGiro.y), sx = sin(uGiro.y);
    p = vec3(p.x*cy + p.z*sy, p.y, p.z*cy - p.x*sy);
    p = vec3(p.x, p.y*cx - p.z*sx, p.z*cx + p.y*sx);
    float persp = 1./(1. - p.z/1500.);
    vec2 fig = uAnc + p.xy*uEsc*persp;
    // Pó solto no ar
    vec2 po = vec2(fract(aS.x + uT*.004*(aS.z - .5))*uRes.x, fract(aS.y - uT*.008*(.4 + aS.z))*uRes.y);
    float k = smoothstep(0., 1., clamp(uF*1.7 - aS.z*.7, 0., 1.));
    vec2 pos = mix(po, fig, k);
    float meio = k*(1. - k)*4.;
    pos += vec2(sin(aS.x*40. + k*5.), cos(aS.y*40. + k*5.))*meio*46.;
    // Luz da vela sobre o relevo
    vec3 n = vec3(a2.xy, sqrt(max(0., 1. - dot(a2.xy, a2.xy))));
    vec3 l = vec3((uLuz.xy - fig)/uEsc, 150.);
    float dist = length(l); l /= dist;
    float vela = max(0., dot(n, l))*uLuz.w/(1. + dist*dist/52000.);
    float geral = uAmb + .55*dot(n, normalize(vec3(-.45, -.65, .62)));
    vec3 c = a1.rgb*(uCor*geral + vec3(1., .66, .32)*vela*uVela);
    c += uBorda*pow(1. - n.z, 1.6)*.55;
    c += vec3(1., .6, .25)*vela*.07;
    c = mix(c, a1.rgb*(1.05 + .25*sin(uT*9. + a0.x)), a1.a);
    float solto = step(aS.w, .012)*.6;
    c = mix(mix(a1.rgb, vec3(1., .78, .42), .7), c, k);
    vC = vec4(c, mix(solto, alfa, k*k));
    gl_Position = vec4(pos/uRes*vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    gl_PointSize = max(1.2, mix(2.4, a0.w*uEsc*persp, k))*uDpr;
  }`;
  const FS = `
  precision mediump float; varying vec4 vC;
  void main(){
    float a = vC.a*smoothstep(.5, .32, length(gl_PointCoord - .5));
    if (a < .01) discard;
    gl_FragColor = vec4(min(vC.rgb, 1.)*a, a);
  }`;
  const prog = gl.createProgram();
  for (const [tipo, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return; }
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const U = n => gl.getUniformLocation(prog, n), loc = {};
  for (const n of ["uRes", "uAnc", "uGiro", "uLuz", "uBorda", "uCor", "uEsc", "uF", "uT", "uDpr", "uAmb", "uVela"]) loc[n] = U(n);

  const buffer = dados => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW); return b; };
  const semente = buffer(Float32Array.from({ length: N * 4 }, Math.random));
  const ligar = (b, nome, n, passo, ini) => {
    const a = gl.getAttribLocation(prog, nome);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, passo, ini);
  };
  ligar(semente, "aS", 4, 0, 0);

  const paradas = [...document.querySelectorAll("[data-entidade]")].map(el => ({ el, fig: FIGURAS[el.dataset.entidade] })).filter(p => p.fig);
  if (!paradas.length) return;
  const preparar = p => { p.buf ||= buffer(pintar(p.fig.desenhar)); };
  // As outras figuras são preparadas depois, para o site abrir rápido
  paradas.slice(1).forEach((p, i) => setTimeout(() => preparar(p), 900 + i * 500));

  let W, H, DPR, ativa = null, gx = 0, gy = 0, inicio = null;
  const medir = () => {
    W = cv.clientWidth; H = cv.clientHeight; DPR = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * DPR; cv.height = H * DPR;
    gl.viewport(0, 0, cv.width, cv.height);
    if (calmo) requestAnimationFrame(quadro);
  };

  function quadro(ms) {
    inicio ??= ms;
    const t = calmo ? 2 : (ms - inicio) / 1000, luz = window.LUZ || { x: 0, y: 0, forca: 0 };
    // Figura mais próxima do centro da tela
    let melhor, menor = 1e9;
    for (const p of paradas) {
      p.r = p.el.getBoundingClientRect();
      const d = Math.abs(p.r.top + p.r.height / 2 - innerHeight / 2);
      if (d < menor) { menor = d; melhor = p; }
    }
    if (melhor !== ativa) {
      ativa = melhor; preparar(ativa);
      ligar(ativa.buf, "a0", 4, 48, 0); ligar(ativa.buf, "a1", 4, 48, 16); ligar(ativa.buf, "a2", 4, 48, 32);
      gl.uniform3fv(loc.uBorda, ativa.fig.borda); gl.uniform3fv(loc.uCor, ativa.fig.luz); gl.uniform1f(loc.uAmb, ativa.fig.ambiente); gl.uniform1f(loc.uVela, ativa.fig.vela);
    }
    const { r } = ativa, alcance = (innerHeight + r.height) / 2;
    let f = Math.max(0, Math.min(1, (alcance * .94 - menor) / (alcance * .42)));
    if (!calmo) f *= Math.min(1, Math.max(0, (t - .2) / 2.2)); // entrada
    const ax = r.left + r.width / 2, ay = r.top + r.height / 2;
    const forca = luz.forca && !luz.apagada ? 1 + (luz.treme || 0) * 2 : 0;
    const ox = forca && !calmo ? Math.max(-1, Math.min(1, (luz.x - ax) / W)) : 0, oy = forca && !calmo ? Math.max(-1, Math.min(1, (luz.y - ay) / H)) : 0;
    gx += (ox * .34 + (calmo ? 0 : Math.sin(t * .5) * .06) - gx) * .05; gy += (-oy * .1 - gy) * .05;

    gl.uniform2f(loc.uRes, W, H); gl.uniform2f(loc.uAnc, ax, ay); gl.uniform2f(loc.uGiro, gx, gy);
    gl.uniform4f(loc.uLuz, luz.x, luz.y, 0, forca);
    gl.uniform1f(loc.uEsc, Math.min(r.height / 800, r.width / 570)); gl.uniform1f(loc.uF, f); gl.uniform1f(loc.uT, t); gl.uniform1f(loc.uDpr, DPR);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, N);
    if (!calmo) requestAnimationFrame(quadro);
  }
  addEventListener("resize", medir);
  medir();
  if (calmo) for (const ev of ["scroll", "pointermove"]) addEventListener(ev, () => requestAnimationFrame(quadro), { passive: true });
  else requestAnimationFrame(quadro);
})();

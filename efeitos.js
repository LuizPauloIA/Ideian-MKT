/* Efeitos de rolagem · Ideian — ver efeitos.css para a lista */
(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const NS = "http://www.w3.org/2000/svg";
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const criar = (tag, at, pai) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); pai.appendChild(e); return e; };
  const naPagina = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height, left: r.left, w: r.width }; };

  /* ── 1. Fio condutor ─────────────────────────────────────────────────────
     Cada ponto: [seletor, x relativo, y relativo, no celular ('lado' = trilho na borda, 'meio' = centro), deslocamento x em px] */
  const svg = $("#fio");
  const rotas = [
    [["#inicio", .5, 1, "meio"], ["#sobre .painel", 1, .1, "lado", 28], ["#sobre .painel", 1, .9, "lado", 28],
     ["#frase", .06, .2, "lado"], ["#frase", .94, .82, "lado"],
     ["#servicos .painel--cabecalho", .9, .5, "lado"], ["#servicos .cartoes", .5, .62, "lado"], ["#processo", .5, 0, "lado"]],
    [["#processo", .5, 1, "lado"], ["#contato .painel--form", .5, 0, "lado"], ["#contato .botao", .5, .5, "meio"]],
  ].filter((r) => r.every(([s]) => $(s)));

  const fios = svg ? rotas.map(() => {
    const g = criar("g", {}, svg);
    const trilho = criar("path", { fill: "none", stroke: "rgb(255 255 255 / .08)", "stroke-width": 1.2, "stroke-dasharray": "2 7" }, g);
    const brilho = criar("path", { fill: "none", stroke: "#C8FF00", "stroke-opacity": .16, "stroke-width": 10, "stroke-linecap": "round" }, g);
    const nucleo = criar("path", { fill: "none", stroke: "#C8FF00", "stroke-width": 2, "stroke-linecap": "round" }, g);
    const ponta = criar("g", { opacity: 0 }, g);
    criar("circle", { r: 18, fill: "#C8FF00", opacity: .14 }, ponta);
    criar("circle", { r: 4.5, fill: "#C8FF00" }, ponta);
    return { trilho, brilho, nucleo, ponta, L: 0, am: [] };
  }) : [];

  const frase = $$(".frase span");
  const cartoes = $$("#processo .roda-cartao"), pontos = $$("#processo .roda-ponto");
  const botaoEnviar = $("#contato .botao");
  let acender = [], fr = null, pr = null, larguraAnterior = 0;

  function montar() {
    const cel = innerWidth <= 860;
    if (svg) {
      svg.style.height = "0px";
      svg.style.height = document.documentElement.scrollHeight + "px";
    }
    rotas.forEach((rota, n) => {
      const pts = rota.map(([sel, fx, fy, modo, dx = 0]) => {
        const r = naPagina($(sel));
        const x = cel && modo === "lado" ? innerWidth * (0.5 + (fx - 0.5) * 0.5) : r.left + fx * r.w + (cel ? 0 : dx);
        return [x, r.top + fy * r.h];
      });
      let d = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (y1 - y0) / 2;
        d += ` C${x0},${y0 + m} ${x1},${y1 - m} ${x1},${y1}`;
      }
      const f = fios[n];
      [f.trilho, f.brilho, f.nucleo].forEach((p) => p.setAttribute("d", d));
      f.L = f.nucleo.getTotalLength();
      f.am = [];
      for (let i = 0; i <= 240; i++) { const l = (f.L * i) / 240, p = f.nucleo.getPointAtLength(l); f.am.push([l, p.x, p.y]); }
      f.brilho.style.strokeDasharray = f.nucleo.style.strokeDasharray = f.L;
    });
    acender = $$("main .painel").filter((e) => !e.closest("#processo")).map((e) => { const r = naPagina(e); return { e, y: r.top + r.h * .3 }; });
    fr = $(".frase") && naPagina($(".frase"));
    pr = $("#processo.processo-fixo") && naPagina($("#processo"));
    larguraAnterior = innerWidth;
  }

  function atualizar() {
    const vh = innerHeight, alvo = scrollY + vh * .62;

    fios.forEach((f, n) => {
      const a = f.am; let l, x, y;
      if (reduzir || alvo >= a[a.length - 1][2]) [l, x, y] = a[a.length - 1];
      else if (alvo <= a[0][2]) [l, x, y] = a[0];
      else {
        let lo = 0, hi = a.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m][2] < alvo) lo = m; else hi = m; }
        const t = (alvo - a[lo][2]) / ((a[hi][2] - a[lo][2]) || 1);
        l = a[lo][0] + (a[hi][0] - a[lo][0]) * t; x = a[lo][1] + (a[hi][1] - a[lo][1]) * t; y = alvo;
      }
      f.brilho.style.strokeDashoffset = f.nucleo.style.strokeDashoffset = f.L - l;
      const andando = l > 0 && l < f.L - 1;
      f.ponta.setAttribute("opacity", andando ? 1 : 0);
      if (andando) f.ponta.setAttribute("transform", `translate(${x},${y})`);
      if (n === fios.length - 1 && botaoEnviar) botaoEnviar.classList.toggle("chegou", l >= f.L - 1);
    });
    acender.forEach((o) => o.e.classList.toggle("lit", reduzir || alvo > o.y));

    /* ── 2. Frase que acende ── */
    if (fr) {
      const ini = fr.top - vh * .85, fim = fr.top + fr.h - vh * .4;
      const p = reduzir ? 1 : limitar((scrollY - ini) / (fim - ini));
      frase.forEach((s, i) => { s.style.opacity = .14 + .86 * limitar(p * frase.length - i); });
    }

    /* ── 3. Como funciona · roda de cards ── */
    if (pr && cartoes.length) {
      const p = reduzir ? 1 : limitar((scrollY - pr.top) / (pr.h - vh));
      const nC = cartoes.length, posC = p * (nC - 1), ativoC = Math.round(posC);
      cartoes.forEach((c, i) => {
        const d = i - posC, ad = Math.min(Math.abs(d), 2.2);
        c.style.transform = `translate(-50%, calc(-50% + ${(d * 150).toFixed(1)}px)) scale(${(1 - ad * 0.13).toFixed(3)})`;
        c.style.opacity = (1 - ad * 0.52).toFixed(3);
        c.style.zIndex = 100 - Math.round(ad * 12);
        c.classList.toggle("ativo", i === ativoC);
      });
      pontos.forEach((pt, i) => { pt.classList.toggle("on", i === ativoC); pt.classList.toggle("feito", i < ativoC); });
    }
  }

  let raf = 0, refazer = false;
  const pedir = (r) => {
    if (r) refazer = true;
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (refazer) { refazer = false; montar(); } atualizar(); });
  };
  addEventListener("scroll", () => pedir(), { passive: true });
  addEventListener("resize", () => pedir(innerWidth !== larguraAnterior));
  new ResizeObserver(() => pedir(true)).observe(document.body);
  if (document.fonts) document.fonts.ready.then(() => pedir(true));
  addEventListener("load", () => pedir(true));
  montar(); atualizar();

  /* ── 4. Rótulos que decodificam ───────────────────────────────────────── */
  const sinais = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+";
  if (!reduzir) {
    const decodificar = (el) => {
      const txt = el.dataset.txt, t0 = performance.now(), dur = 750;
      const passo = (agora) => {
        const p = limitar((agora - t0) / dur), n = Math.floor(p * txt.length);
        el.textContent = [...txt].map((c, i) => (i < n || c === " " || c === "·" ? c : sinais[(Math.random() * sinais.length) | 0])).join("");
        if (p < 1) requestAnimationFrame(passo); else el.textContent = txt;
      };
      requestAnimationFrame(passo);
    };
    const ioRotulo = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      ioRotulo.unobserve(e.target);
      decodificar(e.target);
    }), { rootMargin: "0px 0px -12% 0px" });
    $$("main .rotulo").forEach((el) => { el.dataset.txt = el.textContent; ioRotulo.observe(el); });
  }

  /* ── 5. Cards: ícones animam ao entrar; brilho e inclinação no desktop ─ */
  const ioVivo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.classList.add("vivo"); }), { rootMargin: "0px 0px -15% 0px" });
  $$(".cartao").forEach((el) => {
    ioVivo.observe(el);
    el.addEventListener("mouseenter", () => { el.classList.remove("vivo"); void el.offsetWidth; el.classList.add("vivo"); });
  });
  if (fino) {
    $$(".spot").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        el.style.setProperty("--mx", x + "px"); el.style.setProperty("--my", y + "px");
        if (el.classList.contains("tilt") && el.classList.contains("visto") && !reduzir)
          el.style.transform = `perspective(800px) rotateX(${(.5 - y / r.height) * 7}deg) rotateY(${(x / r.width - .5) * 7}deg) translateY(-4px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* ── 6. Painéis com números ───────────────────────────────────────────── */
  const hud = $("#hud");
  if (hud) {
    const contar = () => $$("#hud strong[data-ate]").forEach((el) => {
      const de = +el.dataset.de, ate = +el.dataset.ate, dec = +(el.dataset.dec || 0), pre = el.dataset.pre || "", pos = el.dataset.pos || "";
      const t0 = performance.now(), dur = 1600;
      const passo = (agora) => {
        const p = limitar((agora - t0) / dur), e = 1 - (1 - p) ** 3;
        el.textContent = pre + (de + (ate - de) * e).toFixed(dec).replace(".", ",") + pos;
        if (p < 1) requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    });
    new IntersectionObserver((es, io) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      hud.classList.add("vivo"); io.disconnect();
      if (!reduzir) contar();
    }), { threshold: .35 }).observe(hud);
  }

  /* ── 7. Acabamento (só desktop): rolagem suave, botões magnéticos, brilho no formulário ── */
  if (fino && !reduzir) {
    document.body.classList.add("suave-on");
    addEventListener("load", () => {
      if (window.Lenis) new window.Lenis({ autoRaf: true, anchors: { offset: -72 }, lerp: .1 });
    });

    const mags = $$(".mag");
    let mx = -999, my = -999, pend = 0;
    addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      if (pend) return;
      pend = requestAnimationFrame(() => {
        pend = 0;
        mags.forEach((m) => {
          const r = m.getBoundingClientRect(), dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
          const raio = Math.min(Math.max(r.width, r.height) * .5 + 60, 220);
          m.style.translate = Math.hypot(dx, dy) < raio ? `${limitar(dx * .3, -12, 12).toFixed(1)}px ${limitar(dy * .35, -10, 10).toFixed(1)}px` : "";
        });
      });
    }, { passive: true });
    mags.forEach((m) => { m.style.transition = (getComputedStyle(m).transition || "") + ", translate .3s cubic-bezier(.2,.8,.2,1)"; });

    const form = $(".painel--form"), blob = $(".painel--form .blob");
    if (form && blob) {
      let bx = 0, by = 0, visivel = false, laco = 0;
      const mover = () => {
        const r = form.getBoundingClientRect();
        const dentro = mx > r.left && mx < r.right && my > r.top && my < r.bottom;
        const tx = dentro ? mx - r.left : r.width * .5, ty = dentro ? my - r.top : r.height * .55;
        bx += (tx - bx) * .08; by += (ty - by) * .08;
        blob.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px)`;
        laco = visivel ? requestAnimationFrame(mover) : 0;
      };
      new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel && !laco) laco = requestAnimationFrame(mover); }).observe(form);
    }
  }

  /* ── 8. Carrossel dos serviços (dots no mobile) ── */
  const carrossel = $("#servicos .cartoes"), cPontos = $$("#servicos .carrossel-pontos b");
  if (carrossel && cPontos.length) {
    const cartoesServ = () => [...carrossel.querySelectorAll(".cartao")];
    const marcar = () => {
      const centro = carrossel.scrollLeft + carrossel.clientWidth / 2;
      let idx = 0, best = Infinity;
      cartoesServ().forEach((c, i) => { const cc = c.offsetLeft + c.offsetWidth / 2, dist = Math.abs(cc - centro); if (dist < best) { best = dist; idx = i; } });
      cPontos.forEach((b, i) => b.classList.toggle("on", i === idx));
    };
    carrossel.addEventListener("scroll", () => requestAnimationFrame(marcar), { passive: true });
    cPontos.forEach((b, i) => b.addEventListener("click", () => {
      const c = cartoesServ()[i];
      if (c) carrossel.scrollTo({ left: c.offsetLeft - (carrossel.clientWidth - c.offsetWidth) / 2, behavior: "smooth" });
    }));
    marcar();
  }
})();

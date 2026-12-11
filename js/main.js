/* ============================================================
   9.EXE — boot sequence
   0s   : raw, unstyled HTML (no CSS at all)
   3s   : boot HUD appears, CSS is "installed" in 4 stages,
          each stage hits with a glitch, the last one with a
          full-screen pixel dissolve.
   ============================================================ */
(() => {
  "use strict";

  /* ---------------- config ---------------- */
  const RAW_TIME = 5000;          // how long the "dumb" page is shown
  const STEP_TIME = 620;          // time between CSS stages
  const EMAIL = "hello@example.com";
  const ICON_CDN = "https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons";
  const ICON_RES = 20; // lower = chunkier pixels
  const CSS_VERSION = "3"; // bump after editing CSS so phones don't keep an old cached copy
  const STAGES = [
    { href: "css/01-type.css",   name: "01-type.css   fonts" },
    { href: "css/02-layout.css", name: "02-layout.css grid" },
    { href: "css/03-skin.css",   name: "03-skin.css   colors" },
    { href: "css/04-magic.css",  name: "04-magic.css  ✦ pixels" },
  ];

  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let running = false;
  let bumps = 0;

  /* ---------------- palette + sprites ---------------- */
  const PAL = {
    ".": null,
    K: "#17141f", W: "#ffffff", R: "#ef3f4f", L: "#ff8a96", D: "#b3203a",
    O: "#c2740a", Y: "#ffd23f", y: "#fff1a8", B: "#3b2cf0", b: "#6b5dff",
    S: "#ffcfa8", H: "#2b2238", P: "#ff3d8b", N: "#1d2a6b", C: "#eef6fb",
    c: "#cfe4f0", o: "#9fc3d9", G: "#1fae5b",
  };

  const SPRITES = {
    heart: [
      "..RRR...RRR..",
      ".RLLRR.RRRRR.",
      "RLLRRRRRRRRRD",
      "RLRRRRRRRRRRD",
      "RRRRRRRRRRRRD",
      "RRRRRRRRRRRDD",
      ".RRRRRRRRRDD.",
      "..RRRRRRRDD..",
      "...RRRRRDD...",
      "....RRRDD....",
      ".....RDD.....",
      "......D......",
    ],
    cloud: [
      ".....oooo.......",
      "....oCCCCo.ooo..",
      "..ooCCCCCCoCCCo.",
      ".oCCCCCCCCCCCCCo",
      "oCCCCCCCCCCCCCCo",
      "occcccccccccccco",
      ".oooooooooooooo.",
    ],
    star: [
      "....K....",
      "...KYK...",
      "...KYK...",
      "KKKKYKKKK",
      "KYYYyYYYK",
      ".KYYYYYK.",
      "..KYYYK..",
      ".KYYKYYK.",
      ".KYK.KYK.",
      ".KK...KK.",
    ],
    coin: [
      "..KKKK..",
      ".KYYYYK.",
      "KYyYYOYK",
      "KYyYYOYK",
      "KYyYYOYK",
      "KYyYYOYK",
      ".KYYYYK.",
      "..KKKK..",
    ],
    lock: [
      "...KKKK...",
      "..KK..KK..",
      "..K....K..",
      "..K....K..",
      "KKKKKKKKKK",
      "KYyYYYYYOK",
      "KYyYKKYYOK",
      "KYyYKKYYOK",
      "KYyYYKYYOK",
      "KYYYYYYYOK",
      "KOOOOOOOOK",
      "KKKKKKKKKK",
    ],
    player: [
      "...HHHH...",
      "..HHHHHH..",
      ".HHHHHHHH.",
      ".HSSSSSSH.",
      ".SSKSSKSS.",
      ".SSKSSKSS.",
      ".SSSSSSSS.",
      "..SSPPSS..",
      "...SSSS...",
      "..BBBBBB..",
      ".BBBWWBBB.",
      "SBBBBBBBBS",
      "S.BBBBBB.S",
      "..NNNNNN..",
      "..NN..NN..",
      ".KKK..KKK.",
    ],
    arrow: [
      "K...........",
      "KK..........",
      "KWK.........",
      "KWWK........",
      "KWWWK.......",
      "KWWWWK......",
      "KWWWWWK.....",
      "KWWWWWWK....",
      "KWWWWWWWK...",
      "KWWWWWWWWK..",
      "KWWWWWKKKKK.",
      "KWWKWWK.....",
      "KWK.KWWK....",
      "KK..KWWK....",
      "K....KWWK...",
      ".....KWWK...",
      "......KK....",
    ],
    hand: [
      "....KK.......",
      "...KWWK......",
      "...KWWK......",
      "...KWWK......",
      "...KWWKKK....",
      "...KWWKWWKKK.",
      "KK.KWWKWWKWWK",
      "KWKKWWWWWWWWK",
      "KWWKWWWWWWWWK",
      ".KWWWWWWWWWWK",
      "..KWWWWWWWWWK",
      "..KWWWWWWWWK.",
      "...KWWWWWWWK.",
      "....KWWWWWK..",
      "....KKKKKKK..",
    ],
  };

  /** Render a sprite (array of strings) to an SVG string, merging horizontal runs. */
  function sprite(rows, cls = "") {
    const h = rows.length;
    const w = rows[0].length;
    let rects = "";
    rows.forEach((row, y) => {
      let x = 0;
      while (x < w) {
        const ch = row[x];
        if (!PAL[ch]) { x++; continue; }
        let run = 1;
        while (x + run < w && row[x + run] === ch) run++;
        rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${PAL[ch]}"/>`;
        x += run;
      }
    });
    return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;
  }

  function spriteCursor(rows, scale, hx, hy) {
    const svg = sprite(rows)
      .replace("<svg ", `<svg width="${rows[0].length * scale}" height="${rows.length * scale}" `);
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hx} ${hy}`;
  }

  /* ---------------- 5×7 block font ---------------- */
  const FONT = {
    A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
    C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
    D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
    E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
    G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
    H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
    J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
    K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
    L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
    M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
    N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
    O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
    Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
    R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
    S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
    T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
    W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
    X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
    Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
    Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
    "!": ["#", "#", "#", "#", "#", ".", "#"],
    "-": ["...", "...", "...", "###", "...", "...", "..."],
    " ": ["..", "..", "..", "..", "..", "..", ".."],
  };

  function blockRow(word) {
    let x = 0;
    let html = "";
    for (const ch of word.toUpperCase()) {
      const glyph = FONT[ch] || FONT[" "];
      glyph.forEach((row, y) => {
        [...row].forEach((c, cx) => {
          if (c !== "#") return;
          const bx = x + cx;
          const delay = (0.25 + bx * 0.018 + Math.random() * 0.35).toFixed(3);
          html += `<i style="--x:${bx};--y:${y};--d:${delay}s"></i>`;
        });
      });
      x += glyph[0].length + 1;
    }
    return `<span class="blk-row" style="--w:${x - 1};--h:7">${html}</span>`;
  }

  /* ---------------- decorations (stage 4) ---------------- */
  function el(html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    const node = t.content.firstElementChild;
    node.setAttribute("data-decor", "");
    return node;
  }

  function buildDecor() {
    // big block letters
    const big = document.querySelector(".hero-big");
    if (big) {
      const words = (big.dataset.blocks || big.textContent).trim().split(/\s+/);
      const blocks = el(`<span class="blocks" aria-hidden="true">${words.map(blockRow).join("")}</span>`);
      big.before(blocks);
    }

    const hero = document.querySelector(".hero");
    if (hero) {
      hero.append(el(`<div class="cloud cloud-1">${sprite(SPRITES.cloud)}</div>`));
      hero.append(el(`<div class="cloud cloud-2">${sprite(SPRITES.cloud)}</div>`));
      hero.append(el(`<div class="cloud cloud-3">${sprite(SPRITES.cloud)}</div>`));
      hero.append(el(`<aside class="sticky sticky-yellow" aria-label="Mini game">
        <b>1UP</b><span>Hover the<br>blocks!</span><span class="bump-count">BUMPS: <span data-bumps>${bumps}</span></span>
      </aside>`));
      hero.append(el(`<aside class="sticky sticky-pink" aria-hidden="true">
        ${sprite(SPRITES.star)}<span>100% hand<br>made pixels</span>
      </aside>`));
    }

    const stats = document.querySelector(".stats");
    if (stats) stats.prepend(el(`<li class="stat-heart" aria-hidden="true">${sprite(SPRITES.heart)}</li>`));

    const card = document.querySelector(".player-card");
    if (card) {
      card.append(el(`<div class="hp" aria-hidden="true"><span>HP</span><span class="hp-bar">${"<span></span>".repeat(10)}</span></div>`));
    }

    document.querySelectorAll("[data-sprite]").forEach((box) => {
      const s = SPRITES[box.dataset.sprite];
      if (s) box.append(el(`<span style="display:contents">${sprite(s)}</span>`));
    });

    // skill logos (Devicon), redrawn small on a canvas so they come out pixelated
    document.querySelectorAll(".skill-grid li[data-icon]").forEach((li) => {
      const name = li.dataset.icon;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = ICON_RES;
      canvas.className = "skill-icon";
      canvas.setAttribute("aria-hidden", "true");
      canvas.setAttribute("data-decor", "");
      li.prepend(canvas);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => canvas.getContext("2d").drawImage(img, 0, 0, ICON_RES, ICON_RES);
      img.onerror = () => canvas.remove(); // offline → fall back to the colored dot
      img.src = `${ICON_CDN}/${name}/${name}-original.svg`;
    });

    const contact = document.querySelector(".contact");
    if (contact) {
      [["6%", "14%"], ["90%", "10%"], ["84%", "78%"]].forEach(([l, t]) => {
        contact.append(el(`<span class="spark" style="left:${l};top:${t}">${sprite(SPRITES.star)}</span>`));
      });
    }

    // seamless ticker: duplicate the track text
    const track = document.querySelector(".ticker-track");
    if (track && !track.dataset.orig) {
      track.dataset.orig = track.textContent;
      track.textContent = (track.textContent + " ").repeat(4);
    }

    root.style.setProperty("--cursor", `${spriteCursor(SPRITES.arrow, 2, 0, 0)}, auto`);
    root.style.setProperty("--cursor-hand", `${spriteCursor(SPRITES.hand, 2, 10, 0)}, pointer`);
  }

  function clearDecor() {
    document.querySelectorAll("[data-decor]").forEach((n) => n.remove());
    document.querySelectorAll(".reveal").forEach((n) => n.classList.remove("reveal", "in"));
    const track = document.querySelector(".ticker-track");
    if (track && track.dataset.orig) {
      track.textContent = track.dataset.orig;
      delete track.dataset.orig;
    }
    root.style.removeProperty("--cursor");
    root.style.removeProperty("--cursor-hand");
  }

  /* ---------------- interactions (stage 4) ---------------- */
  function onBlockOver(e) {
    const b = e.target;
    if (b.tagName !== "I" || !b.closest(".blocks") || b.classList.contains("bump")) return;
    if (!b.classList.contains("landed")) return;
    b.classList.add("bump");
    bumps++;
    const out = document.querySelector("[data-bumps]");
    if (out) out.textContent = bumps;
  }
  function onAnimEnd(e) {
    const b = e.target;
    if (b.tagName !== "I" || !b.closest(".blocks")) return;
    if (e.animationName === "block-drop") b.classList.add("landed");
    if (e.animationName === "block-bump") b.classList.remove("bump");
  }
  document.addEventListener("pointerover", onBlockOver);
  document.addEventListener("animationend", onAnimEnd);

  let observer;
  function startReveal() {
    const targets = document.querySelectorAll(
      "section > h2, .section-lead, .about-grid, .skill-grid li, .projects > li, .timeline li, .contact-lead, .quest-card"
    );
    observer && observer.disconnect();
    observer = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          observer.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    targets.forEach((t, i) => {
      t.classList.add("reveal");
      t.style.transitionDelay = `${(i % 4) * 70}ms`;
      observer.observe(t);
    });
  }

  function countUp() {
    document.querySelectorAll("[data-count]").forEach((n) => {
      const target = +n.dataset.count;
      const steps = 14;
      let i = 0;
      n.textContent = "0";
      const t = setInterval(() => {
        i++;
        n.textContent = Math.round((target * i) / steps);
        if (i >= steps) clearInterval(t);
      }, 70);
    });
  }

  function toast(msg) {
    document.querySelectorAll(".toast").forEach((t) => t.remove());
    const t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    t.textContent = msg;
    document.body.append(t);
    setTimeout(() => t.remove(), 3200);
  }

  /* contact form → opens the visitor's mail app */
  const form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const subject = encodeURIComponent(`Hello from ${d.get("name")}`);
      const body = encodeURIComponent(`${d.get("message")}\n\n— ${d.get("name")} (${d.get("email")})`);
      location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
      toast("► Opening your mail app… GG!");
    });
  }

  /* ---------------- CSS loading ---------------- */
  function loadCSS(href) {
    return new Promise((resolve) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `${href}?v=${CSS_VERSION}`;
      link.setAttribute("data-boot", "");
      link.onload = link.onerror = () => resolve(link);
      document.head.append(link);
    });
  }

  function preload() {
    // warm the cache so each stage swaps in instantly
    ["css/boot.css", ...STAGES.map((s) => s.href)].forEach((href) => {
      const l = document.createElement("link");
      l.rel = "preload";
      l.as = "style";
      l.href = `${href}?v=${CSS_VERSION}`;
      document.head.append(l);
    });
    if (document.fonts && document.fonts.load) {
      ["16px Silkscreen", "700 16px Silkscreen", "16px VT323", "16px 'Space Grotesk'", "500 16px 'Space Grotesk'"]
        .forEach((f) => document.fonts.load(f).catch(() => {}));
    }
  }

  /* ---------------- effects ---------------- */
  async function glitch() {
    if (reduceMotion) return;
    root.classList.add("is-glitch");
    const flash = document.createElement("div");
    flash.className = "boot-flash";
    document.body.append(flash);
    await wait(180);
    root.classList.remove("is-glitch");
    flash.remove();
  }

  /** Steps through cells over `dur` ms using timers (keeps working in background tabs). */
  function stepCells(cells, dur, draw) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      let i = 0;
      (function tick() {
        const p = Math.min(1, (performance.now() - t0) / dur);
        const n = Math.floor(p * cells.length);
        for (; i < n; i++) draw(cells[i]);
        if (p < 1) setTimeout(tick, 16);
        else resolve();
      })();
    });
  }

  async function pixelWipe(midway) {
    if (reduceMotion) { await midway(); return; }
    const canvas = document.createElement("canvas");
    canvas.id = "pixel-wipe";
    const W = innerWidth;
    const H = innerHeight;
    canvas.width = W;
    canvas.height = H;
    document.body.append(canvas);
    const ctx = canvas.getContext("2d");
    const size = Math.max(22, Math.round(Math.min(W, H) / 16));
    const cells = [];
    for (let y = 0; y < Math.ceil(H / size); y++)
      for (let x = 0; x < Math.ceil(W / size); x++) cells.push([x, y]);
    const shuffle = (a) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const colors = ["#3b2cf0", "#3b2cf0", "#ff3d8b", "#17141f", "#ffd23f", "#6b5dff"];

    shuffle(cells);
    await stepCells(cells, 420, ([x, y]) => {
      ctx.fillStyle = colors[(Math.random() * colors.length) | 0];
      ctx.fillRect(x * size, y * size, size, size);
    });
    await midway();
    await wait(120);
    shuffle(cells);
    await stepCells(cells, 560, ([x, y]) => ctx.clearRect(x * size, y * size, size, size));
    canvas.remove();
  }

  function makeHud() {
    const hud = document.createElement("div");
    hud.className = "boot-hud";
    hud.setAttribute("role", "status");
    hud.innerHTML = `
      <p>C:\\9&gt; install style.css</p>
      <ol>${STAGES.map((s) => `<li><span class="n">${s.name}</span><span class="s"></span></li>`).join("")}</ol>
      <div class="boot-bar"><i></i></div>`;
    document.body.append(hud);
    return hud;
  }

  /* ---------------- the boot sequence ---------------- */
  async function boot() {
    if (running) return;
    running = true;

    // Start the 3s "dumb page" countdown only once the visitor can actually see the page
    // (a page opened in a background tab would otherwise finish the intro unseen).
    if (document.visibilityState !== "visible") {
      await new Promise((resolve) => {
        const onVis = () => {
          if (document.visibilityState === "visible") {
            document.removeEventListener("visibilitychange", onVis);
            resolve();
          }
        };
        document.addEventListener("visibilitychange", onVis);
      });
    }
    await wait(RAW_TIME);

    await loadCSS("css/boot.css");
    const hud = makeHud();
    const items = hud.querySelectorAll("li");
    const bar = hud.querySelector(".boot-bar i");
    await wait(450);

    for (let i = 0; i < STAGES.length; i++) {
      items[i].classList.add("run");
      await wait(i === 0 ? 260 : STEP_TIME - 200);

      const isLast = i === STAGES.length - 1;
      const apply = async () => {
        if (isLast) buildDecor();
        await loadCSS(STAGES[i].href);
        if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, wait(800)]);
      };

      if (isLast) await pixelWipe(apply);
      else { await apply(); await glitch(); }

      items[i].classList.replace("run", "ok");
      bar.style.width = `${((i + 1) / STAGES.length) * 100}%`;
    }

    root.classList.add("is-styled");
    countUp();
    startReveal();

    hud.querySelector("p").textContent = "READY! PRESS START ►";
    await wait(1300);
    hud.classList.add("bye");
    await wait(320);
    hud.remove();
    running = false;
  }

  /** Jump straight to the final look (for ?skip). */
  async function skip() {
    buildDecor();
    for (const s of STAGES) await loadCSS(s.href);
    root.classList.add("is-styled");
    startReveal();
  }

  function reset() {
    document.querySelectorAll("link[data-boot]").forEach((l) => l.remove());
    root.classList.remove("is-styled", "is-glitch");
    clearDecor();
    observer && observer.disconnect();
  }

  document.getElementById("replay")?.addEventListener("click", () => {
    if (running) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    reset();
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
    boot();
  });

  preload();
  if (params.has("skip")) skip();
  else boot();
})();

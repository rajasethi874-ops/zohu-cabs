(() => {
const C = window.CABS, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const touch = matchMedia("(hover: none) and (pointer: coarse)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- cars (one drawing source for the whole site) ---------- */
const wheel = (x, r) => `<g class="w"><circle cx="${x}" cy="124" r="${r}" fill="#15191b"/><circle cx="${x}" cy="124" r="${r * .62}" fill="#cfd6d8"/>${[0, 72, 144, 216, 288].map(a => `<rect x="${x - 3}" y="${124 - r * .6}" width="6" height="${r * .55}" fill="#6d787c" transform="rotate(${a} ${x} 124)"/>`).join("")}<circle cx="${x}" cy="124" r="5" fill="#15191b"/></g>`;
const CARS = {
  sedan: { body: "M14 112C9 94 13 82 30 78L78 70C104 46 132 30 172 28H226C262 30 284 46 308 68C346 72 384 78 398 92C406 101 406 114 402 124H360A35 35 0 0 0 290 124H130A35 35 0 0 0 60 124H22Z",
    glass: ["M94 69C113 50 138 39 166 38H186V69Z", "M196 38H226C251 40 270 52 288 69H196Z"], door: "M191 38V118M112 74V96", r: 28, paint: "#ffffff" },
  suv: { body: "M14 112C8 90 12 62 28 50C44 28 68 19 110 17H226C264 19 290 42 314 65C350 69 388 76 400 91C407 101 406 114 402 124H360A35 35 0 0 0 290 124H130A35 35 0 0 0 60 124H22Z",
    glass: ["M36 60C48 38 70 29 100 28V62H38Z", "M110 28H192V62H110Z", "M202 28H226C254 30 276 46 294 64L202 62Z"], door: "M197 28V118M105 28V92", r: 29, paint: "#e9edf0" },
  crysta: { body: "M12 112C7 78 10 40 26 20C38 9 60 7 100 7H232C270 9 296 36 320 60C360 62 394 70 403 88C409 100 407 114 403 124H362A37 37 0 0 0 288 124H132A37 37 0 0 0 58 124H20Z",
    glass: ["M30 54C32 36 38 22 52 19H98V56H30Z", "M108 19H196V56H108Z", "M206 19H232C260 21 282 40 300 59L206 56Z"], door: "M201 19V118M103 19V90", r: 31, paint: "#dfe3e2" }
};
$$("svg[data-car]").forEach(el => {
  const c = CARS[el.dataset.car];
  el.setAttribute("viewBox", "0 0 420 156"); el.setAttribute("aria-hidden", "true"); el.classList.add("car");
  el.innerHTML = `<ellipse cx="210" cy="151" rx="196" ry="6" fill="#0005"/><g class="bodywork"><path d="${c.body}" fill="${c.paint}"/><path d="M13 97H404L405 108H13Z" fill="#ffc629"/>${c.glass.map(g => `<path d="${g}" fill="#26343a"/>`).join("")}<path d="${c.glass[c.glass.length - 1]}" fill="#fff" opacity=".12"/><path d="${c.door}" stroke="#0003" stroke-width="2" fill="none"/><rect x="164" y="78" width="18" height="4" rx="2" fill="#0006"/><rect x="${c.r > 28 ? 262 : 258}" y="78" width="18" height="4" rx="2" fill="#0006"/><path d="M376 82Q396 84 400 94H380Q374 90 376 82Z" fill="#fff3bf" stroke="#0002"/><path d="M14 82Q28 80 30 94H12Z" fill="#d3382c"/></g>${wheel(95, c.r)}${wheel(325, c.r)}`;
});

/* ---------- booking ---------- */
const form = $("#book");
const state = { from: document.body.dataset.from || "Delhi", to: document.body.dataset.to || "Jaipur" };

// "+91 98765 43210", "098765 43210" and "98765 43210" all become 919876543210.
const phone = (() => {
  const d = String(C.whatsapp || "").replace(/\D/g, "").replace(/^0+/, "");
  return d.length === 10 ? "91" + d : d;
})();
// Half an emoji (a lone surrogate) would make encodeURIComponent throw.
const link = text => `https://wa.me/${phone}?text=${encodeURIComponent(text.replace(/[\uD800-\uDFFF]/gu, ""))}`;
// Phones: same tab, which hands over to the WhatsApp app and also works in in-app browsers that ignore new windows.
const aim = (a, text) => { a.href = link(text); if (!touch) { a.target = "_blank"; a.rel = "noopener"; } };

$$("[data-wa]").forEach(a => aim(a, a.dataset.wa || `Hi Zohu Cabs, I need a cab from ${state.from} to ${state.to}.`));

if (form) {
  const f = form.elements, sends = $$("[data-send]"), bubble = $("#bubble"), dir = $(".dir"), swap = $(".swap");
  // Dates are plain "YYYY-MM-DD" strings on the Indian calendar, whatever the device's time zone.
  const india = (days = 0) => new Date(Date.now() + 198e5 + days * 864e5).toISOString();
  const day = days => india(days).slice(0, 10);
  const nice = v => v ? new Date(v + "T00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "to be decided";
  const HINT = { Delhi: "e.g. Dwarka Sector 10, or IGI T3", Jaipur: "e.g. Malviya Nagar, or Jaipur Junction" };
  const typed = {}; // pickup text remembered per city, so a swap never sends a Delhi address for a Jaipur pickup

  f.date.value = day(1); f.back.value = day(2); f.pickup.maxLength = 200;

  const compose = () => {
    const pickup = f.pickup.value.replace(/\s+/g, " ").trim();
    const lines = ["Hi Zohu Cabs, I want to book a cab.", ""];
    lines.push(`Route: ${state.from} to ${state.to}`);
    lines.push(`Trip: ${f.trip.value === "round" ? "Round trip" : "One way"}`);
    if (pickup) lines.push(`Pickup: ${pickup}`);
    lines.push(`Date: ${nice(f.date.value)}, ${f.time.selectedOptions[0].text}`);
    if (f.trip.value === "round") lines.push(`Return: ${nice(f.back.value)}`);
    lines.push(`Car: ${C.cars[f.car.value]}`);
    lines.push("", "Please share today's fare and confirm the car.");
    return lines.join("\n");
  };

  const sync = () => {
    const round = f.trip.value === "round", now = india(), today = now.slice(0, 10);
    $("#backwrap").hidden = !round; form.classList.toggle("round", round);
    f.back.disabled = !round; f.back.required = round; // a hidden invalid field would block submit silently
    f.date.min = today; f.back.min = f.date.value > today ? f.date.value : today;
    const late = f.date.value === today && f.time.value.padStart(5, "0") <= now.slice(11, 16);
    f.time.setCustomValidity(late ? "This time has already passed today. Please pick a later time or another date." : "");
    const text = compose();
    if (bubble && bubble.textContent !== text) {
      bubble.textContent = text;
      if (!calm.matches && bubble.animate) bubble.animate([{ transform: "scale(.94)" }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(.16,1,.3,1)" });
    }
  };
  const showForm = () => form.scrollIntoView({ block: form.offsetHeight > innerHeight - 100 ? "start" : "center", behavior: calm.matches ? "auto" : "smooth" });

  form.addEventListener("input", e => {
    // Moving the departure past the return pulls the return along. A return typed too early is left for validation to explain.
    if (e.target === f.date && f.date.value && f.back.value < f.date.value) f.back.value = f.date.value;
    sync();
  });
  const send = () => {
    const url = link(compose());
    if (touch) location.href = url; else window.open(url, "_blank", "noopener"); // noopener always returns null, so the result says nothing
  };
  form.addEventListener("submit", e => {
    e.preventDefault(); sync();
    if (!form.reportValidity()) return;
    send();
  });
  // The other WhatsApp buttons send the same trip, so they need the same checks.
  // Their href stays a plain chat link: Google Analytics records link addresses, and trip details must not reach it.
  sends.forEach(a => a.addEventListener("click", e => {
    e.preventDefault(); sync();
    if (form.checkValidity()) return send();
    showForm(); setTimeout(() => form.reportValidity(), calm.matches ? 0 : 700);
  }));

  let turn = 0, flip;
  const label = () => {
    $("#from").textContent = state.from; $("#to").textContent = state.to; dir.classList.remove("flip");
  };
  swap.addEventListener("click", () => {
    swap.style.transform = `rotate(${turn += 180}deg)`;
    typed[state.from] = f.pickup.value;
    [state.from, state.to] = [state.to, state.from];
    f.pickup.value = typed[state.from] || ""; f.pickup.placeholder = HINT[state.from] || "";
    sends.forEach(a => { const t = a.lastChild; if (t.nodeType === 3) t.data = t.data.replace(`${state.to} to ${state.from}`, `${state.from} to ${state.to}`); });
    sync(); clearTimeout(flip);
    if (calm.matches) label(); else { dir.classList.add("flip"); flip = setTimeout(label, 180); }
  });
  $$("[data-pick]").forEach(b => b.addEventListener("click", () => {
    f.car.value = b.dataset.pick; sync(); showForm();
    // On phones, focusing the text box would pop up the keyboard in the middle of the scroll.
    if (touch) { form.tabIndex = -1; form.focus({ preventScroll: true }); } else f.pickup.focus({ preventScroll: true });
  }));
  sync();
  addEventListener("pageshow", sync); // back button: browsers restore fields after this script ran, and the day may have changed
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
}

/* ---------- reveal on view ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .18, rootMargin: "0px 0px -6% 0px" });
$$(".rise,.lane,.sights figure").forEach(e => io.observe(e));

/* ---------- roadside scenery ---------- */
const A = (x, y, w, h, fill) => `<path d="M${x} ${y + h}V${y + w * .55}Q${x} ${y + w * .2} ${x + w / 2} ${y}Q${x + w} ${y + w * .2} ${x + w} ${y + w * .55}V${y + h}Z" fill="${fill}"/>`;
const R = (x, y, w, h, fill, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const dome = (x, y, w, fill) => `<path d="M${x} ${y}C${x - w * .06} ${y - w * .5} ${x + w * .36} ${y - w * .55} ${x + w / 2} ${y - w * .82}C${x + w * .64} ${y - w * .55} ${x + w * 1.06} ${y - w * .5} ${x + w} ${y}Z" fill="${fill}"/>`;
const chhatri = (x, y, w, c, d) => dome(x, y, w, d) + R(x - w * .08, y, w * 1.16, w * .1, c) + [0, .3, .6, .88].map(k => R(x + w * k, y + w * .1, w * .12, w * .6, c)).join("") + R(x - w * .08, y + w * .68, w * 1.16, w * .14, c);
const range = n => [...Array(n).keys()];
const cren = (x, y, w, c) => range(Math.floor(w / 18)).map(i => `<path d="M${x + i * 18} ${y}v-9q6-8 12 0v9z" fill="${c}"/>`).join("");
const LM = {
  gate: [400, 430, () => { const a = "#c79468", b = "#a87246", d = "#6d4527"; return R(30, 410, 340, 20, b) + R(50, 110, 300, 302, a) + A(140, 170, 120, 242, d) + R(158, 210, 84, 202, "#f3c98a") + A(158, 184, 84, 230, "#f3c98a") + R(36, 92, 328, 24, b) + R(60, 54, 280, 40, a) + R(50, 44, 300, 12, b) + R(110, 18, 180, 28, a) + R(150, 4, 100, 14, b) + R(74, 180, 40, 120, b) + R(286, 180, 40, 120, b) + R(50, 330, 90, 10, b) + R(260, 330, 90, 10, b); }],
  towers: [620, 560, () => { const t = (x, y, w, c, g) => R(x, y, w, 560 - y, c) + range(Math.floor((560 - y) / 26)).map(r => range(Math.floor(w / 22)).map(k => R(x + 8 + k * 22, y + 12 + r * 26, 12, 14, (r * 7 + k * 5) % 9 ? g : "#ffe08a")).join("")).join(""); return t(0, 200, 110, "#5b8796", "#9cc6d1") + t(125, 60, 100, "#3f6b7c", "#86b6c5") + t(240, 260, 130, "#6d97a4", "#b1d4dc") + t(385, 20, 90, "#4a7888", "#93c1ce") + t(490, 160, 120, "#5b8796", "#a4ccd6") + R(425, 0, 6, 22, "#4a7888"); }],
  neemrana: [820, 520, () => { const s = "#d9b27a", d = "#b98b52", k = "#6b4a28"; const row = (x, y, w, h, n) => R(x, y, w, h, s) + R(x, y, w, 8, d) + cren(x, y, w, s) + range(n).map(i => A(x + 16 + i * (w - 20) / n, y + 26, 24, h - 40, k)).join(""); return `<path d="M-60 520Q120 330 300 250Q520 170 660 330Q760 430 900 520Z" fill="#8c7a4c"/>` + row(330, 120, 240, 84, 6) + row(270, 196, 360, 84, 9) + row(200, 274, 480, 88, 12) + row(130, 356, 580, 92, 14) + row(70, 440, 680, 82, 15) + chhatri(345, 72, 54, s, d) + chhatri(500, 72, 54, s, d) + chhatri(140, 312, 46, s, d) + chhatri(660, 312, 46, s, d); }],
  dhaba: [760, 260, () => { const wh = x => `<circle cx="${x}" cy="236" r="24" fill="#1b1f21"/><circle cx="${x}" cy="236" r="10" fill="#c9d0d2"/>`; return R(20, 90, 300, 170, "#e9d9b4") + R(50, 140, 90, 120, "#5a3d26") + R(170, 140, 120, 60, "#5a3d26") + range(9).map(i => `<path d="M${10 + i * 36} 90h36v34q-18 18-36 0z" fill="${i % 2 ? "#fff" : "#d3382c"}"/>`).join("") + R(60, 30, 220, 48, "#ffc629", 6) + `<text x="170" y="66" text-anchor="middle" font-size="36" font-weight="800" fill="#14231c" font-family="Anek Latin">DHABA</text>` + R(410, 84, 230, 134, "#e2762b", 4) + R(410, 84, 230, 16, "#00734c") + R(410, 198, 230, 20, "#2368a2") + range(5).map(i => `<path d="M${434 + i * 44} 148l16-26 16 26-16 26z" fill="${i % 2 ? "#ffc629" : "#fff"}"/>`).join("") + `<path d="M646 218V110h54q30 6 36 56v52z" fill="#ffc629"/><path d="M664 126h34q18 6 22 38h-56z" fill="#26343a"/>` + R(646, 196, 90, 22, "#d3382c") + wh(456) + wh(510) + wh(690); }],
  haveli: [520, 300, () => { const s = "#ecd3b4", d = "#c98f62", k = "#6d3d2a"; return R(40, 90, 440, 210, s) + R(30, 80, 460, 14, d) + cren(40, 80, 440, s) + range(9).map(i => A(62 + i * 46, 112, 28, 56, k)).join("") + R(40, 184, 440, 10, d) + A(216, 200, 88, 100, k) + [70, 130, 340, 400].map(x => A(x, 210, 40, 64, d)).join("") + chhatri(50, 34, 52, s, d) + chhatri(418, 34, 52, s, d) + chhatri(230, 22, 64, s, d); }],
  amer: [1100, 560, () => { const s = "#eeb888", d = "#cf8a5b", k = "#7c4529"; return `<path d="M-120 560Q40 360 240 330Q520 250 820 320Q1000 350 1220 560Z" fill="#8f6a55"/><path d="M-120 560Q200 430 520 470Q860 420 1220 560Z" fill="#a67a5c"/>` + R(120, 250, 860, 130, s) + R(120, 250, 860, 10, d) + cren(120, 250, 860, s) + range(20).map(i => A(140 + i * 42, 284, 20, 46, k)).join("") + R(330, 170, 440, 84, s) + R(330, 170, 440, 8, d) + cren(330, 170, 440, s) + range(10).map(i => A(348 + i * 42, 194, 26, 50, k)).join("") + A(500, 262, 90, 118, k) + [[120, 190, 72], [900, 190, 72], [330, 118, 60], [710, 118, 60], [505, 98, 80]].map(([x, y, w]) => chhatri(x, y, w, s, d)).join("") + range(9).map(i => R(60 + i * 26, 384 + i * 9, 24, 40, d)).join(""); }],
  hawa: [900, 640, () => { const s = "#dd7466", d = "#b9503f", k = "#5f221b", w = "#ffe9df"; let o = R(0, 420, 900, 220, "#c95f51") + R(0, 412, 900, 10, w) + cren(0, 412, 900, "#c95f51");
    [[13, 520], [13, 420], [11, 320], [7, 226], [3, 138]].forEach(([n, y]) => { const bw = 58, x0 = 450 - n * bw / 2; o += R(x0, y, n * bw, 104, s) + R(x0, y + 96, n * bw, 5, w); range(n).forEach(i => { const x = x0 + i * bw; o += dome(x + 8, y + 16, 42, d) + R(x + 6, y + 14, 46, 4, w) + R(x + 9, y + 18, 40, 76, d) + A(x + 16, y + 28, 26, 44, k) + R(x + 14, y + 76, 30, 4, w); }); });
    return o + A(405, 536, 90, 104, k) + dome(424, 140, 52, d) + dome(366, 142, 44, d) + dome(490, 142, 44, d); }]
};
// Static drawings become images: one element each instead of hundreds. PAD keeps parts drawn outside the box.
const PAD = 130;
const picture = (w, h, px, pad, body) => {
  const k = px / h, src = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad}">${body}</svg>`;
  return `<img alt="" draggable="false" src="data:image/svg+xml,${encodeURIComponent(src)}" style="max-width:none;width:${(w + pad * 2) * k}px;height:${(h + pad) * k}px;margin-left:${-pad * k}px">`;
};
const landmark = (key, px) => {
  const [w, h, art] = LM[key];
  if (key === "dhaba") return `<svg viewBox="0 0 ${w} ${h}" style="height:${px}px;width:${px * w / h}px">${art()}</svg>`; // its sign needs the page font
  return picture(w, h, px, PAD, art());
};
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tree = (px, leaf) => picture(120, 150, px, 0, `<path d="M56 150L58 80L40 58M60 92L82 62" stroke="#5b4330" stroke-width="7" fill="none"/><g fill="${leaf}"><ellipse cx="60" cy="42" rx="46" ry="26"/><ellipse cx="32" cy="58" rx="28" ry="17"/><ellipse cx="90" cy="58" rx="27" ry="17"/></g>`);
const stone = (km, px) => `<svg viewBox="0 0 80 110" style="height:${px}px;width:${px * 80 / 110}px"><path d="M6 110V40a34 34 0 0 1 68 0v70z" fill="#fff"/><path d="M6 46V40a34 34 0 0 1 68 0v6z" fill="#ffc629"/><text x="40" y="66" text-anchor="middle" font-size="16" font-weight="700" font-family="Anek Latin" fill="#14231c">Jaipur</text><text x="40" y="96" text-anchor="middle" font-size="31" font-weight="800" font-family="Anek Latin" fill="#14231c">${km}</text></svg>`;
const hills = (n, w, h, c) => { let d = "M0 100"; for (let i = 0; i < n; i++) { const x = i * 100 / n * 10, s = 1000 / n; d += `Q${x + s * .5} ${100 - 60 - rnd() * 90} ${x + s} ${100 - rnd() * 22}`; } return `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" style="width:${w}px;height:${h}px"><path d="${d}V100H0Z" fill="${c}"/></svg>`; };

/* ---------- layout cache ----------
   Everything the scroll loop needs is measured here, only when layout changes, so a frame never forces layout. */
const J = $(".journey"), AR = $(".arch"), pin = $(".arch-pin");
const bar = $(".top"), heroImg = $(".hero-photo img"), dock = $(".dock"), end = $(".end");
const box = el => ({ el, top: 0, h: 0 });
const drivers = $$(".hero-road .car").map(el => ({ ...box(el.parentElement), car: el, w: 0, first: !!el.closest(".hero") }));
const par = $$("[data-par]").map(box), quiet = [J, AR, $(".phone")].filter(Boolean).map(box);
const jb = J && box(J), ab = AR && box(AR), eb = end && box(end);
let W = innerWidth, stale = true;
const measure = () => {
  stale = false; W = innerWidth;
  [...drivers, ...par, ...quiet, jb, ab, eb].forEach(b => {
    if (!b) return;
    let y = 0; for (let e = b.el; e; e = e.offsetParent) y += e.offsetTop; // unlike getBoundingClientRect, ignores transforms
    b.top = y; b.h = b.el.offsetHeight;
  });
  drivers.forEach(d => d.w = d.car.clientWidth);
};

/* ---------- journey ---------- */
const journey = J && (() => {
  const stops = $$(".stops li", J), signs = $(".stops", J), stage = $(".stage", J), cab = $(".stage .car", J), wheels = $$(".w", cab);
  const far = $(".far", J), mid = $(".mid", J), main = $(".main", J), ground = $(".ground", J), road = $(".road", J), sun = $(".sun", J), odo = $(".odo b", J), head = $(".journey-head", J);
  const kms = stops.map(s => +s.dataset.km), n = kms.length - 1, total = kms[n];
  const kmAt = p => { const i = Math.min(n - 1, Math.floor(p * n)), t = p * n - i; return kms[i] + (kms[i + 1] - kms[i]) * t; };
  const rgb = list => list.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const mix = (list, p) => { const q = clamp(p) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(q)); return `rgb(${list[i].map((v, k) => Math.round(v + (list[i + 1][k] - v) * (q - i)))})`; };
  const sky1 = rgb(["#9cc3cf", "#6db4d6", "#5fb0da", "#8d93c4"]), sky2 = rgb(["#ffe3b3", "#e6f3ee", "#fff0cf", "#ffb09c"]), sunny = rgb(["#fff1c4", "#fffbe6", "#fff0b0", "#ffd9a0"]);
  const hill1 = rgb(["#b9cfc6", "#a5cbb9", "#c0bf94", "#c48f95"]), hill2 = rgb(["#93b39f", "#80ae8b", "#a9a26c", "#a5626a"]), soil = rgb(["#6f9468", "#83a05c", "#c2a565", "#c17c62"]), leaf = rgb(["#3f7a4d", "#4a8048", "#7d8a3c", "#7d6a3a"]);
  let H = 0, bw = 0, span = 0, cabW = 1, p = -1, cur = -1, tint = -1, on = -2, km = -1, seen = 0;

  const build = () => {
    H = stage.clientHeight; bw = W; span = Math.max(H * 9, W * 4.5); seed = 7;
    const cabX = W * (W < 760 ? .1 : .2), vh = H / 100;
    J.style.setProperty("--cab", cabX + "px"); cabW = cab.clientWidth;
    far.innerHTML = hills(9, W + span * .12 + 40, 34 * vh, "currentColor"); mid.innerHTML = hills(16, W + span * .32 + 40, 19 * vh, "currentColor");
    const put = (x, html) => `<div style="left:${x}px">${html}</div>`;
    let o = "";
    // Trees run to the far edge of the last screen, each in the season of the stretch it stands on.
    const gap = span / 44;
    for (let x = cabX + W * .1; x < span + W; x += gap) { const q = clamp((x - cabX) / span); o += put(x + rnd() * 120, tree((9 + rnd() * 11 * (1.15 - q * .7)) * vh, mix(leaf, q))); }
    stops.forEach((s, i) => {
      const [k, h] = s.dataset.lm.split(":"), wide = LM[k][0] / LM[k][1] * h * vh;
      o += put(cabX + i / n * span + (i === n ? (W - cabX - wide) / (W < 760 ? 2 : 1.25) : W * (W < 760 ? .12 : .34)), landmark(k, h * vh));
    });
    range(n * 2).forEach(i => { const q = (i + .5) / (n * 2); o += put(cabX + q * span + cabW * 1.15, stone(Math.round(total - kmAt(q)), 11.5 * vh)); });
    main.innerHTML = o; cur = tint = -1;
  };
  const draw = () => {
    if (Math.abs(p - cur) < .00004) return;
    cur = p; const dist = p * span;
    far.style.transform = `translate3d(${-dist * .12}px,0,0)`; mid.style.transform = `translate3d(${-dist * .32}px,0,0)`; main.style.transform = `translate3d(${-dist}px,0,0)`;
    road.style.setProperty("--dash", -dist % 120 + "px");
    const spin = `rotate(${dist / (cabW * .067) * 57.3 % 360}deg)`; wheels.forEach(w => w.style.transform = spin);
    sun.style.transform = `translate3d(${W * (.12 + p * .7)}px,${H * (.42 - Math.sin(p * Math.PI) * .3 + p * .06)}px,0)`;
    head.style.opacity = clamp(1 - p * 22);
    const step = Math.round(p * 150); // repainting the sky is the dear part, and finer steps are invisible
    if (step !== tint) {
      tint = step; const q = step / 150;
      stage.style.background = `linear-gradient(${mix(sky1, q)},${mix(sky2, q)} 78%)`;
      far.style.color = mix(hill1, q); mid.style.color = mix(hill2, q); ground.style.background = mix(soil, q); sun.style.setProperty("--sun", mix(sunny, q));
    }
    const left = Math.round(total - kmAt(p)); if (left !== km) odo.textContent = km = left;
    const i = p < .035 ? -1 : Math.round(p * n); if (i !== on) { on = i; stops.forEach((s, k) => s.classList.toggle("on", k === i)); }
  };
  return {
    t: 0,
    start() { J.classList.add("live"); J.style.background = "#24292c"; sun.style.willChange = "transform"; p = -1; H = 0; }, // road colour shows below the stage while a phone's address bar slides away
    stop() { J.classList.remove("live"); J.style.background = ""; head.style.opacity = signs.style.transform = ""; stops.forEach(s => s.classList.remove("on")); on = -2; },
    resized() { return bw !== W || H !== stage.clientHeight; },
    build,
    frame(y, vh, now) {
      const top = jb.top - y, bottom = top + jb.h, near = top < vh * 2 && bottom > -vh;
      if (!H) { if (near) build(); else return false; }
      const t = this.t = clamp(-top / (jb.h - H));
      signs.style.transform = `translateY(${Math.min(0, bottom - H)}px)`;
      const dt = Math.min(50, now - seen); seen = now;
      // Ease towards the scroll position, at the same speed on 60 and 120 Hz. Jump when nobody can see it, or on first paint.
      if (p < 0 || top > vh || bottom < 0) p = t; else p += (t - p) * (1 - Math.exp(-dt / 110));
      if (Math.abs(t - p) < .0002) p = t;
      draw(); return p !== t;
    }
  };
})();

/* ---------- Mughal arch that opens onto Jaipur ---------- */
const cusped = (cx, base, w, h) => { const rx = w / 2, ry = Math.min(h * .55, rx * 1.15), sy = base - h + ry, N = 5; let d = `M${cx - rx} ${base}V${sy}`; const pt = a => [cx - rx * Math.cos(a), sy - ry * Math.sin(a) * (a === Math.PI / 2 ? 1.1 : 1)];
  range(N * 2).forEach(i => { const a = pt(Math.PI * i / (N * 2)), b = pt(Math.PI * (i + 1) / (N * 2)), r = Math.hypot(b[0] - a[0], b[1] - a[1]) * .56; d += `A${r} ${r} 0 0 1 ${b[0]} ${b[1]}`; }); return d + `V${base}Z`; };
const arch = AR && (() => {
  const photo = $(".arch-photo"), img = $("img", photo), lines = $$(".arch-lines path");
  let last = "", H = 0;
  return {
    t: 0,
    start() { root.classList.add("motion"); last = ""; },
    stop() { root.classList.remove("motion"); photo.style.clipPath = img.style.transform = ""; pin.style.removeProperty("--o"); pin.style.removeProperty("--st"); lines.forEach(l => l.removeAttribute("d")); },
    measure() { H = pin.clientHeight; },
    frame(y, vh) {
      const top = ab.top - y; if (top > vh || top + ab.h < 0) return;
      const t = this.t = clamp(-top / (ab.h - H)), key = `${t.toFixed(4)} ${W} ${H}`; if (key === last) return; last = key;
      const e = clamp(t / .72), g = e * e * (3 - 2 * e), w0 = Math.min(W * .62, H * .5), h0 = H * .6, w = w0 + (W * 2.5 - w0) * g, h = h0 + (H * 2.7 - h0) * g, base = H + 4 + H * .3 * g;
      photo.style.clipPath = g > .995 ? "none" : `path("${cusped(W / 2, base, w, h)}")`;
      img.style.transform = `scale(${1.28 - .28 * g})`;
      lines.forEach((l, i) => { const m = (i + 1) * 20 * (1 + g * 2); if (g < 1) l.setAttribute("d", cusped(W / 2, base, w + m * 2, h + m)); l.style.opacity = 1 - g; });
      pin.style.setProperty("--o", clamp((t - .5) / .25).toFixed(3));
      pin.style.setProperty("--st", Math.round(75 + 50 * clamp((t - .5) / .45)) + "%"); // whole steps: each one re-lays the big word
    }
  };
})();

/* ---------- one scroll loop ---------- */
let busy = false;
const frame = now => {
  if (stale) { measure(); if (arch) arch.measure(); }
  const y = scrollY, vh = innerHeight; let more = false;
  bar.classList.toggle("solid", y > 60);
  if (dock) dock.classList.toggle("show", y > vh * 1.1 && (!eb || eb.top - y > vh * .7) && !quiet.some(q => q.top - y < vh * .6 && q.top + q.h - y > vh * .6));
  if (!calm.matches) {
    if (heroImg && y < vh * 1.3) heroImg.style.transform = `translate3d(0,${Math.max(0, y) * .22}px,0)`;
    drivers.forEach(d => {
      const top = d.top - y; if (top > vh || top + d.h < 0) return;
      const x = d.first ? W * .06 + clamp(y / (vh * .9)) * W * 1.05 : -d.w + clamp((vh - top) / (vh * .75)) * (W * .62 + d.w);
      d.car.style.transform = `translate3d(${x}px,0,0)`;
    });
    par.forEach(b => { const top = b.top - y; if (top + b.h > -80 && top < vh + 80) b.el.style.setProperty("--py", clamp((vh - top) / (vh + b.h)).toFixed(3)); });
    if (journey && journey.frame(y, vh, now)) more = true;
    if (arch) arch.frame(y, vh);
  }
  if (more) requestAnimationFrame(frame); else busy = false;
};
const kick = () => { if (!busy) { busy = true; requestAnimationFrame(frame); } };

/* Pinned sections get taller or shorter when the screen turns. Stay at the same point of the story. */
const pinned = () => { for (const [s, b] of [[journey, jb], [arch, ab]]) if (s && scrollY > b.top && scrollY < b.top + b.h) return [s, b, clamp(s.t)]; };
let settle;
addEventListener("resize", () => {
  stale = true;
  if (!calm.matches && innerWidth !== W) {
    const at = pinned();
    if (at) { measure(); scrollTo({ top: at[1].top + at[2] * (at[1].h - (at[0] === journey ? $(".stage", J) : pin).clientHeight), behavior: "instant" }); }
  }
  kick(); clearTimeout(settle);
  settle = setTimeout(() => { if (journey && !calm.matches && journey.resized()) { journey.build(); kick(); } }, 100);
});
addEventListener("scroll", kick, { passive: true });
addEventListener("pageshow", () => { stale = true; kick(); });
if (window.ResizeObserver) new ResizeObserver(() => { stale = true; kick(); }).observe(document.body); // opened questions, late fonts

/* ---------- endless animations run only while on screen ---------- */
const loops = (el, run) => el.getAnimations && el.getAnimations({ subtree: true }).forEach(a => { if (a.effect.getTiming().iterations === Infinity) run ? a.play() : a.pause(); });
const shows = new Map();
const watch = new IntersectionObserver(es => es.forEach(e => { shows.set(e.target, e.isIntersecting); loops(e.target, e.isIntersecting); }), { rootMargin: "80px" });
$$(".hero,.lane,.stage,.end").forEach(e => watch.observe(e));

/* ---------- motion on or off, also when the setting changes mid-visit ---------- */
const setMotion = first => {
  const y = scrollY, here = first ? null : $$("main > section").find(s => s.offsetTop + s.offsetHeight > y), gap = here && here.offsetTop - y;
  [journey, arch].forEach(s => { if (s) calm.matches ? s.stop() : s.start(); });
  if (calm.matches) [heroImg, ...drivers.map(d => d.car)].forEach(e => { if (e) e.style.transform = ""; });
  if (here) scrollTo({ top: here.offsetTop - Math.max(gap, -here.offsetHeight + 80), behavior: "instant" });
  stale = true; kick(); requestAnimationFrame(() => shows.forEach((on, e) => loops(e, on)));
};
setMotion(true);
if (calm.addEventListener) calm.addEventListener("change", () => setMotion(false));
// Draw the road trip in a quiet moment after load, so it is ready before anyone scrolls to it.
addEventListener("load", () => (window.requestIdleCallback || setTimeout)(() => { if (journey && !calm.matches && journey.resized()) { if (stale) { measure(); if (arch) arch.measure(); } journey.build(); kick(); } }));
$$(".yr").forEach(e => e.textContent = new Date().getFullYear());

/* footer: copy the phone number */
$$("[data-copy]").forEach(b => { const t = b.querySelector("span"), was = t.textContent; let k;
  b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); t.textContent = "Number copied"; } catch { t.textContent = "Copy did not work"; }
    clearTimeout(k); k = setTimeout(() => { t.textContent = was; }, 2500);
  });
});
})();

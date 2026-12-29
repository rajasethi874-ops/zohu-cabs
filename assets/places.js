/* Pickup suggestions: a built-in list of common areas (instant), plus free
   OpenStreetMap search via photon.komoot.io (no key). If that service is down
   or slow, the built-in list and normal typing keep working. */
(() => {
const input = document.getElementById("pickup"); if (!input) return;
const from = document.getElementById("from"), calm = s => s.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, " ").trim();
const AREA = {
  Delhi: { bbox: "76.8,28.2,77.7,28.95", states: /delhi|haryana|uttar pradesh/i, list: `IGI Airport Terminal 1, Delhi|IGI Airport Terminal 2, Delhi|IGI Airport Terminal 3, Delhi|New Delhi Railway Station, Delhi|Old Delhi Railway Station, Delhi|Hazrat Nizamuddin Railway Station, Delhi|Anand Vihar Terminal, Delhi|Kashmere Gate ISBT, Delhi|Connaught Place, Delhi|Karol Bagh, Delhi|Paharganj, Delhi|Aerocity, Delhi|Mahipalpur, Delhi|Vasant Kunj, Delhi|Vasant Vihar, Delhi|Dwarka, Delhi|Janakpuri, Delhi|Rajouri Garden, Delhi|Punjabi Bagh, Delhi|Pitampura, Delhi|Rohini, Delhi|Model Town, Delhi|Saket, Delhi|Hauz Khas, Delhi|Malviya Nagar, Delhi|Greater Kailash, Delhi|Lajpat Nagar, Delhi|South Extension, Delhi|Nehru Place, Delhi|Laxmi Nagar, Delhi|Mayur Vihar, Delhi|Cyber City, Gurugram|MG Road, Gurugram|Golf Course Road, Gurugram|Sohna Road, Gurugram|IFFCO Chowk, Gurugram|Manesar, Gurugram|Sector 18, Noida|Sector 62, Noida|Greater Noida|Indirapuram, Ghaziabad|Vaishali, Ghaziabad|Faridabad`.split("|") },
  Jaipur: { bbox: "75.55,26.7,76.05,27.1", states: /rajasthan/i, list: `Jaipur International Airport, Sanganer|Jaipur Junction Railway Station|Gandhinagar Railway Station, Jaipur|Sindhi Camp Bus Stand, Jaipur|MI Road, Jaipur|C-Scheme, Jaipur|Bani Park, Jaipur|Malviya Nagar, Jaipur|Vaishali Nagar, Jaipur|Mansarovar, Jaipur|Raja Park, Jaipur|Tonk Road, Jaipur|Jagatpura, Jaipur|Pratap Nagar, Jaipur|Sitapura, Jaipur|Jhotwara, Jaipur|Vidhyadhar Nagar, Jaipur|Sodala, Jaipur|Civil Lines, Jaipur|Hawa Mahal, Jaipur|Johari Bazar, Jaipur|Amer, Jaipur|Kukas, Jaipur|Ajmer Road, Jaipur`.split("|") }
};
const ALIAS = [[/\b(t ?([123]))\b/g, "terminal $2"], [/\bcp\b/g, "connaught place"], [/\bgk\b/g, "greater kailash"], [/\bgurgaon\b/g, "gurugram"], [/\bndls\b/g, "new delhi railway station"], [/\bstn\b/g, "station"]];
const NOISE = /^(elevator|subway_entrance|stop|bus_stop|platform|tower|industrial|power|parking|toilets|tertiary|secondary|service|yes)$/;

const css = document.createElement("style");
css.textContent = `.pl{position:absolute;z-index:60;background:#fff;color:var(--ink);border-radius:10px;box-shadow:0 0 0 1px var(--line),0 24px 50px -18px #000a;overflow:hidden;display:flex;flex-direction:column}.pl[hidden]{display:none}.pl ul{overflow-y:auto;overscroll-behavior:contain;margin:0;padding:6px}.pl li{min-height:48px;padding:7px 12px;border-radius:7px;cursor:pointer;display:flex;flex-direction:column;justify-content:center;line-height:1.3}.pl li b{font-weight:600}.pl li small{color:var(--soft);font-size:.9rem}.pl li[aria-selected=true]{background:var(--sign);color:#fff}.pl li[aria-selected=true] small{color:#e2f1ea}.pl p{font-size:.82rem;color:var(--soft);padding:7px 18px;border-top:1px solid var(--line)}@media(hover:hover){.pl li:hover:not([aria-selected=true]){background:var(--paper)}}`;
document.head.append(css);
const panel = document.createElement("div"); panel.className = "pl"; panel.hidden = true;
panel.innerHTML = `<ul role="listbox" id="pickup-list" aria-label="Pickup suggestions"></ul><p>Search by Photon, data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" tabindex="-1">OpenStreetMap</a></p>`;
document.body.append(panel);
const list = panel.firstChild, live = document.createElement("span"); live.className = "sr"; live.setAttribute("role", "status"); input.after(live);
for (const [k, v] of Object.entries({ role: "combobox", autocomplete: "off", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": "pickup-list", enterkeyhint: "done", spellcheck: "false" })) input.setAttribute(k, v);

let items = [], at = -1, timer, ctl, chosen = "", cache = new Map();
const city = () => AREA[from.textContent.trim()] || AREA.Delhi;
// Keeps a leading house or flat number ("B-42, lajpat na" or "B-42 lajpat na") and searches the rest
const HOUSE = /^(?!t-?\d\b|gk-?\d)[a-z]{0,2}[-\/]?\d+[a-z]?([-\/]\w+)*$/i, UNIT = /^(flat|house|h\.? ?no|plot|shop|floor|tower|block)\b/i;
const split = () => {
  const parts = input.value.split(",").map(x => x.trim()), pre = [];
  while (parts.length > 1 && (HOUSE.test(parts[0]) || UNIT.test(parts[0]))) pre.push(parts.shift());
  const w = parts[0].split(/\s+/); if (!pre.length && w.length > 1 && HOUSE.test(w[0])) { pre.push(w.shift()); parts[0] = w.join(" "); }
  return [pre.join(", "), parts.filter(Boolean).join(" ")];
};
const cancel = () => { clearTimeout(timer); ctl?.abort(); };
const close = () => { panel.hidden = true; at = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
const place = () => {
  if (panel.hidden) return;
  const r = input.getBoundingClientRect(), v = window.visualViewport, vt = v ? v.offsetTop : 0, vh = v ? v.height : innerHeight;
  const below = vt + vh - r.bottom - 12, above = r.top - vt - 74, up = below < 230 && above > below;
  const width = Math.min(Math.max(r.width, innerWidth < 760 ? 0 : 340), document.documentElement.clientWidth - r.left - 12);
  panel.style.cssText = `left:${r.left + scrollX}px;width:${width}px;max-height:${Math.max(120, Math.min(340, up ? above : below))}px`;
  panel.style.top = (up ? r.top - panel.offsetHeight - 6 : r.bottom + 6) + scrollY + "px";
};
const mark = i => { at = i; [...list.children].forEach((li, k) => li.setAttribute("aria-selected", k === i)); if (i < 0) return input.removeAttribute("aria-activedescendant"); input.setAttribute("aria-activedescendant", "pl-" + i); list.children[i].scrollIntoView({ block: "nearest" }); };
const show = next => {
  if (document.activeElement !== input || !next.length) { items = next; return close(); }
  items = next; list.replaceChildren(...items.map((t, i) => { const li = document.createElement("li"), b = document.createElement("b"), c = t.indexOf(", "); li.id = "pl-" + i; li.setAttribute("role", "option"); b.textContent = c < 0 ? t : t.slice(0, c); li.append(b); if (c > 0) { const s = document.createElement("small"); s.textContent = t.slice(c + 2); li.append(s); } return li; }));
  panel.hidden = false; input.setAttribute("aria-expanded", "true"); mark(-1); place(); live.textContent = `${items.length} suggestions`;
};
const pick = i => { const pre = split()[0]; chosen = (pre ? pre + ", " : "") + items[i]; input.value = chosen; clearTimeout(timer); ctl?.abort(); close(); live.textContent = "Selected " + items[i]; input.dispatchEvent(new Event("input", { bubbles: true })); };
const local = q => { let k = calm(q); ALIAS.forEach(([a, b]) => k = k.replace(a, b)); const w = k.split(" "); return k ? city().list.filter(t => { const h = calm(t).split(" "); return w.every(x => h.some(y => y.startsWith(x))); }).slice(0, 5) : []; };
const label = p => { const seen = new Set(), out = []; [p.name, p.street, p.locality, p.district, (p.city || p.county || "").replace(/ Municipal Corporation/i, ""), p.postcode].forEach(x => { if (!x) return; x = String(x).trim(); const k = calm(x); if (!k || [...seen].some(s => s.includes(k))) return; seen.add(k); out.push(x); }); return (out.length > 4 ? [...out.slice(0, 3), out[out.length - 1]] : out).join(", "); };
const remote = async q => {
  const a = city(), key = a.bbox + calm(q); if (cache.has(key)) return cache.get(key);
  ctl = new AbortController(); const mine = ctl, t = setTimeout(() => mine.abort(), 5000);
  try {
    const r = await fetch(`https://photon.komoot.io/api/?${new URLSearchParams({ q, limit: 12, lang: "en", bbox: a.bbox })}`, { signal: mine.signal, referrerPolicy: "no-referrer" });
    if (!r.ok) return []; const got = (await r.json()).features.map(f => f.properties).filter(p => p.name && a.states.test(p.state || "") && !NOISE.test(p.osm_value)).map(label);
    cache.set(key, got); return got;
  } catch { return []; } finally { clearTimeout(t); }
};
const merge = (a, b) => {
  const key = t => calm(t.replace(/, \d{6}$/, "")), name = t => calm(t.split(",")[0]), seen = new Set(a.map(key));
  const known = t => a.some(o => name(o) === name(t) && calm(t).includes(calm(o.split(",").pop())));
  return [...a, ...b.filter(t => { const k = key(t); return seen.has(k) || known(t) ? false : seen.add(k); })].slice(0, 7);
};
input.addEventListener("input", e => {
  cancel();
  if (chosen && input.value.startsWith(chosen)) return close(); chosen = "";
  const q = split()[1], own = local(q); if (q.length < 2) return close();
  show(own);
  if (q.length >= 3) timer = setTimeout(async () => { const was = input.value, got = await remote(q); if (input.value === was && !chosen) { const keep = at; show(merge(own, got)); if (keep >= 0 && keep < items.length) mark(keep); } }, 350);
});
input.addEventListener("keydown", e => {
  if (e.isComposing) return;
  if (e.key === "Escape") { cancel(); if (!panel.hidden) e.preventDefault(); return close(); }
  if (e.key === "Enter" && at < 0) { e.preventDefault(); cancel(); close(); if (matchMedia("(pointer:coarse)").matches) input.blur(); return; }
  if (panel.hidden) return; const n = items.length;
  if (e.key === "ArrowDown") { e.preventDefault(); mark((at + 1) % n); }
  else if (e.key === "ArrowUp") { e.preventDefault(); mark(at <= 0 ? n - 1 : at - 1); }
  else if (e.key === "Enter" && at >= 0) { e.preventDefault(); pick(at); }
});
panel.addEventListener("mousedown", e => e.preventDefault());
list.addEventListener("click", e => { const li = e.target.closest("li"); if (li) pick([...list.children].indexOf(li)); });
input.addEventListener("blur", close);
// short screens (phone on its side): bring the field up so the list has room
input.addEventListener("focus", () => { if (innerHeight < 500) scrollTo({ top: input.getBoundingClientRect().top + scrollY - 92, behavior: "instant" }); });
new MutationObserver(() => { chosen = ""; close(); }).observe(from, { childList: true, characterData: true, subtree: true });
addEventListener("resize", place); window.visualViewport?.addEventListener("resize", place);
})();

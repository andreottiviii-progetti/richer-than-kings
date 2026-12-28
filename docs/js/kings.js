/* TRIAL, "You and the king": the king one chooses. The page is complete without this file, with Louis XIV. */
(() => {
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const data = JSON.parse($("#kt-data").textContent), cards = $$(".kt"), strip = $(".kt-strip"), tiles = $$("li", strip), groups = $$(".kt-group");
const order = cards.map(c => c.dataset.id).sort((a, b) => tiles.findIndex(t => t.dataset.id === a) - tiles.findIndex(t => t.dataset.id === b));
let now = $(".kt-pick a[aria-current]").dataset.k;
function show(k) {
  const d = data[k];
  now = k;
  $$(".kt-pick a").forEach(a => { if (a.dataset.k === k) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  const him = $(".kt-him img"), face = $(`.kt-pick a[data-k="${k}"] img`);
  him.src = face.getAttribute("src"); him.alt = d.name; him.style.objectPosition = d.pos;
  ["width", "height"].forEach(a => { him.setAttribute(a, face.getAttribute(a)); him.style.setProperty(a === "width" ? "--w" : "--h", face.getAttribute(a) + "px"); });      // never larger than its own file
  $(".kt-him figcaption").textContent = d.cap;
  ["a", "b", "c"].forEach((s, i) => { $(".kt-say ." + s).textContent = d.say[i]; });
  $(".kt-both").textContent = d.both;
  $(".kt-share .done").textContent = "";
  cards.forEach(c => {
    const l = d.lines[c.dataset.id];
    c.hidden = !l; c.dataset.win = l ? l[0] : "";
    $(".king .lab", c).textContent = d.name;
    $(".king .says", c).innerHTML = l ? l[1] : "";
  });
  groups.forEach(g => {
    const w = g.dataset.g, box = $(".kt-cards", g), mine = order.filter(i => (d.lines[i] || [""])[0] === w);
    mine.forEach(i => box.append(document.getElementById("k-" + i)));
    g.hidden = !mine.length;
    $("h2 i", g).textContent = mine.length;
    if (w === "king") $("h2 span", g).textContent = d.win;
  });
  ["you", "both", "king", ""].forEach(w => order.forEach(i => {
    const l = d.lines[i], t = tiles.find(x => x.dataset.id === i);
    if ((l ? l[0] : "") === w) { t.hidden = !l; t.dataset.win = w; strip.append(t); }
  }));
}
const wanted = () => Object.keys(data).find(k => "#" + data[k].slug === location.hash);
const arrive = () => { const k = wanted(); if (k && k !== now) show(k); };
$$(".kt-pick a").forEach(a => a.addEventListener("click", e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  history.replaceState(null, "", a.getAttribute("href"));
  if (a.dataset.k !== now) show(a.dataset.k);
}));
const calm = matchMedia("(prefers-reduced-motion:reduce)");
$$("a", strip).forEach(a => a.addEventListener("click", e => {          // the address keeps the king, not the line
  e.preventDefault();
  const c = document.getElementById(a.hash.slice(1));
  c.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
  c.tabIndex = -1; c.focus({ preventScroll: true });
}));
$(".kt-share button").addEventListener("click", async () => {
  const d = data[now], url = location.href.split("#")[0] + "#" + d.slug, done = $(".kt-share .done");
  if (navigator.share && matchMedia("(pointer:coarse)").matches) {
    try { await navigator.share({ title: document.title, text: d.tell, url }); } catch (e) { /* closed without sending */ }
    return;
  }
  try { await navigator.clipboard.writeText(d.tell + " " + url); done.textContent = "Copied"; } catch (e) { done.textContent = url; }
});
addEventListener("hashchange", arrive);
arrive();
})();

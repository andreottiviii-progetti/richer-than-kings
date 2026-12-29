/* How rich are you? A wall of twelve portraits, all the same size, and a shelf of paintings to tick.
   Everything needed is already in the page: this file only counts, remembers the ticks, moves the shelf and opens the cards.
   Nothing here changes the height of anything: the count and the answer to a thing pointed at have a place of fixed height. */
(() => {
const form = document.querySelector(".hr .ticks");
if (!form) return;
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const hr = document.querySelector(".hr"), wall = document.querySelector(".hr .faces");
const boxes = $$("input[type=checkbox]", form), faces = $$(".face", wall), groups = $$("fieldset", form);
const count = document.querySelector(".hr-count .count"), band = document.querySelector(".hr-band"), prev = band.querySelector(".prev");
const nothing = count.textContent;
const crowned = faces.filter(f => f.dataset.ruler === "1");
const rows = $$(".things tbody tr"), sum = document.querySelector(".rnumbers .sum");
const card = document.querySelector(".hr .rcard"), body = card.querySelector(".rbody"), tabs = $$(".hr-groups a");
const narrow = matchMedia("(max-width:899px)");
const KEY = "rtk-ticks";
const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const say = n => NUM[n] || String(n);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const low = s => s.charAt(0).toLowerCase() + s.slice(1);
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join("; ") + " and " + a[a.length - 1];
const no = new Map(faces.map(f => [f, new Set(f.dataset.no.split(" "))]));

function save() { try { localStorage.setItem(KEY, boxes.filter(b => b.checked).map(b => b.value).join(" ")); } catch (e) { /* no memory: the game still works */ } }
function restore() {
  let s = null;
  try { s = localStorage.getItem(KEY); } catch (e) { /* as above */ }
  if (s === null) return;
  const ids = s.split(" ");
  boxes.forEach(b => { b.checked = ids.includes(b.value); });
}

function update() {
  const on = boxes.filter(b => b.checked), ids = on.map(b => b.value), n = ids.length;
  faces.forEach(f => {
    const k = ids.filter(i => no.get(f).has(i)).length;
    f.style.setProperty("--d", k ? (.46 + .36 * k / n).toFixed(3) : "0");       // one thing missing is already seen; all of them, darker
    f.classList.toggle("dark", k > 0);
    if (k) f.querySelector("i").textContent = n === 1 ? "went without it" : `went without ${k} of your ${n} things`;
    else f.querySelector("i").textContent = "";
    f.setAttribute("aria-label", f.querySelector(".full").textContent + (n ? `: never had ${k} of your ${n}` : ""));
  });
  const none = on.filter(b => crowned.every(f => no.get(f).has(b.value))).length;
  count.textContent = !n ? nothing
    : none === n ? (n === 1 ? "1 ticked. No ruler here had it." : `${n} ticked. No ruler here had any of them.`)
    : none ? `${n} ticked. ${none === 1 ? "One" : none} of them no ruler here ever had.`
    : `${n} ticked. At least one ruler could have had ${n === 1 ? "it" : "each of them"}.`;
  groups.forEach((fs, j) => {
    const inside = $$("input", fs), k = inside.filter(x => x.checked).length;
    tabs[j].querySelector("i").textContent = k || "";
    fs.querySelector(".n").textContent = `${k} of ${inside.length}`;
    fs.querySelector(".g-all").textContent = k === inside.length ? "Untick all" : "Tick all";
  });
  rows.forEach(r => { r.hidden = n > 0 && !ids.includes(r.dataset.t); });
  if (sum) {
    if (!n) sum.textContent = "";
    else {
      const born = b => +b.dataset.year > 1805;                         // not yet in the world around 1800
      const priced = on.filter(b => b.dataset.h && !born(b)), instead = on.filter(b => b.dataset.h && born(b));
      const later = on.filter(b => !b.dataset.h && born(b) && !b.dataset.state), states = on.filter(b => b.dataset.state);
      const t = [];
      t.push(priced.length ? `${cap(say(priced.length))} of the ${say(n)} ${n === 1 ? "thing" : "things"} you ticked ${priced.length === 1 ? "has" : "have"} a price in hours of work around 1800.`
                           : `Nothing you ticked has a price in hours of work around 1800.`);
      if (instead.length) t.push(`${cap(say(instead.length))} did not exist yet: the price of 1800 is that of what people used instead (${list(instead.map(b => low(b.dataset.name)))}).`);
      if (later.length) t.push(`${cap(say(later.length))} did not exist and had no price.`);
      if (states.length) t.push(`${cap(say(states.length))} ${states.length === 1 ? "is not a thing with a price but a condition of life" : "are not things with a price but conditions of life"}.`);
      sum.textContent = t.join(" ");
    }
  }
  if (card.open) mark();
  save();
}

/* pointing at one thing: its answer in words, in place of the line under the title, and a black frame round whoever never had it */
function preview(box) {
  band.classList.toggle("telling", !!box); wall.classList.toggle("previewing", !!box);
  faces.forEach(f => f.classList.toggle("pv", !!box && no.get(f).has(box.value)));
  prev.textContent = box ? `${box.dataset.name}: ${box.closest(".pick").querySelector(".ans").textContent}` : "";
}
let wait = 0;
const soon = box => { clearTimeout(wait); wait = setTimeout(() => preview(box), 110); };
$$(".pick", form).forEach(l => {
  const box = l.querySelector("input");
  /* a mouse that only passes over the shelf does not make the wall flicker: the answer comes where it stops for a moment */
  l.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") soon(box); });
  l.addEventListener("pointerleave", () => soon(null));
  box.addEventListener("focus", () => { if (box.matches(":focus-visible")) preview(box); });
  box.addEventListener("blur", () => preview(null));
});

/* the shelf: on a wide screen it runs sideways, on a phone it shows one group at a time */
const back = document.querySelector(".arrows .back-a"), further = document.querySelector(".arrows .on-a");
const start = fs => fs.offsetLeft - groups[0].offsetLeft;
let now = 0;
const hallway = document.querySelector(".hr-wall");
function tell(j) {
  now = j;
  tabs.forEach((a, i) => { if (i === j) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  groups.forEach((g, i) => g.classList.toggle("now", i === j));
}
function where() {
  if (narrow.matches) return;
  const end = form.scrollLeft > form.scrollWidth - form.clientWidth - 4;
  back.disabled = form.scrollLeft < 4; further.disabled = end;
  tell(end && form.scrollLeft > 4 ? groups.length - 1 : groups.reduce((a, g, i) => start(g) <= form.scrollLeft + 300 ? i : a, 0));
}
tabs.forEach((a, j) => a.addEventListener("click", e => {
  e.preventDefault();
  if (!narrow.matches) { form.scrollTo({ left: start(groups[j]) }); return; }
  tell(j);
  const top = form.getBoundingClientRect().top + scrollY - (getComputedStyle(hallway).position === "sticky" ? hallway.offsetHeight : 0) - document.querySelector(".hr-tabs").offsetHeight;
  if (scrollY > top) scrollTo(0, top);
}));
back.onclick = () => form.scrollBy({ left: 200 - form.clientWidth });
further.onclick = () => form.scrollBy({ left: form.clientWidth - 200 });
form.addEventListener("scroll", where, { passive: true });
narrow.addEventListener("change", () => { tell(now); where(); });
addEventListener("resize", where);

/* a card: one of the twelve, over the page, with its own address so that Back closes it */
let away = 0;
function mark() {
  const ids = boxes.filter(b => b.checked).map(b => b.value);
  $$("li[data-t]", body).forEach(li => li.classList.toggle("tk", ids.includes(li.dataset.t)));
}
function sync() {
  const key = /^#r-/.test(location.hash) ? location.hash.slice(3) : "";
  const art = key && document.getElementById("r-" + key), face = faces.find(f => f.dataset.k === key);
  if (!art || !face) { if (card.open) { card.close(); scrollTo(0, away); } return; }
  body.innerHTML = art.innerHTML;
  $$("[id]", body).forEach(x => x.removeAttribute("id"));
  const pic = face.querySelector("img").cloneNode(); pic.removeAttribute("style");
  card.querySelector(".pic").replaceChildren(pic);
  card.setAttribute("aria-label", face.querySelector(".full").textContent);
  mark();
  if (!card.open) { away = scrollY; card.showModal(); }
  card.querySelector(".tx").scrollTop = 0;
}
faces.forEach(f => f.addEventListener("click", e => {
  e.preventDefault();
  history.pushState(null, "", "#r-" + f.dataset.k);
  sync();
}));
const shut = () => { if (/^#r-/.test(location.hash)) history.back(); };
card.querySelector(".back").onclick = shut;
card.addEventListener("keydown", e => { if (e.key === "Escape" && card.querySelector(".pop")) e.preventDefault(); });      // Esc closes a source first (site.js), then the card
card.addEventListener("cancel", e => { e.preventDefault(); shut(); });
card.addEventListener("click", e => { if (e.target === card) shut(); });
addEventListener("popstate", sync);

$$(".g-all", form).forEach(b => b.addEventListener("click", () => {
  const inside = $$("input[type=checkbox]", b.closest("fieldset")), all = inside.every(x => x.checked);
  inside.forEach(x => { x.checked = !all; });
  update();
}));
form.addEventListener("change", update);
document.querySelector(".hr-count .t-none").onclick = () => { boxes.forEach(b => { b.checked = false; }); update(); };
$$('a[href="#paintings"]').forEach(a => a.addEventListener("click", () => { document.getElementById("paintings").open = true; }));
addEventListener("pageshow", () => { restore(); update(); where(); if (/^#r-/.test(location.hash) && !card.open) history.replaceState(null, "", location.pathname + location.search); });
restore();
tell(0);
update();
where();
})();

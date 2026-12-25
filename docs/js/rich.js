/* How rich are you? A list of things to tick and a wall of twelve portraits that never moves.
   Everything needed is already in the page: this file only counts, remembers the ticks and opens the cards.
   Nothing here changes the height of anything: the count and the preview have a place of fixed height. */
(() => {
const form = document.querySelector(".hr .ticks");
if (!form) return;
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const hr = document.querySelector(".hr"), wall = document.querySelector(".hr .faces");
const boxes = $$("input[type=checkbox]", form), faces = $$(".face", wall);
const count = document.querySelector(".hr-count .count"), prev = document.querySelector(".hr-count .prev");
const nothing = count.textContent;
const crowned = faces.filter(f => f.dataset.ruler === "1");
const rows = $$(".things tbody tr"), sum = document.querySelector(".rnumbers .sum");
const card = document.querySelector(".hr .rcard"), body = card.querySelector(".rbody"), groupsNav = document.querySelector(".hr-groups");
const KEY = "rtk-ticks";
const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const say = n => NUM[n] || String(n);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const low = s => s.charAt(0).toLowerCase() + s.slice(1);
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join("; ") + " and " + a[a.length - 1];
const no = f => f.dataset.no.split(" ");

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
  boxes.forEach(b => b.closest(".pick").classList.toggle("on", b.checked));
  wall.classList.toggle("counting", n > 0);
  faces.forEach(f => {
    const k = ids.filter(i => no(f).includes(i)).length;
    f.style.setProperty("--d", k ? (.35 + .65 * k / n).toFixed(3) : "0");       // one thing missing is already seen; all of them, darker
    f.classList.toggle("dark", k > 0);
    f.querySelector("i").textContent = !k ? "" : n === 1 ? "went without it" : `went without ${k} of your ${n} things`;
    f.setAttribute("aria-label", f.querySelector(".full").textContent + (n ? `: never had ${k} of your ${n}` : ""));
  });
  const none = on.filter(b => crowned.every(f => no(f).includes(b.value))).length;
  count.textContent = !n ? nothing
    : none === n ? (n === 1 ? "1 ticked. No ruler here had it." : `${n} ticked. No ruler here had any of them.`)
    : none ? `${n} ticked. ${none === 1 ? "One" : none} of them no ruler here ever had.`
    : `${n} ticked. At least one ruler could have had ${n === 1 ? "it" : "each of them"}.`;
  $$("fieldset", form).forEach(fs => {
    const inside = $$("input", fs), k = inside.filter(x => x.checked).length;
    const a = groupsNav.querySelector(`a[href="#${fs.id}"] i`);
    if (a) a.textContent = k ? k : "";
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
  if (!card.hidden) mark();
  save();
}

/* pointing at one thing: the wall answers for that thing alone; the count stays where it is */
function preview(box) {
  if (!box) { wall.classList.remove("previewing"); faces.forEach(f => f.classList.remove("pv")); prev.textContent = ""; return; }
  wall.classList.add("previewing");
  faces.forEach(f => f.classList.toggle("pv", no(f).includes(box.value)));
  prev.textContent = `${box.dataset.name}: ${box.closest(".pick").querySelector(".ans").textContent}`;
}
let wait = 0;
const soon = box => { clearTimeout(wait); wait = setTimeout(() => preview(box), 110); };
$$(".pick", form).forEach(l => {
  const box = l.querySelector("input");
  /* a mouse that only passes over the list does not make the wall flicker: the answer comes where it stops for a moment */
  l.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") soon(box); });
  l.addEventListener("pointerleave", () => soon(null));
  box.addEventListener("focus", () => { if (box.matches(":focus-visible")) preview(box); });
  box.addEventListener("blur", () => preview(null));
});

/* a card: one of the twelve, in place of the list (on a narrow screen, over the page), with its own address so that Back closes it */
let away = 0;
function mark() {
  const ids = boxes.filter(b => b.checked).map(b => b.value);
  $$("li[data-t]", body).forEach(li => li.classList.toggle("tk", ids.includes(li.dataset.t)));
}
function sync() {
  const key = /^#r-/.test(location.hash) ? location.hash.slice(3) : "";
  const art = key && document.getElementById("r-" + key);
  if (!art) {
    if (card.hidden) return;
    card.hidden = true; hr.classList.remove("carded");
    faces.forEach(f => f.classList.remove("sel"));
    scrollTo(0, away);
    return;
  }
  body.innerHTML = art.innerHTML;
  $$("[id]", body).forEach(x => x.removeAttribute("id"));
  mark();
  if (card.hidden) away = scrollY;
  card.hidden = false; hr.classList.add("carded");
  faces.forEach(f => f.classList.toggle("sel", f.dataset.k === key));
  if (matchMedia("(min-width:900px)").matches) hr.scrollIntoView({ block: "start" });
  card.scrollTop = 0;
  card.focus({ preventScroll: true });
}
faces.forEach(f => f.addEventListener("click", e => {
  e.preventDefault();
  const open = /^#r-/.test(location.hash);
  history[open ? "replaceState" : "pushState"](null, "", "#r-" + f.dataset.k);
  sync();
}));
card.querySelector(".back").onclick = () => { if (/^#r-/.test(location.hash)) history.back(); };
addEventListener("popstate", sync);
addEventListener("keydown", e => { if (e.key === "Escape" && !card.hidden && !document.querySelector(".pop")) history.back(); });

$$(".g-all", form).forEach(b => b.addEventListener("click", () => {
  const inside = $$("input[type=checkbox]", b.closest("fieldset")), all = inside.every(x => x.checked);
  inside.forEach(x => { x.checked = !all; });
  update();
}));
form.addEventListener("change", update);
document.querySelector(".hr-count .t-none").onclick = () => { boxes.forEach(b => { b.checked = false; }); update(); };
addEventListener("pageshow", () => { restore(); update(); if (/^#r-/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); });
restore();
update();
})();

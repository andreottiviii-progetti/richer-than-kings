/* How rich are you? The list and the wall of portraits answer each other.
   Everything needed is already in the page: this file only counts and shows. */
(() => {
const form = document.querySelector(".ticks");
if (!form) return;
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const boxes = $$("input[type=checkbox]", form);
const faces = $$(".face");
const v1 = document.querySelector(".verdict .v1"), v2 = document.querySelector(".verdict .v2");
const how = v1.textContent;
const sum = document.querySelector(".rnumbers .sum");
const tally = document.querySelector(".tally"), mini = tally && tally.querySelector(".mini"), tsay = tally && tally.querySelector(".say");
if (mini) faces.forEach(f => { const i = f.querySelector("img"), m = document.createElement("i"); if (i) m.style.backgroundImage = `url("${i.getAttribute("src")}")`; mini.append(m); });
const rows = $$(".things tbody tr");
const card = document.querySelector(".rcard"), body = document.querySelector(".rcard .rbody");
const say = n => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] || String(n);
const hours = h => h >= 100 ? Math.round(h).toLocaleString("en-GB") + " hours" : h >= 10 ? (+h.toFixed(1)) + " hours" : h >= 1 ? (+h.toFixed(1)) + (h.toFixed(1) === "1.0" ? " hour" : " hours") : Math.round(h * 60) + " minutes";
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const low = s => s.charAt(0).toLowerCase() + s.slice(1);

function update() {
  const on = boxes.filter(b => b.checked), ids = on.map(b => b.value), n = ids.length;
  if (showing) return preview(showing);
  const twelve = faces.filter(f => f.dataset.ruler === "1");
  faces.forEach(f => {
    const no = f.dataset.no.split(" "), k = ids.filter(i => no.includes(i)).length;
    f.classList.toggle("dark", k > 0);
    f.querySelector("i").textContent = k ? `could not have ${k} of your ${n}` : "";
  });
  if (tally) {                                   /* a narrow screen: the count and the portraits stay in sight, in a band at the foot */
    tally.hidden = !n;
    [...mini.children].forEach((m, i) => m.classList.toggle("dark", faces[i].classList.contains("dark")));
    const all = twelve.filter(f => !f.classList.contains("dark")).length;
    tsay.textContent = `${n} ticked: ${all ? say(all) : "none"} of the ${say(twelve.length)} rulers could have had ${n === 1 ? "it" : "them all"}. See the portraits`;
  }
  const none = on.filter(b => twelve.every(f => f.dataset.no.split(" ").includes(b.value)));
  if (!n) { v1.textContent = how; v2.textContent = ""; }
  else {
    v1.textContent = none.length
      ? (n === 1 ? `The thing you ticked: not one of these ${say(twelve.length)} rulers could have it at any price.`
                 : `${say(none.length).replace(/^./, c => c.toUpperCase())} of the ${say(n)} things you ticked: not one of these ${say(twelve.length)} rulers could have ${none.length === 1 ? "it" : "them"} at any price.`)
      : `None of the things you ticked was out of reach of all ${say(twelve.length)} rulers.`;
    const dated = none.filter(b => b.dataset.safe === "1" && +b.dataset.year > 0).sort((a, b) => b.dataset.year - a.dataset.year)[0];
    v2.textContent = dated ? `The newest is ${low(dated.dataset.name)}: no ruler who died before ${dated.dataset.year} ever had it.` : "";
  }
  rows.forEach(r => { r.hidden = n > 0 && !ids.includes(r.dataset.t); });
  if (sum) {
    if (!n) sum.textContent = "";
    else {
      const priced = on.filter(b => b.dataset.h), later = on.filter(b => !b.dataset.h && b.dataset.safe === "1" && +b.dataset.year > 1805 && !b.dataset.state);
      const states = on.filter(b => !b.dataset.h && b.dataset.state);      // a long life is not a thing that was missing from the shops
      let t = priced.length ? `${say(priced.length).replace(/^./, c => c.toUpperCase())} of your ${say(n)} things had a price around 1800: the table gives each in hours of a labourer’s work, then and now.` : `None of your ${say(n)} things has a price in hours of work around 1800 in our table.`;
      if (later.length) t += ` ${say(later.length).replace(/^./, c => c.toUpperCase())} had no price because ${later.length === 1 ? "it" : "they"} did not exist: ${list(later.map(b => low(b.dataset.name)))}.`;
      if (states.length) t += ` ${say(states.length).replace(/^./, c => c.toUpperCase())} ${states.length === 1 ? "is not a thing with a price but a condition of life" : "are not things with a price but conditions of life"}: ${list(states.map(b => low(b.dataset.name)))}.`;
      sum.textContent = t;
    }
  }
  if (!card.hidden) mark();
}
function mark() {
  const ids = boxes.filter(b => b.checked).map(b => b.value);
  $$("li[data-t]", body).forEach(li => li.classList.toggle("tk", ids.includes(li.dataset.t)));
}
function open(key) {
  const art = document.getElementById("r-" + key);
  if (!art) return;
  body.innerHTML = art.innerHTML;
  $$("[id]", body).forEach(x => x.removeAttribute("id"));
  mark();
  form.hidden = true; card.hidden = false;
  document.querySelector(".rhead").hidden = true;
  faces.forEach(f => f.classList.toggle("sel", f.dataset.k === key));
  document.querySelector(".rp").scrollTop = 0;
  card.focus({ preventScroll: true });
}
function back() {
  card.hidden = true; form.hidden = false;
  document.querySelector(".rhead").hidden = false;
  faces.forEach(f => f.classList.remove("sel"));
}
/* pointing at one thing: the wall answers for that thing alone */
let showing = null;
function preview(box) {
  showing = box;
  const id = box.value, dark = [];
  faces.forEach(f => {
    const no = f.dataset.no.split(" ").includes(id);
    f.classList.toggle("dark", no);
    f.querySelector("i").textContent = "";
    if (no) dark.push(f.querySelector("b").textContent);
  });
  const n = faces.length, name = box.dataset.name;
  const crowned = faces.filter(f => f.dataset.ruler === "1"), lit = faces.filter(f => !f.classList.contains("dark")).map(f => f.querySelector("b").textContent);
  const dated = box.dataset.safe === "1" && box.dataset.year !== "";
  v1.textContent = !dark.length ? (dated ? `${name}: in some form, it existed in the lifetime of every one of these ${say(n)}.` : `${name}: it has no single date of invention, so no portrait goes dark.`)
    : dark.length === n ? `${name}: not one of these ${say(n)} could have it at any price.`
    : crowned.length < n && crowned.every(f => f.classList.contains("dark")) ? `${name}: not one of the ${say(crowned.length)} rulers could have it at any price. ${list(lit)} lived to see it.`
    : `${name}: ${list(dark)} could not have it.`;
  v2.textContent = dark.length && +box.dataset.year > 0 && box.dataset.safe === "1" ? `It did not exist before ${box.dataset.year}.` : "";
}
function unpreview(box) { if (showing === box) { showing = null; update(); } }
$$(".pick", form).forEach(l => {
  const box = l.querySelector("input");
  l.addEventListener("pointerenter", () => preview(box));
  l.addEventListener("pointerleave", () => unpreview(box));
  box.addEventListener("focus", () => preview(box));
  box.addEventListener("blur", () => unpreview(box));
});
$$(".g-all", form).forEach(b => b.addEventListener("click", () => {
  const inside = $$("input[type=checkbox]", b.closest("fieldset")), all = inside.every(x => x.checked);
  inside.forEach(x => { x.checked = !all; });
  update();
}));
form.addEventListener("change", () => { showing = null; update(); });
form.querySelector(".t-all").onclick = () => { boxes.forEach(b => b.checked = true); update(); };
form.querySelector(".t-none").onclick = () => { boxes.forEach(b => b.checked = false); update(); };
faces.forEach(f => f.addEventListener("click", e => { e.preventDefault(); open(f.dataset.k); }));
card.querySelector(".back").onclick = back;
addEventListener("keydown", e => { if (e.key === "Escape" && !card.hidden && !document.querySelector(".pop")) back(); });
update();
})();

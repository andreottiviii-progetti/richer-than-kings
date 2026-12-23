/* The chart of the page on Milan and Italy: the mouse, a finger or the arrow keys stop at each year, and every price of that year is read out. */
(() => {
const plot = document.querySelector(".curve .plot");
if (!plot) return;
const read = plot.querySelector(".read"), dots = [...plot.querySelectorAll(".dot")];
const years = [...new Set(dots.map(d => parseFloat(d.style.left)))].sort((a, b) => a - b);
let at = -1;
function show(k) {
  at = k;
  const x = years[k], here = dots.filter(d => parseFloat(d.style.left) === x);
  dots.forEach(d => d.classList.toggle("on", here.includes(d)));
  read.replaceChildren();
  const t = document.createElement("b");
  t.textContent = here[0].dataset.y; read.append(t);
  here.sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top)).forEach(d => {
    const p = document.createElement("p"), key = document.createElement("i"), v = document.createElement("strong"), n = document.createElement("span");
    key.style.background = d.style.getPropertyValue("--c"); v.textContent = d.dataset.t; n.textContent = " " + d.dataset.n;
    p.append(key, v, n); read.append(p);
  });
  read.hidden = false;
  plot.style.setProperty("--x", x + "%");
  plot.classList.add("reading");
  read.classList.toggle("before", x > 55);
}
function hide() { at = -1; read.hidden = true; plot.classList.remove("reading"); dots.forEach(d => d.classList.remove("on")); }
function near(e) {
  const r = plot.querySelector("svg").getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100;
  if (x < -2 || x > 103) return hide();
  let k = 0;
  years.forEach((y, i) => { if (Math.abs(y - x) < Math.abs(years[k] - x)) k = i; });
  if (k !== at) show(k);
}
plot.addEventListener("pointermove", near);
plot.addEventListener("pointerdown", near);
plot.addEventListener("pointerleave", hide);
plot.addEventListener("blur", hide);
plot.addEventListener("focus", () => { if (at < 0 && plot.matches(":focus-visible")) show(years.length - 1); });
plot.addEventListener("keydown", e => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (d) { e.preventDefault(); show(Math.max(0, Math.min(years.length - 1, (at < 0 ? (d > 0 ? -1 : years.length) : at) + d))); }
  if (e.key === "Escape") hide();
});
})();

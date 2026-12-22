/* The page of numbers: sort by a column, filter by chapter and by date, search by name, copy what is shown. */
(() => {
const table = document.getElementById("numbers");
if (!table) return;
const form = document.querySelector(".filters");
form.hidden = false;
const rows = [...table.tBodies[0].rows], heads = [...table.tHead.rows[0].cells];
const q = document.getElementById("q"), ch = document.getElementById("ch"), ep = document.getElementById("ep"), count = document.getElementById("count");
const FIRST = 3;                                   /* the first column with hours */

function filter() {
  const words = q.value.trim().toLowerCase(), c = ch.value, e = ep.value;
  let n = 0;
  for (const r of rows) {
    const ok = (!words || r.cells[0].textContent.toLowerCase().includes(words)) && (!c || r.dataset.ch === c) && (e === "" || r.cells[FIRST + +e].dataset.v);
    r.hidden = !ok;
    if (ok) n++;
  }
  count.textContent = n + (n === 1 ? " object" : " objects");
}
[q, ch, ep].forEach(x => x.addEventListener("input", filter));

heads.forEach((th, i) => {
  const b = th.querySelector("button");
  if (!b) return;
  b.addEventListener("click", () => {
    const up = th.getAttribute("aria-sort") !== "ascending";
    heads.forEach(h => h.removeAttribute("aria-sort"));
    th.setAttribute("aria-sort", up ? "ascending" : "descending");
    const num = th.classList.contains("num");
    const key = r => num ? (r.cells[i].dataset.v ? +r.cells[i].dataset.v : null) : r.cells[i].textContent.toLowerCase();
    rows.sort((a, b2) => {
      const x = key(a), y = key(b2);
      if (x === null) return y === null ? 0 : 1;       /* empty cells always last */
      if (y === null) return -1;
      return (x < y ? -1 : x > y ? 1 : 0) * (up ? 1 : -1);
    });
    table.tBodies[0].append(...rows);
  });
});

document.getElementById("copy").addEventListener("click", async e => {
  const cell = c => { const t = c.cloneNode(true); t.querySelectorAll(".ref").forEach(x => x.remove()); return t.textContent.trim(); };
  const lines = [heads.map(h => h.textContent.trim()).join("\t")];
  rows.filter(r => !r.hidden).forEach(r => lines.push([...r.cells].map(cell).join("\t")));
  const text = lines.join("\n");
  let done = false;
  try { await navigator.clipboard.writeText(text); done = true; } catch (err) {
    const ta = document.createElement("textarea"); ta.value = text; document.body.append(ta); ta.select();
    try { done = document.execCommand("copy"); } catch (e2) { done = false; }
    ta.remove();
  }
  e.target.textContent = done ? "Copied: " + (lines.length - 1) + " rows" : "Could not copy";
  setTimeout(() => { e.target.textContent = "Copy the table"; }, 2500);
});
filter();
})();

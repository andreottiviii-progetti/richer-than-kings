document.documentElement.classList.add("js");
if (matchMedia("(min-width:900px)").matches) document.documentElement.classList.add("wide");      // before the first paint: nothing slides away while the page opens
/* a story opened by its address: its picture is asked for before every other, and the page is shown with the story already open, without its way in */
(() => {
  const root = document.documentElement, pics = document.currentScript.dataset.pics || "", id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  root.classList.add("arriving");
  const shown = () => root.classList.remove("arriving");
  document.addEventListener("DOMContentLoaded", () => setTimeout(shown, 30));      // the rooms (site.js) are laid out by then
  setTimeout(shown, 4000);                                                         // whatever happens
  const own = pics.split(" ").find(x => x.startsWith(id + ":"));
  if (!own) return;
  const l = document.createElement("link");
  l.rel = "preload"; l.as = "image"; l.fetchPriority = "high"; l.href = "img/" + own.slice(id.length + 1) + ".webp";
  document.head.append(l);
})();
/* the list of rooms opens under the bar */
document.addEventListener("DOMContentLoaded", () => {
  const b = document.querySelector(".bar .rooms"), list = document.getElementById("roomlist");
  if (!b || !list) return;
  const set = open => { list.hidden = !open; b.setAttribute("aria-expanded", open ? "true" : "false"); };
  b.setAttribute("role", "button");
  set(false);
  b.addEventListener("click", e => { e.preventDefault(); set(list.hidden); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !list.hidden) { set(false); b.focus(); } });
  document.addEventListener("click", e => { if (!list.hidden && !e.target.closest(".bar")) set(false); });
});

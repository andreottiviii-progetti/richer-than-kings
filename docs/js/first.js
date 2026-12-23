document.documentElement.classList.add("js");
if (matchMedia("(min-width:900px)").matches) document.documentElement.classList.add("wide");      // before the first paint: nothing slides away while the page opens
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

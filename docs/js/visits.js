/* Visits, counted in two ways; each is there only if its code is in the tag that loads this file (content/site.json: goatcounter, analytics_id).
   GoatCounter sets no cookies and starts by itself. Google Analytics starts ONLY after "Accept" in the strip at the bottom of the window. The two buttons have the same weight; closing the page or
   ignoring the strip counts nothing. The choice stays in this browser (localStorage "rtk-visits": "yes" or "no"), and images-and-sources.html#visits can
   change it. On any address other than that of the site, such as a copy on a computer,
   neither ever sends anything. A browser driven by a program (the checks of the pages) is not asked. */
(() => {
  "use strict";
  const data = document.currentScript.dataset;
  if (data.goat && location.host === data.site) {
    window.goatcounter = { path: p => location.host + p };                 /* one account for several sites: the name of the site comes first */
    const g = document.createElement("script");
    g.async = true;
    g.dataset.goatcounter = "https://" + data.goat + ".goatcounter.com/count";
    g.src = "https://gc.zgo.at/count.js";
    document.head.appendChild(g);
  }
  if (!data.id) return;

  const KEY = "rtk-visits", tag = document.currentScript, ID = tag.dataset.id, ROOT = tag.src.replace(/js\/visits\.js.*$/, ""), root = document.documentElement;
  const HERE = location.hostname.replace(/^www\./, "") === tag.dataset.site;
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const write = v => { try { localStorage.setItem(KEY, v); } catch (e) { /* a browser that keeps nothing asks again */ } };
  let started = false, strip = null, from = null;

  function start() {
    if (started || !HERE) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.appendChild(s);
  }

  function clear() {
    for (const c of document.cookie.split(";")) {
      const n = c.split("=")[0].trim();
      if (!/^_ga/.test(n)) continue;
      for (const d of ["", location.hostname, "." + location.hostname.replace(/^www\./, "")]) document.cookie = n + "=; Max-Age=0; path=/" + (d ? "; domain=" + d : "");
    }
  }

  /* the strip has a place of its own: the rooms become shorter by its height, and what the reader was looking at stays where it was */
  function room(on) {
    const seen = scrollY > 0 && [...document.querySelectorAll("main section, main article, main h2, main p")].find(e => e.getBoundingClientRect().bottom > 60 && e.offsetHeight), was = seen && seen.getBoundingClientRect().top;
    root.style.overflowAnchor = "none";
    if (on) root.style.setProperty("--visits", strip.offsetHeight + "px");
    root.classList.toggle("asking", on);
    if (seen) scrollBy({ top: seen.getBoundingClientRect().top - was, behavior: "instant" });
    dispatchEvent(new Event("resize"));
    setTimeout(() => { root.style.overflowAnchor = ""; }, 200);
  }
  const measure = () => { if (strip) root.style.setProperty("--visits", strip.offsetHeight + "px"); };

  function close() {
    if (!strip) return;
    strip.remove();
    strip = null;
    room(false);
    if (from) from.focus();
    from = null;
  }

  function choose(v) {
    const before = read();
    write(v);
    close();
    if (v === "yes") return start();
    window["ga-disable-" + ID] = true;                 /* at once: or the cookies come back while the page loads again */
    clear();
    if (before === "yes" && started) location.reload();
  }

  function ask() {
    if (strip) return;
    strip = document.createElement("section");
    strip.className = "visits";
    strip.setAttribute("aria-label", "Visits");
    strip.innerHTML = '<p>This site ' + (data.goat ? "also " : "") + 'counts its visits with Google Analytics, and only if you agree. No advertising, no profiling. <a href="' + ROOT + 'images-and-sources.html#visits">More</a></p>' +
      '<div><button type="button" value="yes">Accept</button><button type="button" value="no">Decline</button></div>';
    strip.addEventListener("click", e => { const b = e.target.closest("button"); if (b) choose(b.value); });
    const skip = document.querySelector(".skip");
    if (skip) skip.after(strip); else document.body.prepend(strip);
    room(true);
  }
  addEventListener("resize", measure);
  if (document.fonts) document.fonts.ready.then(measure);

  const again = document.querySelector(".visits-again");
  if (again) again.addEventListener("click", () => { ask(); from = again; strip.querySelector("button").focus(); });
  const choice = read();
  if (choice === "yes") start();
  else if (choice === "no") clear();
  else if (!navigator.webdriver) ask();
})();

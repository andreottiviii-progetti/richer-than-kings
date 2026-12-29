/* The rooms. The pages are complete without this file; on a wide screen it turns each painting
   into a place one can walk into: a click on a thing comes closer and opens its label. */
(() => {
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const mq = matchMedia("(min-width:900px)");
if (mq.matches) root.classList.add("wide");
mq.addEventListener("change", () => { if ($(".room")) location.reload(); else root.classList.toggle("wide", mq.matches); });      // only the rooms are laid out anew
const wide = root.classList.contains("wide");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const go = hash => { if (location.hash === "#" + hash) route(); else location.hash = hash; };
const renamed = () => {                              // an address of before: the same story, under its new name
  const t = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (t && t.classList.contains("was")) history.replaceState(null, "", "#" + t.closest(".piece").id);
};
addEventListener("hashchange", renamed); renamed();
const rooms = [];
if (!wide) {                                   /* a narrow screen: title and key figure, the story opens at a touch */
  const set = (a, open) => { a.classList.toggle("folded", !open); $("h2", a).setAttribute("aria-expanded", String(open)); };
  $$(".room .piece").forEach(a => {
    const h = $("h2", a);
    if (!h) return;
    h.tabIndex = 0; h.setAttribute("role", "button");
    set(a, false);
    h.addEventListener("click", () => set(a, a.classList.contains("folded")));
    h.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set(a, a.classList.contains("folded")); } });
  });
  const there = () => {
    const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (el && el.classList.contains("piece")) { set(el, true); el.scrollIntoView({ block: "start" }); }
  };
  addEventListener("hashchange", there);
  there();
  const apart = () => $$(".canvas").forEach(c => {            /* squares at least 34 px apart, centre to centre, and inside the painting */
    const tags = $$(".tag", c), W = c.clientWidth, H = c.clientHeight;
    if (tags.length < 2 || !W || !H) return;
    const pts = tags.map(t => { const f = t.dataset.f.split(" ").map(Number); return [f[0] / 100 * W, f[1] / 100 * H]; });
    for (let k = 0; k < 60; k++) {
      let moved = false;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        let dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1], d = Math.hypot(dx, dy);
        if (d >= 34) continue;
        if (d < .5) { dx = 1; dy = 0; d = 1; }
        const push = (34.5 - d) / 2;
        pts[i][0] -= dx / d * push; pts[i][1] -= dy / d * push; pts[j][0] += dx / d * push; pts[j][1] += dy / d * push; moved = true;
      }
      pts.forEach(q => { q[0] = Math.min(W - 15, Math.max(15, q[0])); q[1] = Math.min(H - 15, Math.max(15, q[1])); });
      if (!moved) break;
    }
    tags.forEach((t, i) => { t.style.setProperty("--fx", pts[i][0] + "px"); t.style.setProperty("--fy", pts[i][1] + "px"); });
  });
  addEventListener("load", apart); addEventListener("resize", apart); apart();
}
addEventListener("hashchange", () => { if (/^#s\d+$/.test(location.hash)) { const d = $("details.sources"); if (d) d.open = true; } });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => rooms.forEach(r => { if (r.settle) r.settle(); if (r.level) r.level(); }));

/* ---------- a painting or a map ---------- */
class Room {
  constructor(el) {
    this.el = el; this.id = el.id;
    this.canvas = $(".canvas", el); this.panel = $(".panel", el); this.frame = $(".frame", el);
    this.ratio = +el.dataset.ratio; this.side = el.classList.contains("side"); this.map = el.classList.contains("map");
    this.anchor = (el.dataset.anchor || "50 50").split(" ").map(Number);
    this.view = el.dataset.view ? el.dataset.view.split(" ").map(Number) : null;
    this.tiles = JSON.parse(el.dataset.tiles || "[]"); this.cols = +el.dataset.cols || 1; this.key = el.dataset.key; this.made = {};
    this.tags = $$(".tag", el).map(a => { const f = a.dataset.f.split(" ").map(Number); return { a, away: a.dataset.away, slug: a.hash.slice(1), x: f[0], y: f[1], h: f[2], asp: f[3] || 1.15 }; });
    this.pieces = $$(".piece", el); this.alts = $$("img.alt", el); this.deep = el.classList.contains("deep");
    this.now = null; this.listing = false; this.focus = null; this.z = 1; this.dx = this.dy = 0;
    this.tags.forEach(t => {
      t.a.addEventListener("click", e => { if (t.away) return; e.preventDefault(); e.stopPropagation(); go(t.slug); });      // a story of another chapter: a plain link
      for (const k of ["focus", "pointerenter"]) t.a.addEventListener(k, () => this.point(t));
      for (const k of ["blur", "pointerleave"]) t.a.addEventListener(k, () => this.point(null));
    });
    if (this.tags.length) {
      this.canvas.addEventListener("click", e => { if (this.moved || this.isOpen()) return; const t = this.under(e); if (t) t.away ? location.assign(t.a.href) : go(t.slug); });
    }
    const back = $(".back", el), next = $(".next", el), more = $(".morebtn", el);
    if (back) back.onclick = () => go(this.deep ? lastStory : origin && this.now && origin.story === this.now.id ? origin.from : this.id);
    if (next) next.onclick = () => this.step(1);
    if (more) more.onclick = () => { this.numbers(false); this.list(); };
    $$(".list a", el).forEach(a => { if (a.getAttribute("href")[0] === "#") a.addEventListener("click", e => { e.preventDefault(); go(a.hash.slice(1)); }); });
    const vp = $(".v-paint", el), vn = $(".v-num", el);
    if (vn) { vn.onclick = () => { if (this.isOpen()) go(this.id); this.numbers(true); }; vp.onclick = () => this.numbers(false); }
    if (this.map) this.mapInit();
    this.hands();
    if (this.tags.length && wide) {                 /* zoomkeys: two buttons to come closer and step back */
      const z = document.createElement("p");
      z.className = "zoom";
      z.innerHTML = '<button type="button" aria-label="Closer">+</button><button type="button" aria-label="Further">\u2212</button>';
      $(".stage", el).append(z);
      const [a, b] = $$("button", z);
      const by = k => { if (!this.focus || this.focus.box) return; this.z = clamp(this.z * k, .45, 2.6); this.look(); };
      a.onclick = () => by(1.3); b.onclick = () => by(1 / 1.3);
    }
  }
  isOpen() { return this.el.classList.contains("open"); }
  owns(t) { return (this.el.contains(t) && (t.classList.contains("piece") || t.classList.contains("route"))) || (this.deep && t === this.el); }
  numbers(on) {
    this.el.classList.toggle("shownum", on);
    if (on && wide) this.el.scrollIntoView({ block: "start" });
    const vp = $(".v-paint", this.el), vn = $(".v-num", this.el);
    if (vn) { vn.setAttribute("aria-pressed", on); vp.setAttribute("aria-pressed", !on); }
  }
  size() {
    const V = this.V = this.el.clientWidth, H = this.H = this.el.clientHeight, r = this.ratio;
    let ax = 0;
    if (this.side && !this.view) {
      this.w = Math.min(H * r, V - 330); this.h = this.w / r; this.ox = V - this.w; this.oy = (H - this.h) / 2; ax = this.ox;
    } else {
      if (this.side) ax = clamp(V * .36, 480, 640);
      const aw = V - ax, v = this.view || [0, 0, 100, 100];
      const whole = this.el.dataset.fit === "contain";          // show all of the chosen part, even if the wall shows beside it
      this.w = (whole ? Math.min : Math.max)(aw / (v[2] / 100), H * r / (v[3] / 100)); this.h = this.w / r;
      if (this.view) { this.ox = ax + aw / 2 - (v[0] + v[2] / 2) / 100 * this.w; this.oy = H / 2 - (v[1] + v[3] / 2) / 100 * this.h; }
      else { this.ox = ax + (aw - this.w) * this.anchor[0] / 100; this.oy = (H - this.h) * this.anchor[1] / 100; }
      if (this.w >= aw) this.ox = clamp(this.ox, V - this.w, ax);
      if (this.h >= H) this.oy = clamp(this.oy, H - this.h, 0);
    }
    this.ax = ax;
    this.el.style.setProperty("--col", ax + "px");
    this.canvas.style.width = this.w + "px"; this.canvas.style.height = this.h + "px";
    this.look();
    this.settle();
  }
  /* every label inside the window, clear of the title, the tools, the credit and the other labels */
  settle() {
    if (!this.tags.length) return;
    const R = this.el.getBoundingClientRect(), m = 12, fade = 30;
    const rect = el => { const r = el.getBoundingClientRect(); return { l: r.left - R.left, t: r.top - R.top, r: r.right - R.left, b: r.bottom - R.top }; };
    const fixed = [".title", ".tools", ".credit"].map(q => $(q, this.el)).filter(x => x && x.offsetWidth).map(rect);
    if (this.side) fixed.push({ l: 0, t: 0, r: this.ox, b: this.H });
    const hit = (a, b) => a.l < b.r + 8 && a.r > b.l - 8 && a.t < b.b + 6 && a.b > b.t - 6;
    const done = [];
    for (const t of this.tags) {
      const w = t.a.offsetWidth + fade, h = t.a.offsetHeight;
      const x0 = this.ox + parseFloat(t.a.style.left) / 100 * this.w, y0 = this.oy + parseFloat(t.a.style.top) / 100 * this.h;
      const lo = Math.max(m, this.side ? this.ox + m : m), hiX = this.V - m - w, hiY = this.H - m - h;
      let x = clamp(x0, lo, Math.max(lo, hiX)), y = clamp(y0, m, Math.max(m, hiY));
      for (let n = 0; n < 6; n++) {
        const me = { l: x, t: y, r: x + w, b: y + h };
        const o = fixed.concat(done).find(q => hit(me, q));
        if (!o) break;
        const up = o.t - 7 - h, down = o.b + 7, left = o.l - 9 - w, right = o.r + 9;
        const ways = [[x, up], [x, down], [left, y], [right, y]].filter(([a, b]) => a >= lo && a <= hiX && b >= m && b <= hiY);
        if (!ways.length) break;
        ways.sort((p, q) => Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y));
        [x, y] = ways[0];
      }
      t.a.style.translate = `${Math.round(x - x0)}px ${Math.round(y - y0)}px`;
      done.push({ l: x, t: y, r: x + w, b: y + h });
    }
  }
  look() {
    const V = this.V, H = this.H, P = this.isOpen() ? this.panel.offsetWidth : 0;
    let s = 1, tx = this.ox, ty = this.oy;
    if (this.focus) {
      const f = this.focus;
      if (f.box) {                                  // a route on a map: fit its box
        s = clamp(Math.min((V - this.ax) * .74 / (f.box[2] / 100 * this.w), H * .5 / (f.box[3] / 100 * this.h)), 1, 3.4);   // the title sits at the foot: the route keeps clear of it
        tx = (this.ax + V) / 2 - s * (f.box[0] + f.box[2] / 2) / 100 * this.w; ty = H * .4 - s * (f.box[1] + f.box[3] / 2) / 100 * this.h;
        tx = clamp(tx, V - s * this.w, this.ax); ty = clamp(ty, H - s * this.h, 0);
      } else {                                      // a thing in a painting
        s = Math.max(H / (f.h / 100 * this.h) * this.z, (V - P) / this.w, H / this.h);
        const sharp = Math.max((+this.el.dataset.nw || 4000) * 1.15 / this.w, (V - P) / this.w, H / this.h);   // not beyond the definition of the picture
        s = Math.min(s, sharp);
        tx = (P + V) / 2 - s * f.x / 100 * this.w + this.dx; ty = H / 2 - s * f.y / 100 * this.h + this.dy;
        const cx = clamp(tx, V - s * this.w, P), cy = clamp(ty, H - s * this.h, 0);
        this.dx += cx - tx; this.dy += cy - ty; tx = cx; ty = cy;
      }
    } else if (P) {                                 // the label is open on a story with no thing to show
      s = Math.min(1, Math.max((V - P) / this.w, this.side ? 0 : 1));
      if (this.side) { s = Math.min(1, (V - P) / this.w, H / this.h); tx = P + (V - P - s * this.w) / 2; ty = (H - s * this.h) / 2; }
      else { tx = clamp((P + V) / 2 - this.w * this.anchor[0] / 100, V - this.w, P); }
    }
    this.s = s; this.tx = tx; this.ty = ty;
    this.canvas.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
    this.canvas.style.setProperty("--s", s);
    if (s * this.w > 2050) this.sharpen();
  }
  /* the tiles at full definition, only where one is looking */
  sharpen() {
    const l = -this.tx / (this.s * this.w) * 100, t = -this.ty / (this.s * this.h) * 100;
    const r = l + this.V / (this.s * this.w) * 100, b = t + this.H / (this.s * this.h) * 100;
    this.tiles.forEach((q, i) => {
      if (this.made[i] || q[0] > r || q[0] + q[2] < l || q[1] > b || q[1] + q[3] < t) return;
      const im = this.made[i] = new Image();
      im.className = "tile"; im.alt = "";
      Object.assign(im.style, { left: q[0] + "%", top: q[1] + "%", width: q[2] + "%", height: q[3] + "%" });
      im.onload = () => im.classList.add("in");
      im.src = `img/${this.key}/${Math.floor(i / this.cols)}-${i % this.cols}.webp`;
      $(".whole", this.canvas).after(im);
    });
  }
  box(t, k = 1) {
    const h = t.h * k, w = h * t.asp / this.ratio;
    return { l: clamp(t.x - w / 2, .4, 99.6 - w), t: clamp(t.y - h / 2, .6, 99.4 - h), w, h };
  }
  under(e) {
    const r = this.canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
    let best = null, d = 1;
    for (const t of this.tags) {
      const b = this.box(t, .82), n = Math.max(Math.abs(x - b.l - b.w / 2) / (b.w / 2), Math.abs(y - b.t - b.h / 2) / (b.h / 2));
      if (n < d) { d = n; best = t; }
    }
    return best;
  }
  point(t) {
    if (this.isOpen() || t === this.lit) return;
    if (this.lit) this.lit.a.classList.remove("lit");
    this.lit = t;
    this.canvas.classList.toggle("hover", !!t);
    this.frame.classList.toggle("on", !!t);
    if (!t) return;
    t.a.classList.add("lit");
    const b = this.box(t, .82);
    Object.assign(this.frame.style, { left: b.l + "%", top: b.t + "%", width: b.w + "%", height: b.h + "%" });
  }
  show(target) {
    if (this.deep) {                               // a map: it comes over the page, and goes away again
      this.el.classList.add("shown"); root.classList.add("deepopen");
      this.el.classList.add("still"); this.size(); void this.el.offsetWidth; this.el.classList.remove("still");
      return this.route(target === this.el ? null : target);
    }
    this.numbers(false);
    this.point(null);
    this.listing = false; this.el.classList.remove("listing");
    this.pieces.forEach(p => p.classList.toggle("on", p === target));
    this.now = target;
    this.alts.forEach(a => a.classList.toggle("on", a.dataset.for === target.id));
    const mine = this.alts.some(a => a.dataset.for === target.id);        // the story has a work of its own: it is shown in place of the room
    this.el.classList.toggle("ownwork", mine);
    const t = mine ? null : this.tags.find(t => !t.away && t.slug === target.id);
    this.focus = t || null; this.z = 1; this.dx = this.dy = 0;
    this.el.classList.toggle("plain", !t && !this.alts.some(a => a.dataset.for === target.id) && !this.deep);   // a story with nothing to point at: the painting steps back
    const order = this.pieces, n = order[(order.indexOf(target) + 1) % order.length];
    const next = $(".next", this.el);
    if (next) next.textContent = "Next: " + $("h2", n).textContent.replace(/^(The|A|An) /, m => m.toLowerCase());
    this.el.classList.add("open");
    this.look();
    this.el.scrollIntoView({ block: "start" });
    this.panel.scrollTop = 0;
    this.panel.focus({ preventScroll: true });
  }
  list() {
    this.point(null);
    this.listing = true; this.now = null; this.focus = null; this.el.classList.remove("plain");
    this.alts.forEach(a => a.classList.remove("on")); this.el.classList.remove("ownwork");
    this.pieces.forEach(p => p.classList.remove("on"));
    this.el.classList.add("open", "listing");
    this.look();
    this.el.scrollIntoView({ block: "start" });
    this.panel.scrollTop = 0;
    this.panel.focus({ preventScroll: true });
  }
  step(d) {
    if (!this.now) return;
    const o = this.pieces;
    go(o[(o.indexOf(this.now) + d + o.length) % o.length].id);
  }
  close() {
    if (this.map) this.route(null);
    if (this.deep) { this.el.classList.remove("shown"); if (!rooms.some(r => r.deep && r.el.classList.contains("shown"))) root.classList.remove("deepopen"); }
    this.alts.forEach(a => a.classList.remove("on")); this.el.classList.remove("ownwork");
    if (!this.isOpen()) return;
    this.el.classList.remove("open", "listing");
    this.now = null; this.focus = null; this.listing = false; this.el.classList.remove("plain");
    this.look();
  }
  /* once close: the wheel goes in and out, dragging moves the painting */
  hands() {
    this.canvas.addEventListener("wheel", e => {
      if (!this.focus || this.focus.box || !e.ctrlKey) return;          // the wheel alone scrolls the page
      const z = clamp(this.z * Math.exp(-e.deltaY * .0012), .45, 2.6);
      if (z === this.z) return;
      e.preventDefault();
      const k = z / this.z; this.dx *= k; this.dy *= k; this.z = z; this.look();
    }, { passive: false });
    let from = null;
    this.canvas.addEventListener("pointerdown", e => {
      this.moved = false;
      if (this.focus && !this.focus.box && e.button === 0 && !e.target.closest("a")) { from = [e.clientX - this.dx, e.clientY - this.dy]; this.canvas.classList.add("held"); this.canvas.setPointerCapture(e.pointerId); }
    });
    this.canvas.addEventListener("pointermove", e => { if (!from) return; this.moved = true; this.dx = e.clientX - from[0]; this.dy = e.clientY - from[1]; this.look(); });
    for (const k of ["pointerup", "pointercancel"]) this.canvas.addEventListener(k, () => { from = null; this.canvas.classList.remove("held"); });
  }
  /* maps: a route lights up, the others fade, the map comes closer */
  mapInit() {
    this.ports = $$(".port[data-route]", this.el);
    this.ports.forEach(p => {
      const line = document.getElementById("l-" + p.dataset.route);
      const on = () => { if (!this.focus) { this.el.classList.add("focus"); line.classList.add("on"); p.classList.add("on"); } };
      const off = () => { if (!this.focus) { this.el.classList.remove("focus"); line.classList.remove("on"); p.classList.remove("on"); } };
      p.addEventListener("pointerenter", on); p.addEventListener("focus", on);
      p.addEventListener("pointerleave", off); p.addEventListener("blur", off);
    });
    $$(".days tr[data-e]", this.el).forEach(tr => {
      const cls = tr.dataset.e, set = on => {
        this.el.classList.toggle("pick", on);
        $$("." + cls, this.el).forEach(x => x.classList.toggle("on", on));
      };
      tr.addEventListener("pointerenter", () => set(true)); tr.addEventListener("pointerleave", () => set(false));
    });
  }
  route(line) {
    $$(".route.on,.port.on", this.el).forEach(x => x.classList.remove("on"));
    this.el.classList.toggle("focus", !!line);
    if (!line) { if (this.focus && this.focus.box) { this.focus = null; this.look(); } return; }
    line.classList.add("on");
    const port = this.ports.find(p => "l-" + p.dataset.route === line.id);
    if (port) port.classList.add("on");
    const pts = line.getAttribute("points").trim().split(/\s+/).map(p => p.split(",").map(Number));
    const vb = $(".over", this.el).viewBox.baseVal;
    const xs = pts.map(p => p[0] / vb.width * 100), ys = pts.map(p => p[1] / vb.height * 100);
    const l = Math.min(...xs), t = Math.min(...ys);
    this.focus = { box: [l, t, Math.max(...xs) - l, Math.max(...ys) - t] };
    this.look();
  }
}

/* ---------- pictures hung on one wall: each opens in place ---------- */
class Wall {
  constructor(el) {
    this.el = el; this.id = el.id; this.panel = $(".panel", el); this.plates = $$(".plate", el); this.pieces = $$(".piece", el); this.alts = $$("img.alt", el); this.now = null;
    this.plates.forEach(a => a.addEventListener("click", e => { e.preventDefault(); if (a.classList.contains("on")) back.click(); else go(a.hash.slice(1)); }));      // a second click on the open picture steps back
    const back = $(".back", el), next = $(".next", el), more = $(".morebtn", el);
    back.onclick = () => go(origin && this.now && origin.story === this.now.id ? origin.from : this.id);
    next.onclick = () => { const o = this.pieces; if (this.now) go(o[(o.indexOf(this.now) + 1) % o.length].id); };
    if (more) more.onclick = () => this.list();
    $$(".list a", el).forEach(a => a.addEventListener("click", e => { e.preventDefault(); go(a.hash.slice(1)); }));
  }
  size() { this.level(); }
  /* the labels under the works of one wall are as tall as the tallest */
  level() {
    const labels = this.plates.map(a => $("span", a)).filter(Boolean);
    labels.forEach(l => { l.style.minHeight = ""; });
    const h = Math.max(0, ...labels.map(l => l.offsetHeight));
    if (h) labels.forEach(l => { l.style.minHeight = h + "px"; });
  }
  isOpen() { return this.el.classList.contains("open"); }
  owns(t) { return this.el.contains(t) && t.classList.contains("piece"); }
  show(target) {
    this.now = target;
    this.el.classList.remove("listing");
    this.pieces.forEach(p => p.classList.toggle("on", p === target));
    this.alts.forEach(a => a.classList.toggle("on", a.dataset.for === target.id));       // a story with a work of its own
    const k = target.dataset.plate;
    this.el.classList.toggle("loose", k === undefined);
    this.plates.forEach((b, i) => { const on = String(i) === k; b.classList.toggle("on", on); b.tabIndex = on || k === undefined ? 0 : -1; if (on) b.setAttribute("aria-label", "Close the picture"); else b.removeAttribute("aria-label"); });
    const o = this.pieces, n = o[(o.indexOf(target) + 1) % o.length];
    $(".next", this.el).textContent = "Next: " + $("h2", n).textContent.replace(/^(The|A|An) /, m => m.toLowerCase());
    this.el.classList.add("open");
    $(".hung", this.el).scrollIntoView({ block: "start" });
    this.panel.scrollTop = 0;
    this.panel.focus({ preventScroll: true });
  }
  list() {
    this.now = null;
    this.pieces.forEach(p => p.classList.remove("on"));
    this.plates.forEach(b => { b.classList.remove("on"); b.removeAttribute("aria-label"); b.tabIndex = 0; });
    this.alts.forEach(a => a.classList.remove("on"));
    this.el.classList.add("open", "listing", "loose");
    $(".hung", this.el).scrollIntoView({ block: "start" });
    this.panel.focus({ preventScroll: true });
  }
  step(d) { const o = this.pieces; if (this.now) go(o[(o.indexOf(this.now) + d + o.length) % o.length].id); }
  close() {
    this.now = null;
    this.el.classList.remove("open", "listing", "loose");
    this.alts.forEach(a => a.classList.remove("on"));
    this.plates.forEach(b => { b.classList.remove("on"); b.removeAttribute("aria-label"); b.tabIndex = 0; });
  }
}

/* ---------- a picture shown beside a story: a click on it steps back, as the button does ---------- */
document.addEventListener("click", e => {
  const im = wide && e.target.closest && e.target.closest("img.alt.on");
  if (im) { e.stopPropagation(); $(".back", im.closest(".room")).click(); }
}, true);

/* ---------- a story opened from a picture that is elsewhere in the page ---------- */
let origin = null;                                   // { story, from: the room or wall one came from, img: the picture chosen there }
document.addEventListener("click", e => {
  const a = e.target.closest ? e.target.closest("a[data-from]") : null;
  if (!a) return;
  const im = a.querySelector("img"), src = a.dataset.img || (im && im.getAttribute("src")), credit = a.dataset.credit;
  origin = { story: a.hash.slice(1), from: a.dataset.from,
             img: src && credit ? { src, credit, note: a.dataset.note || "", refs: (a.dataset.refs || "").split(" ").filter(Boolean), ground: a.dataset.ground || "", pos: im ? a.style.getPropertyValue("--focus") || "50% 50%" : "50% 50%", f: im ? null : a.dataset.f.split(" ").map(Number), ratio: im ? 0 : +a.closest(".room").dataset.ratio,
                                    quiet: a.classList.contains("quiet"), entire: a.classList.contains("entire") || a.classList.contains("fit") } : null };
}, true);
function guest(room, o) {                            // the picture one came from is shown beside the story, and the caption is always its own
  if (room.g) { room.g.forEach(x => x.remove()); room.g = null; room.el.classList.remove("guested"); $$(".work[hidden]", room.el).forEach(w => { w.hidden = false; }); }
  if (!o || !room.now) return;
  const host = $(".stage", room.el) || $(".hung", room.el);
  if (!host) return;
  const im = document.createElement("img"), c = document.createElement("div"), own = $(".work", room.now), w = document.createElement("p");
  if (own && (own.dataset.img === o.src || o.credit.includes(own.dataset.name))) return;      // the same picture: the story already shows it
  im.className = "alt on guest" + (o.quiet ? " quiet" : o.entire ? " entire" : "");
  im.onload = () => { im.style.setProperty("--w", im.naturalWidth + "px"); im.style.setProperty("--h", im.naturalHeight + "px"); };
  im.src = o.src; im.alt = o.credit; im.style.objectPosition = o.pos;
  c.className = "guestcredit"; c.innerHTML = "<p></p>"; c.firstChild.textContent = o.credit;
  w.className = "work"; w.textContent = o.credit;
  if (o.note) [c.firstChild, w].forEach(el => {      // what this picture says of its own, with its sources
    el.append(" " + o.note);
    o.refs.forEach(n => { const r = document.createElement("a"); r.className = "ref"; r.href = "#s" + n; r.textContent = n; r.setAttribute("aria-label", "Source " + n); el.append(r); });
  });
  if (o.ground) im.style.setProperty("--wall", o.ground);
  if (own) {                                         // the picture the story speaks of, one touch away
    const b = document.createElement("button"), t = document.createElement("img"), s = document.createElement("span");
    b.type = "button"; b.className = "ownpic"; t.src = own.dataset.img; t.alt = ""; s.textContent = "The picture this story speaks of: " + own.dataset.name;
    b.append(t, s); b.onclick = () => { if (origin) origin.img = null; guest(room, null); room.panel.focus({ preventScroll: true }); };
    c.append(b); own.hidden = true; own.before(w);
  } else room.now.append(w);
  host.append(im, c); room.g = [im, c, w];
  if (o.f) {                                         // a thing of a room: the picture is moved so that the thing is in the middle, as far as its edges allow
    const at = (f, v) => v >= 1 ? 50 : clamp((f - v * 50) / (1 - v), 0, 100), box = im.clientWidth / (im.clientHeight || 1);
    im.style.objectPosition = `${at(o.f[0], box / o.ratio)}% ${at(o.f[1], o.ratio / box)}%`;
  } room.el.classList.add("guested");
}

/* ---------- which story the address asks for ---------- */
let lastStory = "";                                  // where to go back to when a map is closed
function atOnce() {                                  // the painting of the room one arrives at is asked for now, not when the browser finds it on show (a page in the background never does)
  const t = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null, r = t && t.closest(".room");
  if (r) $$("img.whole, img.alt.on", r).forEach(i => { i.loading = "eager"; });
}
atOnce(); addEventListener("hashchange", atOnce);
function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  const t = id ? (document.getElementById("l-" + id) || document.getElementById(id)) : null;
  const owner = t ? rooms.find(r => r.owns(t)) : null;
  rooms.forEach(r => { if (r !== owner) r.close(); });
  if (owner) { owner.show(t); $$(".plate.on img, img.alt.on, img.whole", owner.el).forEach(i => { i.loading = "eager"; i.fetchPriority = "high"; }); }
  if (origin && origin.story !== id) origin = null;
  rooms.forEach(r => guest(r, r === owner && origin && origin.img ? origin.img : null));
  if (!owner || !owner.deep) lastStory = id;
}

if (wide) {
  $$(".room").forEach(el => rooms.push(el.classList.contains("pictures") ? new Wall(el) : new Room(el)));
  const fit = () => rooms.forEach(r => { if (!r.el.clientWidth) return; r.el.classList.add("still"); r.size(); void r.el.offsetWidth; r.el.classList.remove("still"); });
  fit();
  addEventListener("resize", fit);
  /* a story longer than its column says so: a fade and two words above the steps, until the end is reached */
  const below = p => p.classList.toggle("long", p.scrollTop + p.clientHeight < p.scrollHeight - 14);
  $$(".room .panel").forEach(p => {
    p.addEventListener("scroll", () => below(p), { passive: true });
    new MutationObserver(() => requestAnimationFrame(() => below(p))).observe(p.closest(".room"), { attributes: true, attributeFilter: ["class"], subtree: true });
  });
  addEventListener("resize", () => $$(".room .panel").forEach(below));
  addEventListener("hashchange", route);
  addEventListener("keydown", e => {
    if (e.target.matches("input,select,textarea")) return;
    const d = rooms.find(x => x.deep && x.el.classList.contains("shown"));
    if (d && e.key === "Escape" && !document.querySelector(".pop")) return go(lastStory);
    const r = rooms.find(x => x.isOpen());
    if (!r || d || document.querySelector(".pop")) return;
    if (e.key === "Escape") go(r.id);
    if (e.key === "ArrowRight") r.step(1);
    if (e.key === "ArrowLeft") r.step(-1);
  });
  if (location.hash) route();                        // now, not at the next frame: a page in the background has none
  addEventListener("load", () => {                   // a story opened by its address: once the pictures are in, the room is put back in its place
    const r = rooms.find(x => x.isOpen());
    if (r) (r.canvas ? r.el : $(".hung", r.el)).scrollIntoView({ block: "start" });
  });
}

/* ---------- a square of a row of time opens the whole picture its detail comes from ---------- */
let big = null;
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a.opens");
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !window.HTMLDialogElement) return;
  e.preventDefault();
  if (!big) {
    big = document.createElement("dialog");
    big.className = "big"; big.tabIndex = -1;
    document.body.append(big);
    big.addEventListener("click", x => { if (!x.target.closest(".say") || x.target.closest("button")) big.close(); });
    big.addEventListener("keydown", x => x.stopPropagation());          // Esc closes the picture, and nothing behind it
    const still = x => { if (!x.touches || x.touches.length < 2) x.preventDefault(); };
    big.addEventListener("wheel", still, { passive: false });            // the page behind does not move
    big.addEventListener("touchmove", still, { passive: false });
  }
  const see = document.createElement("div"), im = document.createElement("img"), say = document.createElement("div"), p = document.createElement("p"), back = document.createElement("button");
  see.className = "see"; say.className = "say";
  im.src = a.getAttribute("href"); im.alt = a.dataset.credit; im.width = a.dataset.w; im.height = a.dataset.h;
  p.textContent = a.dataset.credit + (a.dataset.note ? " " + a.dataset.note : "");
  say.append(p);
  if (a.dataset.story) {
    const s = document.createElement("a");
    s.href = a.dataset.story; s.textContent = "Read the story: " + a.dataset.tale;
    s.addEventListener("click", () => big.close());
    say.append(s);
  }
  back.type = "button"; back.textContent = "Step back"; say.append(back);
  const shut = document.createElement("button");       // a second click on the picture puts it back, like "Step back"
  shut.type = "button"; shut.className = "shut"; shut.setAttribute("aria-label", "Close the picture"); shut.append(im);
  see.append(shut); big.replaceChildren(see, say);
  big.style.setProperty("--wall", a.dataset.ground);
  big.setAttribute("aria-label", a.dataset.credit);
  big.showModal();
  big.focus({ preventScroll: true });
});

/* ---------- the small numbers: each opens its source ---------- */
let pop = null;
const shut = () => { if (pop) { pop.remove(); pop = null; } };
document.addEventListener("click", e => {
  const a = e.target.closest("a.ref");
  if (!a) { if (pop && !e.target.closest(".pop")) shut(); return; }
  const li = document.getElementById(a.hash.slice(1));
  if (!li) return;
  e.preventDefault();
  const again = pop && pop.from === a;
  shut();
  if (again) return;
  pop = document.createElement("div");
  pop.className = "pop"; pop.setAttribute("role", "note"); pop.from = a;
  pop.innerHTML = `<b>Source ${a.textContent}</b>${li.innerHTML}`;
  (a.closest("dialog[open]") || document.body).append(pop);      // over an open card, inside it: nothing outside a dialog can be seen or clicked
  const r = a.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  pop.style.left = clamp(r.left - 20, 12, innerWidth - w - 12) + "px";
  pop.style.top = (r.bottom + h + 14 > innerHeight ? Math.max(8, r.top - h - 8) : r.bottom + 8) + "px";
});
addEventListener("keydown", e => { if (e.key === "Escape") shut(); });
addEventListener("scroll", shut, { passive: true });
})();

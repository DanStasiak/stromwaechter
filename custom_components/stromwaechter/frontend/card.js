/* Stromwächter: the card for dashboards. The big part (texts, checks) comes from panel.js,
   and only when a dashboard really shows this card.
     type: custom:stromwaechter-card
     title: Electricity    # another heading
     compact: true         # one line, more only when something is wrong
     night: false          # hide the chart of the nights
     ai: false             # hide the AI
     language: de          # de or en; left out: as in the app */
const VER = new URL(import.meta.url).search, PANEL = `/stromwaechter_static/panel.js${VER}`;
let ready;
const load = () => (ready ||= import(PANEL).then(({ StromwaechterPanel, FAM, esc }) => {
  const CSS = `:host{display:block;min-height:0!important;background:none!important}:host .shell{container-type:inline-size;background:var(--surface);color:var(--ink);border-radius:var(--ha-card-border-radius,18px);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden}
.top{display:flex;align-items:center;gap:14px;background:var(--band);color:#F6FAF2;padding:12px 16px}.top .face{width:46px;height:62px;object-fit:contain;flex:none}.top>div{flex:1;min-width:0}.top button.nm{border:0;background:none;color:inherit;padding:0;text-align:left;font:800 22px/1.15 var(--display);overflow-wrap:anywhere}.top button.nm:hover{text-decoration:underline}.top p{margin:4px 0 0;font-size:14.7px;color:var(--soft)}.top :focus-visible{outline-color:var(--hi)}.top .fbad{flex:none}
.in2{padding:14px 16px 16px;display:grid;grid-template-columns:minmax(0,1fr);gap:16px}.in2 .vals{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}.in2 .val{padding:9px 12px}.in2 .val b{font-size:20px}.in2 h2{font-size:17.6px;margin:0 0 4px}.in2 .checks li{padding:8px 0}.box{padding:18px 16px;color:var(--muted)}@container(max-width:350px){.top button.nm{font-size:19px}.top .fbad{display:none}}`;
  class View extends StromwaechterPanel {
    constructor() { super(); this._bar.el.remove(); this._bar.el = document.createElement("div"); const s = document.createElement("style"); s.textContent = CSS; this.shadowRoot.querySelector("style").after(s); this.$("m").removeAttribute("role"); this._c = {}; }
    set config(c) { this._c = c; this._render(); }
    get de() { const l = this._c?.language; return l === "de" || l === "en" ? l === "de" : super.de; }
    connectedCallback() { this._clock = setInterval(() => this._render(), 30000); if (this._hass) this._connect(); }
    /* Wait a little before asking again, for example while Home Assistant starts. */
    _connect() { if (this._sub || this._wait) return; super._connect(); this._sub.then(() => { this._gone = false; }, () => { this._gone = true; this._wait = setTimeout(() => { this._wait = null; if (this.isConnected) this._connect(); }, 15000); this._render(); }); }
    _upd() {}
    _render() {
      const m = this.$("m"), s = this._s, put = (h) => { if (h === this._html) return; this._html = h; const act = this.shadowRoot.activeElement, key = act?.dataset?.a ? `[data-a="${act.dataset.a}"]${act.dataset.id ? `[data-id="${act.dataset.id.replace(/["\\]/g, "\\$&")}"]` : ""}` : ""; m.innerHTML = `<div class="shell">${h}</div>`; this._chart(); if (key) m.querySelector(key)?.focus({ preventScroll: true }); };
      if (this._gone && !s) return put(`<div class="box">${esc(this.t("c_gone"))}</div>`); if (!s) return;
      const c = this._c, night = s.settings.house && c.night !== false, keep = s.ai; if (c.ai === false) s.ai = false;
      const top = `<div class="top">${this.face(s.linked ? s.level : "neutral")}<div><button class="nm" data-a="open" title="${esc(this.t("c_open"))}">${esc(c.title || "Stromwächter")}</button><p aria-live="polite">${esc(this._say1())}</p></div>${s.linked && s.ready ? this._badge(s.level) : ""}</div>`, warns = s.warnings.length ? this._warns(s.warnings) : "";
      const body = !s.linked ? `<div class="box">${esc(this.t("empty"))}</div>` : c.compact ? (warns ? `<div class="in2">${warns}</div>` : "") : `<div class="in2">${warns}<div class="vals">${this._vals()}</div>${this._checks()}${night ? `<div>${this._night(130, true)}</div>` : ""}</div>`;
      s.ai = keep; put(top + body);
    }
  }
  if (!customElements.get("stromwaechter-card-view")) customElements.define("stromwaechter-card-view", View);
}));

class StromwaechterCard extends HTMLElement {
  setConfig(c) { this._c = c || {}; if (this._v) this._v.config = this._c; }
  set hass(h) { this._h = h; if (this._v) this._v.hass = h; }
  connectedCallback() {
    if (this._v) return;
    load().then(() => { if (this._v) return; const v = document.createElement("stromwaechter-card-view"); v.config = this._c || {}; if (this._h) v.hass = this._h; this._v = v; this.replaceChildren(v); })
      .catch(() => { ready = null; this.textContent = "Stromwächter"; });
  }
  getCardSize() { return this._c?.compact ? 2 : 9; }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
  static getStubConfig() { return {}; }
  static getConfigElement() { return document.createElement("stromwaechter-card-editor"); }
}

const ED = { compact: ["Small: one line", "Klein: eine Zeile"], title: ["Heading", "Überschrift"], night: ["Show the nights", "Nächte zeigen"], ai: ["Show the AI", "KI zeigen"], language: ["Language", "Sprache"] };
class StromwaechterCardEditor extends HTMLElement {
  setConfig(c) { this._c = c; this._draw(); }
  set hass(h) { this._h = h; this._draw(); }
  _draw() {
    if (!this._h || !this._c) return; const L = /^de/.test(this._h.language || "") ? 1 : 0; let f = this.firstChild;
    if (!f) { f = document.createElement("ha-form"); f.addEventListener("value-changed", (e) => { const v = { ...e.detail.value }; for (const k of ["title", "language"]) if (!v[k]) delete v[k]; for (const k of ["night", "ai"]) if (v[k] !== false) delete v[k]; if (!v.compact) delete v.compact; this._c = v; this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: v }, bubbles: true, composed: true })); }); this.append(f); }
    f.hass = this._h; f.computeLabel = (s) => ED[s.name]?.[L] || s.name; f.data = { night: true, ai: true, ...this._c };
    f.schema = [{ name: "title", selector: { text: {} } }, ...["compact", "night", "ai"].map((name) => ({ name, selector: { boolean: {} } })), { name: "language", selector: { select: { mode: "dropdown", options: [{ value: "en", label: "English" }, { value: "de", label: "Deutsch" }] } } }];
  }
}
/* Home Assistant replaces the list of elements while it starts. What was defined before is forgotten, so wait for it. */
(function offer(tries) {
  if (!customElements.get("home-assistant") && tries < 200) { setTimeout(offer, 50, tries + 1); return; }
  if (customElements.get("stromwaechter-card")) return;
  customElements.define("stromwaechter-card", StromwaechterCard); customElements.define("stromwaechter-card-editor", StromwaechterCardEditor);
})(0);
if (!(window.customCards || []).some((c) => c.type === "stromwaechter-card")) {
  (window.customCards ||= []).push({ type: "stromwaechter-card", name: "Stromwächter", description: "Solar system, battery, freezer and use at night: what works and what does not.", documentationURL: "https://github.com/DanStasiak/stromwaechter" });
}

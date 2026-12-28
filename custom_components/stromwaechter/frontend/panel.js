/* Stromwächter: the page. No build step, no libraries. */
/* family:start - the look and the bar that Blattwächter, Wasserwächter, Luftwächter, Spawächter and Stromwächter share.
   This block is the same in all of these apps, so that each one works alone. */
const FAM = (() => {
  const APPS = [["blattwaechter", "Blattwächter"], ["wasserwaechter", "Wasserwächter"], ["luftwaechter", "Luftwächter"], ["spawaechter", "Spawächter"], ["stromwaechter", "Stromwächter"]];
  const TX = {
    bar: ["The guardians", "Die Wächter"], help: ["Help", "Hilfe"], menu: ["Menu", "Menü"], lang: ["Language", "Sprache"],
    good: ["All is well", "Alles gut"], fair: ["Keep an eye on it", "Im Auge behalten"], poor: ["Needs you now", "Braucht dich jetzt"], unknown: ["No reading", "Kein Messwert"], neutral: ["Nothing to judge yet", "Noch nichts zu beurteilen"],
    own: ["Open in its own window", "In eigenem Fenster öffnen"], src: ["Source code", "Quellcode"], coffee: ["Buy me a coffee", "Spendier mir einen Kaffee"], paypal: ["Support via PayPal", "Mit PayPal unterstützen"],
    using: ["You are using {a}.", "Du nutzt {a}."], ai: ["Written by AI. It only advises and can be wrong.", "Von KI geschrieben. Sie rät nur und kann sich irren."],
    swapQ: ["Replace old dashboard cards with ours", "Alte Dashboard-Karten durch unsere ersetzen"],
    swap: [["Go through the page card by card and ask: do I read a value here, press a button, or change a setting? A card nobody uses can go.", "See who knows it already: plants belong to Blattwächter, watering to Wasserwächter, air to Luftwächter, the hot tub to Spawächter, solar system, battery and use at night to Stromwächter. Cameras or heating stay as they are.", "Give each card one of four marks. Replace: ours shows the same and does the same. Move in: a single sensor that can join a zone or a planting under more sensors. Remove: it is dead or stands on another page too. Keep: everything else.", "One panel for each thing you look after. A plant gets the card of Blattwächter with the tabs Plant, Water and Air. A garden with several zones gets the panel of Wasserwächter, a room the card of Luftwächter, a hot tub the card of Spawächter.", "Check the buttons before you replace anything. If the old card can do something that ours cannot, keep it.", "Look behind the buttons. Open the automation and see which sensor it reads. Now and then one measures one bed and waters another.", "Make a copy: open the dashboard, tap the pencil, then the three dots and the raw configuration editor, and save the text.", "Put our card next to the old one and use both for a few days. Then hide the old card under Visibility in its settings, and delete it only when nobody misses it."], ["Geh die Seite Karte für Karte durch und frag dich: Lese ich hier einen Wert, drücke ich einen Knopf oder ändere ich eine Einstellung? Was niemand nutzt, kann weg.", "Schau, wer es schon kann: Pflanzen gehören zu Blattwächter, Gießen zu Wasserwächter, Luft zu Luftwächter, der Whirlpool zu Spawächter, Solaranlage, Batterie und Nachtverbrauch zu Stromwächter. Kameras oder Heizung bleiben, wie sie sind.", "Gib jeder Karte eine von vier Marken. Ersetzen: Unsere zeigt dasselbe und kann dasselbe. Einziehen: ein einzelner Sensor, der bei einer Zone oder Pflanzung unter weitere Sensoren passt. Entfernen: Er ist tot oder steht schon auf einer anderen Seite. Behalten: alles andere.", "Ein Panel für jedes Ding, um das du dich kümmerst. Eine Pflanze bekommt die Karte von Blattwächter mit den Reitern Pflanze, Wasser und Luft. Ein Garten mit mehreren Zonen bekommt das Panel von Wasserwächter, ein Raum die Karte von Luftwächter, ein Whirlpool die Karte von Spawächter.", "Prüfe die Knöpfe, bevor du etwas ersetzt. Kann die alte Karte etwas, das unsere nicht kann, dann behalte sie.", "Schau hinter die Knöpfe. Öffne die Automation und sieh nach, welchen Sensor sie liest. Manchmal misst eine in einem Beet und gießt ein anderes.", "Mach eine Kopie: Dashboard öffnen, auf den Stift tippen, dann auf die drei Punkte und den Raw-Konfigurationseditor, und den Text speichern.", "Leg unsere Karte neben die alte und nutze ein paar Tage beide. Blende die alte dann in ihren Einstellungen unter Sichtbarkeit aus, und lösche sie erst, wenn sie niemand vermisst."]],
    howQ: ["Switch between the guardians", "Zwischen den Wächtern wechseln"],
    how: [["The bar at the top shows every guardian that is installed. Tap one to open it.", "The small faces show how things stand there. An orange or red dot means: have a look.", "The language you pick in the bar counts for all guardians in this browser. Light and dark follow Home Assistant."], ["Die Leiste oben zeigt jeden Wächter, der installiert ist. Tippe auf einen, um ihn zu öffnen.", "Die kleinen Gesichter zeigen, wie es dort steht. Ein oranger oder roter Punkt heißt: Schau mal nach.", "Die Sprache, die du in der Leiste wählst, gilt für alle Wächter in diesem Browser. Hell und dunkel folgt Home Assistant."]],
  };
  const REPO = { blattwaechter: "blattwaechter", wasserwaechter: "wasserwaechter", luftwaechter: "luftwaechter-ha", spawaechter: "spawaechter", stromwaechter: "stromwaechter" };
  const RANK = { neutral: 0, unknown: 0, good: 1, fair: 2, poor: 3 };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } };
  /* One language for all guardians: the choice in the bar, else the old choice of this app, else Home Assistant. */
  const lang = (hass, old) => { for (const v of [get("waechter-lang"), old && get(old)]) if (v === "de" || v === "en") return v; return /^de/.test(hass?.language || "") ? "de" : "en"; };
  const tx = (k, l) => TX[k][l === "de" ? 1 : 0];
  const own = () => new URLSearchParams(location.search).has("window");
  const face = (app, lv) => `/${app}_static/mascot/${RANK[lv] == null ? "unknown" : lv}.svg`;
  /* How things stand in each app, from the entities described in docs/FAMILY.md. */
  function levels(states) {
    const out = {}, up = (a, v) => { if (!(a in out) || RANK[v] > RANK[out[a]]) out[a] = v; };
    for (const s of Object.values(states || {})) {
      const a = s.attributes; if (!a) continue;
      if (a.guardian === "wasserwaechter") up("wasserwaechter", RANK[a.level] ? a.level : "good");
      else if (a.guardian === "spawaechter" || a.guardian === "stromwaechter") up(a.guardian, a.level in RANK ? a.level : "good");
      else if (a.guardian === "luftwaechter") up("luftwaechter", RANK[s.state] ? s.state : "unknown");
      else if (a.guardian === "blattwaechter") up("blattwaechter", s.state === "on" ? ((a.reasons || []).some((r) => r === "health_poor" || r === "soil_dry") ? "poor" : "fair") : "good");
      else if (a.planting && "judged_on" in a && RANK[s.state]) up("blattwaechter", s.state);
    }
    return out;
  }
  function open(path) { history.pushState(null, "", path); window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } })); }
  /* Home Assistant scrolls the window; in its own window the page scrolls itself. */
  function top(host, smooth) { const o = { top: 0, behavior: smooth ? "smooth" : "auto" }; host.scrollTo(o); window.scrollTo(o); }
  function fonts(app) {
    if (typeof FontFace === "undefined" || !document.fonts || document.fonts.waechter) return; document.fonts.waechter = true;
    const L = "U+0000-00FF, U+2000-206F, U+20AC, U+2080-2089, U+2122", X = "U+0100-02BA, U+1E00-1EFF";
    for (const [n, f, w] of [["Figtree", "figtree", "300 900"], ["Gabarito", "gabarito", "400 900"]])
      for (const [p, r] of [["latin", L], ["latin-ext", X]]) document.fonts.add(new FontFace(n, `url(/${app}_static/fonts/${f}-${p}.woff2) format("woff2")`, { weight: w, unicodeRange: r, display: "swap" }));
  }
  /* The bar. opt: help(), lang(v), old (key of the old language choice). It redraws itself only when something changed. */
  class Bar {
    constructor(host, app, opt) {
      this.host = host; this.app = app; this.opt = opt; this.at = 0; fonts(app);
      this.el = document.createElement("header"); this.el.className = "fam";
      host.shadowRoot.addEventListener("click", (e) => { if (e.target.closest?.("[data-foot]")) opt.help(); });
      this.el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-f]"); if (!b) return; const f = b.dataset.f;
        if (f === "menu") host.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }));
        else if (f === "help") opt.help();
        else if (f === "lang") { set("waechter-lang", b.dataset.v); opt.lang(b.dataset.v); this.draw(true); }
        else if (f === "go" && !(e.ctrlKey || e.metaKey || e.shiftKey || e.button)) { e.preventDefault(); if (b.dataset.v !== app) open(b.getAttribute("href")); else top(host, true); }
      });
    }
    set hass(h) { this._hass = h; this.host.dataset.app = this.app; this.host.classList.toggle("dark", Boolean(h.themes?.darkMode)); if (Date.now() - this.at > 2000) this.draw(); }
    level(v) { if (this.mine !== v) { this.mine = v; this.draw(); } }
    draw(force) {
      const h = this._hass; if (!h) return; this.at = Date.now();
      const l = lang(h, this.opt.old), lv = levels(h.states); if (this.mine) lv[this.app] = this.mine;
      const on = APPS.filter(([a]) => a === this.app || h.panels?.[a]), key = JSON.stringify([l, lv, on.map((x) => x[0]), own()]);
      if (!force && key === this.key) return; this.key = key; this.host.lang = l;
      this.el.innerHTML = `<div class="fin">${own() ? "" : `<button class="fb fmenu" id="side" data-f="menu" aria-label="${esc(tx("menu", l))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>`}
        <nav class="${on.length > 3 ? "many" : ""}" aria-label="${esc(tx("bar", l))}">${on.map(([a, n]) => { const v = lv[a] || "neutral"; return `<a href="/${a}${own() ? "?window" : ""}" data-f="go" data-v="${a}" class="lv-${v}" ${a === this.app ? 'aria-current="page"' : ""} aria-label="${n}: ${esc(tx(v, l))}" title="${n}: ${esc(tx(v, l))}"><span class="ff"><img src="${face(a, v)}" alt="" width="28" height="38"></span><span class="fn">${n}</span></a>`; }).join("")}</nav>
        <div class="fseg" role="group" aria-label="${esc(tx("lang", l))}">${["en", "de"].map((v) => `<button data-f="lang" data-v="${v}" lang="${v}" aria-pressed="${v === l}" aria-label="${v === "en" ? "English" : "Deutsch"}">${v.toUpperCase()}</button>`).join("")}</div>
        <button class="fb" id="help" data-f="help" aria-label="${esc(tx("help", l))}" title="${esc(tx("help", l))}">?</button></div>`;
    }
  }
  const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
  /* The same last line on every page. */
  const foot = (app, l, version, extra = "") => `<footer class="ffoot">${extra}<button class="linkb" data-foot="help">${esc(tx("help", l))}</button>${link("https://github.com/DanStasiak/" + REPO[app], tx("src", l))}${link("https://buymeacoffee.com/dstasiak", tx("coffee", l))}${link("https://paypal.biz/DanStasiak", tx("paypal", l))}<span>${APPS.find((x) => x[0] === app)[1]} ${esc(version || "")}</span></footer>`;
  /* Colours: one recipe, one colour per guardian. The action colour and the status colours are the same everywhere. */
  const tokens = `:host{--display:"Gabarito","Avenir Next","Segoe UI",sans-serif;--body:"Figtree","Segoe UI",system-ui,sans-serif;--act:#BF3F0B;--actink:#fff;--good:#3B7A1C;--fair:#D99400;--poor:#D03B3B;--unk:#7A8594;--fairt:#985700;--poort:#B5302F;--goodt:#3B7A1C;--bg:#fff;--surface:#fff;--lift:0 1px 2px rgba(16,30,40,.06),0 10px 28px -12px rgba(16,30,40,.22)}
:host(.dark){--act:#FF9C66;--actink:#10281B;--good:#7DBB45;--fair:#E0A93B;--poor:#E06060;--unk:#8C97A4;--fairt:#F0B45A;--poort:#F08C86;--goodt:#A9DB62;--lift:0 1px 2px rgba(0,0,0,.3),0 12px 30px -14px rgba(0,0,0,.7);color-scheme:dark}
:host([data-app=blattwaechter]){--band:#0F3D27;--hi:#D4F07A;--soft:#BCD3BF;--tint:#EFF6DF;--line:#D5E1C6;--ink:#10281B;--muted:#526659}
:host([data-app=wasserwaechter]){--band:#0E3B5E;--hi:#9BDCFF;--soft:#B9D2E4;--tint:#E8F2FA;--line:#CBDDEA;--ink:#0F2535;--muted:#4F6475;--main:#1F87C9}
:host([data-app=luftwaechter]){--band:#38346B;--hi:#D9D0FF;--soft:#C8C5E6;--tint:#F0EEFB;--line:#D9D5EE;--ink:#1E1B3A;--muted:#5B5779;--main:#6250D6}
:host([data-app=spawaechter]){--band:#5A2145;--hi:#FFC7DC;--soft:#E8C6D6;--tint:#FBEEF4;--line:#EBD3DF;--ink:#2E1022;--muted:#735566;--main:#B93A78}
:host([data-app=stromwaechter]){--band:#4B3608;--hi:#FFD95A;--soft:#E3D3A6;--tint:#FBF3DC;--line:#E8DBB4;--ink:#2A1E04;--muted:#6B5B33;--main:#A66F00}
:host(.dark[data-app=blattwaechter]){--band:#0F3423;--bg:#0A1810;--surface:#11251A;--ink:#EAF4E3;--muted:#A3B8A7;--line:#2A4733;--tint:#1A3525}
:host(.dark[data-app=wasserwaechter]){--band:#0D3250;--bg:#081520;--surface:#0F2333;--ink:#E5F0F8;--muted:#9FB6C7;--line:#27455C;--tint:#183449;--main:#4BA9E6}
:host(.dark[data-app=luftwaechter]){--band:#2C2958;--bg:#100F1F;--surface:#1A1931;--ink:#ECEAF8;--muted:#ABA7C9;--line:#3B3862;--tint:#29264C;--main:#9A8DF0}
:host(.dark[data-app=spawaechter]){--band:#47193A;--bg:#190A13;--surface:#28121F;--ink:#F8E9F1;--muted:#C2A1B3;--line:#523044;--tint:#3A1C2E;--main:#E57BAE}
:host(.dark[data-app=stromwaechter]){--band:#3D2C07;--bg:#161005;--surface:#241B0A;--ink:#F8F0DA;--muted:#BFB08A;--line:#4D3E1C;--tint:#352910;--main:#F2BE3A}
.fam{position:sticky;top:env(safe-area-inset-top,0px);z-index:8;background:var(--band);color:#F6FAF2;font:500 16px/1.3 var(--body);padding:6px max(20px,env(safe-area-inset-right,0px)) 6px max(20px,env(safe-area-inset-left,0px));margin:0;display:block}
.fam,.fam *{box-sizing:border-box}.fam::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:env(safe-area-inset-top,0px);background:var(--band)}:host(.own) .fam{top:0;padding-top:calc(env(safe-area-inset-top,0px) + 6px)}:host(.own) .fam::before{display:none}
.fam .fin{max-width:1180px;margin:0 auto;display:flex;align-items:center;gap:8px}.fam nav{display:flex;gap:4px;flex:1;min-width:0}
.fam a{display:flex;align-items:center;gap:8px;min-height:46px;padding:3px 14px 3px 8px;border-radius:14px;color:inherit;text-decoration:none;font:700 16px var(--display)}.fam a:hover{background:rgba(255,255,255,.08)}.fam a[aria-current]{background:rgba(255,255,255,.17)}
.fam .ff{position:relative;display:block;width:28px;height:38px;flex:none}.fam .ff img{width:28px;height:38px;object-fit:contain;display:block}.fam .lv-fair .ff::after,.fam .lv-poor .ff::after{content:"";position:absolute;right:-4px;top:0;width:10px;height:10px;border-radius:50%;border:2px solid var(--band);background:#F2B233}.fam .lv-poor .ff::after{background:#FF6B5E}
.fam button{font:700 14.7px var(--display);color:inherit;border:0;cursor:pointer;background:none}.fam .fb{width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.15);font-size:16.8px;flex:none;padding:0;display:grid;place-items:center}.fam .fb svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}.fam .fmenu{display:none;background:none}:host(.narrow) .fam .fmenu{display:grid}
.fam .fseg{display:flex;border-radius:22px;background:rgba(255,255,255,.12);padding:3px;flex:none}.fam .fseg button{min-width:38px;min-height:38px;border-radius:19px;padding:0 8px}.fam .fseg [aria-pressed=true]{background:var(--hi);color:#10281B}
.fam :focus-visible{outline:3px solid var(--hi);outline-offset:2px}
@media(max-width:700px){.fam{padding-inline:max(8px,env(safe-area-inset-left,0px)) max(8px,env(safe-area-inset-right,0px))}.fam .fin{gap:3px}.fam a{padding-inline:6px;gap:6px;font-size:15px}.fam .fb{width:40px;height:44px;border-radius:22px}.fam a:not([aria-current]) .fn{display:none}.fam nav{gap:2px}.fam .fseg button{min-width:40px}.fam .fseg [aria-pressed=true]{display:none}}
@media(max-width:384px){.fam .fn{display:none}}@media(max-width:460px){.fam nav.many .fn{display:none}}
@media print{.fam{display:none}}`;
  /* Header, cards, buttons, windows: the parts Wasserwächter and Luftwächter draw in the style of Blattwächter. */
  const parts = `:host{display:block;min-height:calc(100vh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));min-height:calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));background:var(--bg);color:var(--ink);font:16px/1.5 var(--body);--primary-background-color:var(--bg);--primary-text-color:var(--ink);--card-background-color:var(--surface);--secondary-background-color:var(--tint);--divider-color:var(--line);--primary-color:var(--main)}
:host(.own){position:fixed;inset:0;z-index:9;overflow:auto}*{box-sizing:border-box}[hidden]{display:none!important}button,input,select{font:inherit;color:inherit}button{cursor:pointer}:focus-visible{outline:3px solid var(--main);outline-offset:3px}.band :focus-visible{outline-color:var(--hi)}
.band{background:var(--band);color:#F6FAF2;padding:18px max(20px,env(safe-area-inset-right,0px)) 26px max(20px,env(safe-area-inset-left,0px))}.bin{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:16px 20px}.band .face{width:84px;height:110px;flex:none;object-fit:contain;filter:drop-shadow(0 6px 14px rgba(0,0,0,.35))}.band .ti{flex:1 1 260px;min-width:0}
.band h1{font:800 clamp(32px,5vw,49.6px)/1 var(--display);margin:0;overflow-wrap:anywhere}.band .tagl{font-size:17.6px;font-weight:500;color:var(--hi);margin:6px 0 0}.band .sub{font-size:14.7px;color:var(--soft);margin:5px 0 0}.band.slim .face{width:62px;height:82px}.band.slim h1{font-size:clamp(25.6px,4vw,36.8px)}
.tally{display:flex;flex-wrap:wrap;gap:8px;margin:0}.tally div{background:rgba(255,255,255,.1);border-radius:14px;padding:10px 16px;min-width:104px}.tally dt{font-size:13.1px;color:var(--soft)}.tally dd{margin:0;font:800 27.2px/1.1 var(--display);font-variant-numeric:tabular-nums;text-align:left}.tally dd small{font:600 13.6px var(--body);margin-left:4px;opacity:.85}.tally div{display:flex;flex-direction:column-reverse;justify-content:flex-end}
.wrap{max-width:1220px;margin:0 auto;padding:22px max(20px,env(safe-area-inset-right,0px)) 48px max(20px,env(safe-area-inset-left,0px))}
.wrap h2,.wrap h3,.dlg h2,.dlg h3,dialog h2,dialog h3{font-family:var(--display);font-weight:700;color:var(--ink);opacity:1}
.fbtn{border:0;border-radius:999px;min-height:44px;padding:8px 20px;font-weight:700;display:inline-flex;align-items:center;gap:8px;background:none;color:var(--act);box-shadow:inset 0 0 0 1.5px var(--act);white-space:nowrap}
.fupd{background:var(--band);padding:0 20px}.fupd:empty{display:none}.fupd>*{max-width:1180px;margin:0 auto}.ubar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;background:var(--hi);color:#10281B;border-radius:14px;padding:10px 16px;font-weight:600}.ubar a{color:inherit}.ubar button{border:0;border-radius:999px;min-height:40px;padding:6px 18px;background:#10281B;color:#fff;font-weight:700;margin-left:auto}
.ffoot{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;border-top:1px solid var(--line);margin-top:28px;padding-top:16px;font-size:14.4px;color:var(--muted)}.ffoot a{color:inherit}.linkb{border:0;background:none;padding:0;min-height:36px;color:var(--act);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.sico{width:1.15em;height:1.15em;vertical-align:-.2em;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}.sico.good{color:var(--goodt)}.sico.fair{color:var(--fairt)}.sico.poor{color:var(--poort)}
.tagl .fbad{margin-right:8px;vertical-align:2px}.fbad{display:inline-block;border-radius:999px;padding:3px 12px;font-size:13.1px;font-weight:700;color:#fff;white-space:nowrap}.fbad.b-good{background:#2F6E1B}.fbad.b-fair{background:#8F5600}.fbad.b-poor{background:#B5302F}.fbad.b-unknown,.fbad.b-neutral{background:#5E6A75}
@media(max-width:640px){.band{padding-top:12px;padding-bottom:20px}.bin{align-items:flex-start;gap:14px 16px}.band .face{width:64px;height:84px}.band.slim .face{width:52px;height:68px}.band h1{font-size:32px}.band .ti{flex-basis:200px}.tally{width:100%}.tally div{flex:1 1 0;min-width:0;padding:9px 11px}.tally dd{font-size:22.4px}.wrap,.band{padding-left:16px;padding-right:16px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
  const I = (d, c = "") => `<svg class="sico ${c}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const icon = {
    good: I('<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16 9.8"/>', "good"), fair: I('<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.5M12 17.3v.1"/>', "fair"), poor: I('<path d="M8.2 3h7.6L21 8.2v7.6L15.8 21H8.2L3 15.8V8.2z"/><path d="M12 7.5v5.2M12 16.3v.1"/>', "poor"), unknown: I('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.6c-.7.3-1 .8-1 1.6M12 16.6v.1"/>'),
    bell: I('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>'), window: I('<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M12 3v18M4 12h16"/>'), lock: I('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), clock: I('<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M9.5 2.5h5"/>'), drop: I('<path d="M12 3c4 5 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2-6 6-11z"/>'), leaf: I('<path d="M5 19C4 10 10 5 20 4c0 10-5 16-13 14M5 21c1-5 4-8 8-10"/>'),
  };
  /* A plant in its growth stage, drawn on 120 x 80 with the soil at the bottom. */
  const STAGES = { seedling: ["Seedling", "Keimling"], young: ["Young plant", "Jungpflanze"], stretch: ["Stretching", "Streckung"], flower: ["Flowering", "Blüte"], bud: ["Buds, fruit", "Knospen, Früchte"], ripe: ["Ready to harvest", "Erntereif"] };
  function plant(stage) {
    const G = "#6DB33F", D = "#4E8F2B", s = STAGES[stage] ? stage : "young";
    const leaf = (x, y, dx, dy, w, c = G) => { const mx = x + dx * .5, my = y + dy * .5, n = Math.hypot(dx, dy) || 1, ox = (-dy / n) * w, oy = (dx / n) * w; return `<path d="M${x} ${y}Q${(mx + ox).toFixed(1)} ${(my + oy).toFixed(1)} ${x + dx} ${y + dy}Q${(mx - ox).toFixed(1)} ${(my - oy).toFixed(1)} ${x} ${y}z" fill="${c}" stroke="${D}" stroke-width="1"/>`; };
    const pair = (y, l, up, w, c) => leaf(60, y, -l, -up, w, c) + leaf(60, y, l, -up, w, c), stem = (y, w) => `<path d="M60 80Q58 ${(80 + y) / 2} 60 ${y}" stroke="${D}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    const twig = (y, x, t) => `<path d="M60 ${y}Q${(60 + x) / 2} ${y - 3} ${x} ${t}" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    const bloom = (x, y, r) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - r}" rx="${r * .62}" ry="${r * .9}" fill="#fff" stroke="#E3A9C4" stroke-width=".7" transform="rotate(${a} ${x} ${y})"/>`).join("") + `<circle cx="${x}" cy="${y}" r="${r * .55}" fill="#F2B233"/>`;
    const bud = (x, y, r, a, b) => `<path d="M${x} ${y - r * 1.5}C${x + r * 1.25} ${y - r * .7} ${x + r} ${y + r} ${x} ${y + r}C${x - r} ${y + r} ${x - r * 1.25} ${y - r * .7} ${x} ${y - r * 1.5}z" fill="${a}" stroke="${b}" stroke-width="1"/><path d="M${x - r * .7} ${y}Q${x} ${y + r * .55} ${x + r * .7} ${y}M${x - r * .55} ${y - r * .55}Q${x} ${y} ${x + r * .55} ${y - r * .55}" stroke="${b}" stroke-width=".8" fill="none"/>`;
    const body = pair(66, 27, 3, 8) + pair(52, 29, 9, 9) + pair(37, 23, 9, 8) + twig(58, 36, 40) + twig(58, 84, 40), tips = [[60, 15, 1], [36, 36, .8], [84, 36, .8], [45, 25, .7], [75, 25, .7]];
    const all = {
      seedling: () => stem(60, 2.4) + pair(61, 13, 5, 6, "#8CCB4E") + leaf(60, 60, -5, -9, 3.4) + leaf(60, 60, 5, -9, 3.4),
      young: () => stem(38, 3) + pair(66, 20, 5, 7) + pair(53, 21, 9, 7.5) + leaf(60, 40, -10, -14, 5) + leaf(60, 40, 10, -14, 5) + leaf(60, 40, 0, -17, 5),
      stretch: () => stem(14, 3) + pair(68, 20, 5, 6) + pair(53, 23, 9, 6) + pair(38, 20, 10, 5.5) + pair(25, 14, 9, 4.5) + leaf(60, 16, 0, -14, 4),
      flower: () => stem(20, 3.2) + body + tips.map(([x, y, k]) => bloom(x, y, 5.2 * k)).join(""),
      bud: () => stem(20, 3.4) + body + tips.map(([x, y, k]) => bud(x, y, 7 * k, "#A9CF5B", "#5E8F2C")).join(""),
      ripe: () => stem(20, 3.6) + pair(66, 27, 0, 8, "#A8BE45") + pair(52, 29, 7, 9) + pair(37, 23, 8, 8) + twig(58, 36, 40) + twig(58, 84, 40) + tips.map(([x, y, k]) => bud(x, y, 9.4 * k, "#E98A3A", "#A9501B")).join("") + '<path d="M100 12v9M95.500 16.500h9M18 22v7M14.500 25.500h7" stroke="#F2B233" stroke-width="1.8" stroke-linecap="round"/>',
    };
    return `<g>${all[s]()}</g>`;
  }
  /* All stages in a row; the one the plant is in stands out. */
  function strip(stage, l) {
    const ks = Object.keys(STAGES), at = ks.indexOf(stage); if (at < 0) return ""; const n = (k) => STAGES[k][l === "de" ? 1 : 0];
    return `<div role="img" aria-label="${esc(n(stage))} (${at + 1}/${ks.length})" style="text-align:center"><div style="display:flex;align-items:flex-end;gap:2px">${ks.map((k, i) => `<div style="flex:${i === at ? 2.1 : 1} 1 0;min-width:0;${i === at ? "" : `opacity:${i < at ? .75 : .32};`}${i > at ? "filter:grayscale(.8);" : ""}"><svg viewBox="14 0 92 82" style="display:block;width:100%;max-height:120px" aria-hidden="true">${plant(k)}<path d="M20 81h80" stroke="#8A5A3C" stroke-width="3" stroke-linecap="round"/></svg></div>`).join("")}</div><div style="display:flex;gap:4px;margin-top:7px">${ks.map((k, i) => `<i style="flex:${i === at ? 2.1 : 1};height:5px;border-radius:3px;background:${i <= at ? "var(--good,#5C9C31)" : "var(--line,#D5E1C6)"};opacity:${i < at ? .5 : 1}"></i>`).join("")}</div><b style="display:block;margin-top:7px;font:700 17px var(--display,inherit)">${esc(n(stage))}</b></div>`;
  }
  return { STAGES, plant, strip, Bar, lang, levels, open, top, own, face, foot, tokens, parts, icon, tx, esc, set, TX, rank: RANK };
})();
/* family:end */

const numOf = (i) => { const t = i.value.replace(/\s/g, "").replace(",", "."); return t === "" ? null : /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN; };
const T = {
  ...Object.fromEntries(["good", "fair", "poor", "unknown"].map((k) => [k, FAM.TX[k]])), using: FAM.TX.using, own: FAM.TX.own, help: FAM.TX.help, coffee: FAM.TX.coffee, paypal: FAM.TX.paypal,
  tagl: ["Notices when electricity is lost without anybody seeing it", "Merkt, wenn unbemerkt Strom verloren geht"],
  sub_good: ["Your electricity is fine.", "Mit deinem Strom ist alles in Ordnung."], sub_fair: ["One look is worth it.", "Ein Blick lohnt sich."], sub_poor: ["Something stands still. Have a look today.", "Etwas steht still. Sieh heute nach."], sub_unknown: ["Nothing to watch yet.", "Noch nichts zu bewachen."], sub_wait: ["I am reading your history.", "Ich lese deine Aufzeichnungen."],
  empty: ["Which sensors do you have?", "Welche Sensoren hast du?"], emptyText: ["Solar system, battery, whole house or a freezer: one of them is enough to begin with. I read what Home Assistant has recorded so far and show at once what I would have noticed. I never switch anything.", "Solaranlage, Batterie, ganzes Haus oder ein Gefrierschrank: Eines davon reicht für den Anfang. Ich lese, was Home Assistant bisher aufgezeichnet hat, und zeige sofort, was ich bemerkt hätte. Ich schalte nie etwas."], emptyRead: ["An administrator can choose the sensors here.", "Ein Administrator kann hier die Sensoren auswählen."],
  setup: ["Choose sensors", "Sensoren auswählen"], sensors: ["Sensors and price", "Sensoren und Preis"], msgT: ["Messages", "Nachrichten"], save: ["Save", "Speichern"], cancel: ["Cancel", "Abbrechen"], close: ["Close", "Schließen"],
  donow: ["Do now", "Jetzt tun"], watchT: ["What I watch", "Worauf ich achte"], nowT: ["Right now", "Gerade eben"], nightT: ["Use at night", "Verbrauch in der Nacht"], pastT: ["What I found in your history", "Was ich in deinen Aufzeichnungen fand"],
  k_battery: ["Battery", "Batterie"], k_solar_part: ["Solar parts", "Teile der Solaranlage"], k_no_solar: ["Solar power", "Solarstrom"], k_night: ["Night", "Nacht"], k_silent: ["Sensors", "Sensoren"],
  b_ok: ["Yesterday it took in {a} and gave back {b}.", "Gestern nahm sie {a} auf und gab {b} zurück."], b_wait: ["No reading from yesterday.", "Kein Wert von gestern."],
  p_ok: ["They work together as usual.", "Sie arbeiten zusammen wie sonst."], p_off: ["{a} is at {b} % of what I expect. I warn below 80 %.", "{a} liegt bei {b} % des Erwarteten. Unter 80 % warne ich."], p_dark: ["Too little sun to compare them now. I go on when the days are brighter.", "Gerade zu wenig Sonne zum Vergleichen. Ich mache weiter, wenn die Tage heller sind."],
  s_ok: ["{a} yesterday.", "Gestern {a}."], s_none: ["Nothing yesterday. Snow can do that.", "Gestern nichts. Schnee kann der Grund sein."],
  n_ok: ["{a} in the quietest hour, usual is {b}.", "{a} in der ruhigsten Stunde, üblich sind {b}."], n_learn: ["I need ten nights to know what is usual.", "Ich brauche zehn Nächte, um zu wissen, was üblich ist."],
  d_run: ["Runs right now, {a}.", "Läuft gerade, {a}."], d_last: ["Last ran {a}.", "Lief zuletzt {a}."], d_none: ["No reading right now.", "Gerade kein Wert."],
  v_solar: ["Solar", "Solar"], v_house: ["House", "Haus"], v_battery: ["Battery", "Batterie"], v_grid: ["Grid", "Netz"], charging: ["charging, {a}", "lädt, {a}"], giving: ["giving, {a}", "gibt ab, {a}"], still: ["resting, {a}", "ruht, {a}"], buying: ["you buy", "du kaufst"], selling: ["you sell", "du verkaufst"], even: ["nothing in or out", "nichts rein oder raus"],
  invT: ["Your inverter", "Dein Wechselrichter"], invL: ["Phase", "Phase"], allR: ["All {a} readings", "Alle {a} Werte"], g_power: ["Power", "Leistung"], g_voltage: ["Voltage", "Spannung"], g_current: ["Current", "Stromstärke"], g_energy: ["Energy", "Energie"], g_other: ["More", "Weiteres"],
  nightN: ["What runs around the clock shows in the quietest hour between 1 and 5.", "Was rund um die Uhr läuft, zeigt sich in der ruhigsten Stunde zwischen 1 und 5 Uhr."], nightY: ["{a} around the clock costs up to {b} a year, less if your own solar power covers part of it.", "{a} rund um die Uhr kosten bis zu {b} im Jahr, weniger, wenn dein Solarstrom einen Teil deckt."], nightK: ["{a} around the clock is about {b} kWh a year.", "{a} rund um die Uhr sind etwa {b} kWh im Jahr."], who: ["What draws power at night?", "Was zieht nachts Strom?"], whoB: ["Looking …", "Ich sehe nach …"], whoN: ["Only what has a meter of its own. Do not add them up: a plug and the circuit behind it can show the same power twice.", "Nur was einen eigenen Zähler hat. Zähle sie nicht zusammen: Eine Steckdose und ihr Stromkreis können denselben Strom zweimal zeigen."], whoE: ["No device with a meter of its own draws power at night.", "Kein Gerät mit eigenem Zähler zieht nachts Strom."], more: ["{a} more than before", "{a} mehr als vorher"], less: ["{a} less than before", "{a} weniger als vorher"], usual: ["usual", "üblich"],
  since: ["I read back to {a}.", "Ich habe bis {a} zurückgelesen."], none: ["Nothing. No warning would have come in all that time.", "Nichts. In all der Zeit wäre keine Warnung gekommen."], noPast: ["No history yet. From now on I collect it.", "Noch keine Aufzeichnungen. Ab jetzt sammle ich sie."], note: ["Noted", "Zur Kenntnis genommen"], unnote: ["Show again", "Wieder anzeigen"], noteAll: ["Note all", "Alle zur Kenntnis nehmen"], noNews: ["Nothing new.", "Nichts Neues."], hist: ["History ({a})", "Verlauf ({a})"], told: ["I would have told you on {a}.", "Am {a} hätte ich dir Bescheid gesagt."], lasted: ["{a} days", "{a} Tage"], day1: ["1 day", "1 Tag"], hours: ["{a} hours", "{a} Stunden"], usedTo: ["After four weeks I took it as the new normal.", "Nach vier Wochen hielt ich es für den neuen Normalzustand."], usedPart: ["After two months I stopped comparing.", "Nach zwei Monaten verglich ich nicht weiter."],
  explain: ["Explain with AI", "Mit KI erklären"], again: ["Ask again", "Noch einmal fragen"], busy: ["The AI is thinking …", "Die KI denkt nach …"], aiBy: FAM.TX.ai, first: ["Look at this first", "Sieh dir das zuerst an"], letter: ["Message to the installer", "Nachricht an den Installateur"], copy: ["Copy", "Kopieren"], copied: ["Copied", "Kopiert"], aiAt: ["Asked {a}.", "Gefragt {a}."],
  known: ["I know about it", "Weiß ich schon"], unknow: ["Warn me again", "Wieder warnen"], knownT: ["You know about this", "Das weißt du schon"],
  h_battery_flip: ["The battery sensor seems to count the other way round: its level falls while it seems to charge.", "Der Batteriesensor zählt wohl andersherum: Der Füllstand sinkt, während sie zu laden scheint."], h_grid_flip: ["The grid sensor seems to count the other way round: you seem to sell at night and to buy at noon.", "Der Netzsensor zählt wohl andersherum: Du scheinst nachts zu verkaufen und mittags zu kaufen."], flip: ["Turn it round", "Umdrehen"], noHist: ["No history in Home Assistant yet: {a}. A check needs sensors in watts or percent that record statistics.", "Noch keine Aufzeichnung in Home Assistant: {a}. Eine Prüfung braucht Sensoren in Watt oder Prozent, die Statistiken schreiben."],
  f_night_watts: ["At night this much more counts", "Nachts zählt so viel mehr"], h_night_watts: ["100 W is a good start, more for a house with a heat pump. It must also be a third above usual.", "100 W ist ein guter Anfang, mehr für ein Haus mit Wärmepumpe. Es muss auch ein Drittel über dem Üblichen liegen."], f_summary: ["Once a month: what the house used, with the year before", "Einmal im Monat: was das Haus brauchte, mit dem Jahr davor"],
  monthT: ["Your months", "Deine Monate"], m_this: ["This month so far", "Dieser Monat bisher"], m_last: ["Last month", "Letzter Monat"], m_house: ["The house used", "Das Haus brauchte"], m_solar: ["The sun gave", "Die Sonne gab"], m_bought: ["Bought", "Gekauft"], m_sold: ["Sold", "Verkauft"], m_own: ["Your own power", "Dein eigener Strom"], m_before: ["a year earlier {a}", "im Jahr davor {a}"], m_note: ["{a} to {b}.", "{a} bis {b}."], m_same: ["The year before counts the same days.", "Vom Jahr davor zählen dieselben Tage."],
  batT: ["Your battery", "Deine Batterie"], size: ["About {a} kWh fit in between empty and full.", "Zwischen leer und voll passen etwa {a} kWh."], sizeB: ["A year ago it was {a} kWh.", "Vor einem Jahr waren es {a} kWh."], sizeN: ["Worked out from your readings, so a few percent more or less mean nothing.", "Aus deinen Messwerten berechnet. Ein paar Prozent mehr oder weniger bedeuten nichts."],
  days: ["Show the days", "Tage zeigen"], daysX: ["Hide the days", "Tage ausblenden"], nums: ["Copy the numbers", "Zahlen kopieren"], numsN: ["The coloured days belong to it. The numbers help an installer.", "Die farbigen Tage gehören dazu. Die Zahlen helfen einem Installateur."], dayW: ["Day", "Tag"], c_charged: ["charged", "geladen"], c_sold: ["sold", "verkauft"], c_bought: ["bought", "gekauft"], c_lowest: ["lowest level", "niedrigster Stand"], c_quiet: ["quietest hour", "ruhigste Stunde"], c_used: ["used", "verbraucht"],
  total: ["Together about {a}.", "Zusammen etwa {a}."], feedH: ["Tell me what you get per kWh sold. Then I can say what a battery that stands still costs you.", "Sag mir, was du je verkaufter kWh bekommst. Dann kann ich sagen, was eine stehende Batterie kostet."], add: ["Add", "Ergänzen"],
  moreT: ["What I could also watch: {a}", "Worauf ich auch achten könnte: {a}"], x_battery: ["needs the power of battery and grid.", "braucht die Leistung von Batterie und Netz."], x_no_solar: ["needs the power of the solar system.", "braucht die Leistung der Solaranlage."], x_solar_part: ["needs one sensor for each string, side or inverter.", "braucht je einen Sensor für jeden Strang, jede Seite oder jeden Wechselrichter."], x_night: ["needs the use of the whole house.", "braucht den Verbrauch des ganzen Hauses."], x_device: ["needs a plug that measures power.", "braucht eine Steckdose, die Leistung misst."], k_device: ["Freezers and fridges", "Gefrier- und Kühlschränke"],
  pause0: ["It usually pauses less than an hour.", "Üblich ist weniger als eine Stunde Pause."], pause: ["Usual pause: up to {a} h.", "Übliche Pause: bis {a} h."], foundD: ["Found, tap to add:", "Gefunden, zum Ergänzen antippen:"],
  save100: ["100 W less would save up to {a} a year.", "100 W weniger sparen im Jahr bis zu {a}."], n60: ["Nights", "Nächte"], n365: ["Weeks of a year", "Wochen eines Jahres"], week: ["Week from {a}", "Woche ab {a}"], noMeter: ["Of {a} at night, about {b} go through no meter of yours. How to find them is in the help.", "Von {a} in der Nacht laufen etwa {b} durch keinen deiner Zähler. Wie du sie findest, steht in der Hilfe."],
  imp: ["Load a backup", "Sicherung laden"], impH: ["It replaces the sensors, the price and the messages.", "Sie ersetzt die Sensoren, den Preis und die Nachrichten."], impOk: ["The backup is loaded.", "Die Sicherung ist geladen."],
  s_solar: ["Solar system", "Solaranlage"], s_battery: ["Battery and grid", "Batterie und Netz"], s_house: ["House and devices", "Haus und Geräte"], s_price: ["Price", "Preis"], s_keep: ["Backup", "Sicherung"], exp: ["Save everything as a file", "Alles als Datei sichern"],
  f_solar: ["Power of each part (W)", "Leistung jedes Teils (W)"], h_solar: ["Best is one sensor for each string, roof side or inverter: then I notice when one falls behind. One sensor for all of it works too.", "Am besten ein Sensor je Strang, Dachseite oder Wechselrichter: Dann merke ich, wenn einer nachlässt. Ein Sensor für alles geht auch."],
  f_battery: ["Battery power (W)", "Leistung der Batterie (W)"], h_battery: ["More than 0 while it charges.", "Über 0, während sie lädt."], f_battery_flip: ["My sensor counts the other way round", "Mein Sensor zählt andersherum"], f_level: ["Battery level (%)", "Füllstand der Batterie (%)"], f_grid: ["Power from the grid (W)", "Leistung aus dem Netz (W)"], h_grid: ["More than 0 while you buy, below 0 while you sell. Needed for the battery check.", "Über 0, während du kaufst, unter 0, während du verkaufst. Nötig für die Batterieprüfung."], f_grid_flip: ["My sensor counts the other way round", "Mein Sensor zählt andersherum"],
  f_house: ["Use of the whole house (W)", "Verbrauch des ganzen Hauses (W)"], h_house: ["For the check at night. Without a solar system the grid sensor will do.", "Für die Prüfung in der Nacht. Ohne Solaranlage passt auch der Netzsensor."], f_devices: ["Freezers and fridges (W)", "Gefrier- und Kühlschränke (W)"], h_devices: ["The power meters of their plugs.", "Die Leistungsmesser ihrer Steckdosen."], f_device_hours: ["Must run at least every", "Muss laufen mindestens alle"], h_device_hours: ["A healthy freezer usually runs every one to three hours.", "Ein gesunder Gefrierschrank läuft meist alle ein bis drei Stunden."],
  f_price: ["Price per kWh", "Preis je kWh"], h_price: ["Empty: from your Energy dashboard.", "Leer: aus deinem Energie-Dashboard."], f_feed_in: ["You get per kWh sold", "Du bekommst je verkaufter kWh"], h_feed_in: ["Empty: I show kWh instead of money for the battery.", "Leer: Bei der Batterie zeige ich kWh statt Geld."],
  f_notify: ["Who gets them", "Wer sie bekommt"], h_notify: ["A phone, WhatsApp, e-mail or anything else that Home Assistant can write to.", "Ein Handy, WhatsApp, E-Mail oder was Home Assistant sonst anschreiben kann."], f_notify_clear: ["Tell me when all is well again", "Sag mir, wenn wieder alles gut ist"], f_remind: ["Remind me once a week while something is open", "Erinnere mich einmal in der Woche, solange etwas offen ist"],
  msgP: ["I write once for each thing. A freezer cannot wait, everything else comes between 8 and 21 o'clock.", "Ich schreibe einmal für jede Sache. Ein Gefrierschrank kann nicht warten, alles andere kommt zwischen 8 und 21 Uhr."], msgTest: ["Send a test", "Test schicken"], msgSent: ["Sent. Did it arrive?", "Verschickt. Ist sie angekommen?"], msgFail: ["Not reached: {a}", "Nicht erreicht: {a}"], msgNone: ["Nobody gets a message yet.", "Noch bekommt niemand eine Nachricht."], msgSet: ["Choose who", "Auswählen"],
  auto: ["Filled in from your Energy dashboard: {a}. Please check it.", "Aus deinem Energie-Dashboard eingetragen: {a}. Bitte prüfe es."],
  now: ["just now", "gerade eben"], mAgo: ["{a} min ago", "vor {a} min"], hAgo: ["{a} h ago", "vor {a} h"], dAgo: ["{a} days ago", "vor {a} Tagen"],
  cur: ["Now: {a}", "Jetzt: {a}"], notfound: ["Not found in Home Assistant", "In Home Assistant nicht gefunden"], lost: ["No connection. The page shows the last known state.", "Keine Verbindung. Die Seite zeigt den letzten bekannten Stand."],
  upReady: ["Stromwächter {a} is ready.", "Stromwächter {a} ist da."], upNew: ["What is new", "Was ist neu"], upNow: ["Update now", "Jetzt aktualisieren"], upBusy: ["Updating …", "Aktualisiere …"], upFail: ["The update did not work. Try it under Settings, Updates.", "Das Update hat nicht geklappt. Versuche es unter Einstellungen, Updates."], upRestart: ["Stromwächter {a} is installed. Restart Home Assistant to use it.", "Stromwächter {a} ist installiert. Starte Home Assistant neu, um es zu nutzen."], upDo: ["Restart now", "Jetzt neu starten"], upSure: ["Really restart?", "Wirklich neu starten?"],
  c_open: ["Open Stromwächter", "Stromwächter öffnen"], c_gone: ["Stromwächter does not answer right now.", "Stromwächter antwortet gerade nicht."],
  howT: ["How do I …", "Wie geht das …"], warnT: ["What do the warnings mean?", "Was bedeuten die Warnungen?"], safeT: ["Good to know", "Gut zu wissen"], faceNote: ["The bolt on his head shows how things stand: a bright one is good, a small pale one needs a look, a broken one needs you.", "Der Blitz auf seinem Kopf zeigt, wie es steht: Ein heller ist gut, ein kleiner blasser braucht einen Blick, ein zerbrochener braucht dich."],
  safeL: [["I only watch and advise. I never switch anything.", "I cannot see into your devices. No warning does not mean that everything is fine.", "Leave work on solar system, battery and fuse box to an electrician.", "The checks run at home and without AI. Only when you tap Explain with AI do the numbers of that warning go to the AI you set up, and that service may charge for it."], ["Ich passe nur auf und rate. Ich schalte nie etwas.", "Ich kann nicht in deine Geräte hineinsehen. Keine Warnung heißt nicht, dass alles in Ordnung ist.", "Überlass Arbeiten an Solaranlage, Batterie und Sicherungskasten einem Elektriker.", "Die Prüfungen laufen bei dir zu Hause und ohne KI. Nur wenn du auf Mit KI erklären tippst, gehen die Zahlen dieser Warnung an die KI, die du eingerichtet hast, und dieser Dienst kann dafür Geld verlangen."]],
  guide: ["Full guide", "Ganze Anleitung"], news: ["What is new", "Was ist neu"], bug: ["Report a problem", "Problem melden"],
};
/* title, what to do, when it comes */
const WARN = {
  battery: [["The battery does not charge", "Look at its display or app for a message. If it shows none and still does nothing on a sunny day, call the installer.", "On two days more than 3 kWh went to the grid, although the battery was not full and took in nothing."], ["Die Batterie lädt nicht", "Sieh auf ihrem Display oder in ihrer App nach einer Meldung. Steht dort keine und sie tut an einem sonnigen Tag trotzdem nichts, dann ruf den Installateur an.", "An zwei Tagen gingen mehr als 3 kWh ins Netz, obwohl die Batterie nicht voll war und nichts aufnahm."]],
  no_solar: [["No solar power", "In winter snow on the roof is the usual reason. Otherwise look at the display of the inverter and at its breaker.", "After one whole day without solar power, in the dark weeks after five."], ["Kein Solarstrom", "Im Winter liegt es meist am Schnee auf dem Dach. Sonst sieh auf das Display des Wechselrichters und nach seiner Sicherung.", "Nach einem ganzen Tag ohne Solarstrom, in den dunklen Wochen nach fünf."]],
  device: [["It has not run for hours", "Check that it has power and is still cold. Look at the food, and do not freeze again what has thawed.", "It drew next to nothing for longer than your limit."], ["Es lief seit Stunden nicht", "Prüfe, ob es Strom hat und noch kalt ist. Sieh nach den Lebensmitteln und friere nichts Aufgetautes wieder ein.", "Es zog länger als dein Grenzwert fast keinen Strom."]],
  floor: [["The battery stops too early", "Look in the app of the battery whether a reserve for power cuts is set, and whether you want it. If you do, tap I know about it.", "On three days it stopped at least 15 % higher than before, for three hours or more, while the house bought power. After four weeks I take it as wanted."], ["Die Batterie hört zu früh auf", "Sieh in der App der Batterie nach, ob eine Reserve für Stromausfälle eingestellt ist und ob du sie willst. Wenn ja, tippe auf Ich weiß davon.", "An drei Tagen hörte sie mindestens 15 % höher auf als vorher, drei Stunden oder länger, während das Haus Strom kaufte. Nach vier Wochen halte ich es für gewollt."]],
  device_more: [["It needs much more than usual", "Check that the door closes tightly, look for ice, and feel whether warm air can leave at the back.", "Two whole days at least 60 % and 0.3 kWh above the four weeks before."], ["Es braucht viel mehr als sonst", "Prüfe, ob die Tür dicht schließt, sieh nach Eis und fühle, ob hinten warme Luft entweichen kann.", "Zwei ganze Tage mindestens 60 % und 0,3 kWh mehr als in den vier Wochen davor."]],
  solar_part: [["One part of the solar system falls behind", "Look from the ground for new shade, dirt or snow on that part. Then look for a message on the inverter.", "On its best hours of two weeks a part made less than 80 % of what the other parts lead me to expect. This takes one to two weeks, and I cannot tell in deep winter."], ["Ein Teil der Solaranlage lässt nach", "Sieh vom Boden aus nach neuem Schatten, Schmutz oder Schnee auf diesem Teil. Dann sieh nach einer Meldung am Wechselrichter.", "In seinen besten Stunden aus zwei Wochen brachte ein Teil weniger als 80 % von dem, was die anderen Teile erwarten lassen. Das dauert ein bis zwei Wochen, und im tiefen Winter kann ich es nicht erkennen."]],
  night: [["The house uses more at night", "Something new runs around the clock. Look at the list What draws power at night, and think of what you plugged in lately.", "Three nights at least 100 W and 35 % above usual. After four weeks I take it as the new normal."], ["Das Haus braucht nachts mehr", "Etwas Neues läuft rund um die Uhr. Sieh in die Liste Was zieht nachts Strom und überlege, was du zuletzt eingesteckt hast.", "Drei Nächte lang mindestens 100 W und 35 % über dem Üblichen. Nach vier Wochen halte ich es für den neuen Normalzustand."]],
  device_silent: [["The meter of a device gives no reading", "Either the meter is offline or there is no power. Look at the device first.", "No reading for two hours."], ["Der Zähler eines Geräts liefert keinen Wert", "Entweder ist der Zähler offline, oder es gibt keinen Strom. Sieh zuerst nach dem Gerät.", "Seit zwei Stunden kein Wert."]],
  silent: [["A sensor gives no reading", "Until it is back I cannot watch everything. Check its integration under Settings.", "No reading for a day."], ["Ein Sensor liefert keinen Wert", "Bis er wieder da ist, kann ich nicht auf alles aufpassen. Sieh unter Einstellungen nach seiner Integration.", "Seit einem Tag kein Wert."]],
};
const WAS = { floor: ["The battery stopped earlier than before", "Die Batterie hörte früher auf als vorher"], device_more: ["needed much more than usual", "brauchte viel mehr als sonst"], battery: ["The battery did not charge", "Die Batterie lud nicht"], no_solar: ["No solar power", "Kein Solarstrom"], device: ["stood still", "stand still"], solar_part: ["fell behind the other parts", "blieb hinter den anderen Teilen zurück"], night: ["The house used more at night", "Das Haus brauchte nachts mehr"] };
const CODE = {
  no_days: ["There are no numbers for these days.", "Für diese Tage gibt es keine Zahlen."], no_backup: ["This is no backup of Stromwächter.", "Das ist keine Sicherung von Stromwächter."],
  no_ai: ["No AI is set up in Home Assistant.", "In Home Assistant ist keine KI eingerichtet."], ai_failed: ["The AI gave no answer. Check it in Home Assistant, for example whether it has credit left.", "Die KI hat nicht geantwortet. Sieh in Home Assistant nach, zum Beispiel ob noch Guthaben da ist."],
  no_target: ["Choose first who gets the messages.", "Wähle zuerst, wer die Nachrichten bekommt."], no_history: ["The history of Home Assistant could not be read. Try again in a moment.", "Die Aufzeichnungen von Home Assistant ließen sich nicht lesen. Versuche es gleich noch einmal."], numRange: ["Enter a number from {a} to {b}.", "Gib eine Zahl von {a} bis {b} ein."], numWhole: ["Enter a whole number from {a} to {b}.", "Gib eine ganze Zahl von {a} bis {b} ein."],
  invalid: ["Something in the form does not fit: {a}", "Etwas im Formular passt nicht: {a}"], not_found: ["This is already over.", "Das ist schon vorbei."], unauthorized: ["Only administrators can do that.", "Das können nur Administratoren."], not_ready: ["Stromwächter is not ready yet.", "Stromwächter ist noch nicht bereit."], device_error: ["That did not work.", "Das hat nicht geklappt."],
};
const HOW = [
  [["Begin", "Anfangen"], [["Open Sensors and price.", "Choose what you have. If your Energy dashboard knows some of it, I fill that in.", "Save. I read up to 400 days back and show what I would have noticed."], ["Öffne Sensoren und Preis.", "Wähle, was du hast. Kennt dein Energie-Dashboard etwas davon, trage ich es ein.", "Speichere. Ich lese bis zu 400 Tage zurück und zeige, was ich bemerkt hätte."]], "setup", ["Sensors and price", "Sensoren und Preis"]],
  [["Get a message on my phone", "Eine Nachricht aufs Handy bekommen"], [["Open Messages.", "Choose who gets them and tap Send a test.", "Save when it has arrived."], ["Öffne Nachrichten.", "Wähle, wer sie bekommt, und tippe auf Test schicken.", "Speichere, wenn er angekommen ist."]], "msg", ["Messages", "Nachrichten"]],
  [["Find out what runs at night", "Herausfinden, was nachts läuft"], [["Tap What draws power at night? under Use at night.", "Look for devices that draw more than before.", "Below the list you see how much goes through no meter at all.", "Look for it where things run all day: circulation pump of the warm water, heating control, router and switches, television box, old fridge, chargers, aquarium.", "Put a plug that measures power in front of one of them for a night, then move it to the next. What is wired in, an electrician can measure at the fuse box."], ["Tippe unter Verbrauch in der Nacht auf Was zieht nachts Strom?", "Achte auf Geräte, die mehr ziehen als vorher.", "Unter der Liste steht, wie viel durch gar keinen Zähler läuft.", "Such dort, wo etwas den ganzen Tag läuft: Zirkulationspumpe fürs Warmwasser, Heizungsregelung, Router und Switches, Fernsehbox, alter Kühlschrank, Ladegeräte, Aquarium.", "Steck eine messende Steckdose für eine Nacht vor eines davon, dann vor das nächste. Was fest angeschlossen ist, kann ein Elektriker am Sicherungskasten messen."]], "", ""],
  [["Let the AI explain a warning", "Eine Warnung von der KI erklären lassen"], [["Set up an AI in Home Assistant that offers an AI Task, and make it the default for AI tasks.", "Tap Explain with AI next to the warning.", "It names likely causes, what to look at first, and writes a message to the installer. You send it yourself."], ["Richte in Home Assistant eine KI ein, die einen AI Task anbietet, und mach sie zum Standard für KI-Aufgaben.", "Tippe neben der Warnung auf Mit KI erklären.", "Sie nennt wahrscheinliche Ursachen, was du zuerst ansehen solltest, und schreibt eine Nachricht an den Installateur. Du verschickst sie selbst."]], "", ""],
];
const GH = "https://github.com/DanStasiak/stromwaechter";
const esc = FAM.esc;
const FIELDS = { solar: ["solar"], battery: ["battery", "battery_flip", "level", "grid", "grid_flip"], house: ["house", "night_watts", "devices", "device_hours"], price: ["price", "feed_in"] };
const NUMS = [["sensor", "input_number"], ["power"]];
const ENT = { solar: NUMS, battery: NUMS, grid: NUMS, house: NUMS, devices: NUMS, level: [["sensor", "input_number"], ["battery"]], notify: [["notify"]] };
const RANGE = { night_watts: [50, 2000, "W"], device_hours: [1, 48, "h"], price: [0, 100, ""], feed_in: [0, 100, ""] };
const LISTS = new Set(["solar", "devices", "notify"]), CHECKS = new Set(["battery_flip", "grid_flip", "notify_clear", "remind", "summary"]), MOST = { solar: 6, devices: 10, notify: 5 }, BLANK = ["price", "feed_in"];
const CSS_escape = (s) => String(s).replace(/["\\]/g, "\\$&");

const CSS = `:host{--spa:var(--main);--card:var(--surface)}
h2{font-size:19.2px;line-height:1.25;margin:0 0 10px}h3{font-size:16px;margin:14px 0 4px}p{margin:0 0 8px}.muted{color:var(--muted)}.sm{font-size:14.4px}a{color:var(--act)}
.acts{display:flex;gap:8px;flex-wrap:wrap}.btn{border:0;border-radius:999px;min-height:44px;padding:8px 20px;font-weight:700;background:none;color:var(--act);box-shadow:inset 0 0 0 1.5px var(--act);white-space:nowrap}.btn:hover{background:var(--tint)}.btn[disabled]{opacity:.5;cursor:default}
.band .btn{color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.5)}.band .btn:hover{background:rgba(255,255,255,.1)}.btn.go,.band .btn.go{background:var(--act);color:var(--actink);box-shadow:none}.btn.go:hover{filter:brightness(1.08)}.btn.halt,.band .btn.halt{background:#D03B3B;color:#fff;box-shadow:none}.btn.icon{width:40px;min-height:40px;height:40px;padding:0;border-radius:12px;background:var(--tint);color:var(--ink);box-shadow:none}
.card,.zone{background:var(--surface);border-radius:22px;padding:20px 22px;box-shadow:var(--lift),inset 0 0 0 1px var(--line)}.card{margin-top:16px}.bar{display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap;background:var(--tint);border-radius:14px;padding:12px 16px;margin-bottom:14px;box-shadow:inset 5px 0 0 var(--spa)}.bar.bad{box-shadow:inset 5px 0 0 var(--poor)}
.todo{list-style:none;margin:0;padding:0;display:grid;gap:14px}.todo li{display:grid;grid-template-columns:24px 1fr;gap:12px}.todo li>.sico{width:24px;height:24px}.todo b{font-weight:700}.todo button.nm{border:0;background:none;padding:0;text-align:left;font-weight:700;color:var(--act);text-decoration:underline;text-underline-offset:3px}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}.chip{background:var(--tint);border-radius:999px;padding:6px 16px;font-size:14.7px;font-weight:500}
.zones{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:16px}.zone{display:flex;flex-direction:column;gap:10px}.zone.poor{box-shadow:var(--lift),inset 0 0 0 2px var(--poor)}.zone.fair{box-shadow:var(--lift),inset 0 0 0 2px var(--fair)}
.zh{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.zh button{border:0;background:none;padding:0;font:700 20px/1.2 var(--display);text-align:left;flex:1;min-width:0;overflow-wrap:anywhere}.zh button:hover{text-decoration:underline}
.big{font:800 36.8px/1 var(--display);font-variant-numeric:tabular-nums}.big small{font:400 15.2px var(--body);color:var(--muted);margin-left:6px}.meter{position:relative;height:12px;border-radius:6px;background:var(--tint);box-shadow:inset 0 0 0 1px var(--line);margin:4px 0 20px}.meter .fill{position:absolute;inset:0 auto 0 0;border-radius:6px;background:var(--spa)}.meter .mk{position:absolute;top:-3px;width:3px;height:18px;margin-left:-1px;background:var(--ink);border-radius:2px}.meter .lb{position:absolute;top:16px;font-size:12.5px;color:var(--muted);transform:translateX(-50%);white-space:nowrap}
.zone .foot{margin-top:auto;display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.run{color:var(--spa);font-weight:700}
.cols{display:grid;gap:16px}.cols>.card{margin:0;min-width:0}@media(min-width:860px){.cols{grid-template-columns:1fr 1fr}.wide{grid-column:1/-1}}
.vals{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}.val{border:0;text-align:left;border-radius:14px;padding:12px 14px;background:var(--tint);display:flex;flex-direction:column;justify-content:flex-start;width:100%}.val small{display:block;color:var(--muted);font-size:13.6px}.val b{font:800 24px/1.2 var(--display);font-variant-numeric:tabular-nums}.val i{font-style:normal;font-size:13.1px;color:var(--muted);display:block}button.val:hover{box-shadow:inset 0 0 0 1.5px var(--main)}
.seg{display:inline-flex;gap:6px}.seg button{border:0;border-radius:999px;background:none;box-shadow:inset 0 0 0 1.5px var(--line);padding:6px 16px;min-height:40px;font-weight:500}.seg [aria-pressed=true]{background:var(--band);color:#F6FAF2;box-shadow:none}:host(.dark) .seg [aria-pressed=true]{background:var(--hi);color:#10281B}.ch{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}.ch h2{margin:0}
svg.chart{display:block;width:100%;height:220px;touch-action:pan-y}svg.chart text{font-size:12px;fill:var(--muted)}.tip{min-height:22px}
.log{list-style:none;margin:0;padding:0}.log .day{font:700 15.2px var(--display);margin:14px 0 4px}.log .day:first-child{margin-top:0}.log .r{display:grid;grid-template-columns:52px 1fr auto;gap:10px;padding:8px 0;border-top:1px solid var(--line)}.log .r span:last-child{white-space:nowrap;font-variant-numeric:tabular-nums}.warnt{color:var(--poort)}
.wrap dl{margin:0;display:grid;grid-template-columns:1fr auto;gap:8px 14px}.wrap dt{color:var(--muted)}.wrap dd{margin:0;font-weight:700;text-align:right}
dialog{border:0;border-radius:18px;padding:0;width:min(600px,calc(100vw - 24px));max-height:calc(100dvh - 2*max(16px,env(safe-area-inset-top,0px) + 8px,env(safe-area-inset-bottom,0px) + 8px));background:var(--surface);color:var(--ink);overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.35)}dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:rgba(8,16,24,.55)}.dh{display:flex;align-items:center;gap:10px;padding:16px 20px 10px}.dh h2{flex:1;margin:0;font-size:20.8px}.db{padding:2px 20px 18px;overflow:auto}.df{display:flex;gap:8px;justify-content:flex-end;padding:12px 20px 16px;border-top:1px solid var(--line);flex-wrap:wrap}.df .btn:first-child:not(:only-child).left{margin-right:auto;color:var(--poort);box-shadow:inset 0 0 0 1.5px var(--poort)}
details{border-top:1px solid var(--line)}summary{padding:12px 0;font-weight:700;cursor:pointer;list-style:none;display:flex;gap:10px;align-items:baseline}summary::-webkit-details-marker{display:none}summary::before{content:"›";font:700 19.2px var(--display)}details[open]>summary::before{transform:rotate(90deg)}details[open]{padding-bottom:12px}details ol{margin:0 0 10px;padding-left:22px}details li{margin-bottom:5px}
.fg{display:grid;gap:14px 12px;grid-template-columns:1fr 1fr}.fl{display:block;min-width:0}.fl.full{grid-column:1/-1}.fl>span{display:block;font-weight:700;font-size:15.2px;margin-bottom:4px}.fl small{display:block;color:var(--muted);margin-top:4px;font-size:13.6px}.fl small.rd{color:var(--goodt);font-weight:600}.fl small.bad{color:var(--poort)}.in{width:100%;min-height:44px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);padding:8px 12px}.fl>.un,.un{display:flex;align-items:center;gap:8px}.un .in{flex:1;min-width:0}.fl .in+.in{margin-top:6px}@media(max-width:480px){.fg{grid-template-columns:1fr}}
.cb{display:flex;gap:10px;align-items:flex-start;padding:8px 0}.cb input{width:22px;height:22px;flex:none;margin:1px 0 0;accent-color:var(--act)}.msg{color:var(--poort);font-weight:700;flex-basis:100%}.msg.ok{color:var(--goodt)}.why{border-radius:14px;padding:12px 16px;background:var(--tint);margin-bottom:12px}.why ul{margin:4px 0 0;padding-left:20px}.why.hard{box-shadow:inset 5px 0 0 var(--poor)}.why.soft{box-shadow:inset 5px 0 0 var(--fair)}
.faces{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center;font-size:13.1px;margin:4px 0 12px}.faces img{height:64px;display:block;margin:0 auto 4px}.links{display:flex;gap:6px 18px;flex-wrap:wrap;margin-top:12px}.press .only-open,.open .only-press{display:none}
.emptyb{text-align:center;padding:34px 20px}.emptyb img{height:150px}.emptyb p{max-width:52ch;margin:10px auto 18px}
.cr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--line);min-height:56px}.cl{flex:1;min-width:0;text-align:left;border:0;background:none;padding:0}.cs{display:flex;align-items:center;gap:6px}.cv{border:0;background:none;padding:0;min-width:74px;min-height:40px;text-align:center;font:700 19px var(--display);font-variant-numeric:tabular-nums}.cv small{font:500 13.6px var(--body);color:var(--muted)}.cr .btn.icon{font-size:20px}
.sw{border:0;width:52px;height:30px;border-radius:15px;background:var(--unk);padding:3px;flex:none}.sw i{display:block;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .15s}.sw[aria-checked=true]{background:var(--act)}.sw[aria-checked=true] i{transform:translateX(22px)}
@media(prefers-reduced-motion:no-preference){.run::before{animation:dr 1.2s infinite}}.run::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50% 50% 50% 0;transform:rotate(135deg);background:currentColor;margin-right:8px}@keyframes dr{50%{opacity:.25}}
.checks{list-style:none;margin:0;padding:0}.checks li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:12px;padding:11px 0;border-top:1px solid var(--line);align-items:start}.checks li:first-child{border:0;padding-top:2px}.checks .sico{width:26px;height:26px}.checks b{display:block;font:700 16.5px var(--display)}.checks span{color:var(--muted);font-size:14.7px}
.wrap dl.sum,.sum{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 14px}.sum div{background:var(--tint);border-radius:14px;padding:10px 14px}.wrap .sum dt,.sum dt{font-size:13.6px;color:var(--muted);text-align:left}.wrap .sum dd,.sum dd{margin:0;text-align:left;font:800 24px/1.2 var(--display);font-variant-numeric:tabular-nums}.sum small{display:block;font:500 13.1px var(--body);color:var(--muted)}
.leg{display:flex;gap:6px 18px;flex-wrap:wrap;font-size:14px;color:var(--muted);margin:8px 0 0}.leg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}svg.bars{display:block;width:100%;height:200px;touch-action:pan-y}svg.bars text{font-size:12px;fill:var(--muted)}svg.bars g.b:hover rect.h,svg.bars g.b:focus rect.h{opacity:.1}svg.bars g.b{outline:none}
.step{display:flex;align-items:center;gap:6px}.step b{min-width:70px;text-align:center}.val .btn.icon{background:var(--surface);flex:none}.val .step{justify-content:space-between}.val .step b{min-width:0;font-size:22px}.val .step{gap:2px}.mode{display:flex;flex-direction:column;gap:6px}.mode .ch{margin:0}.mode p{margin:0}.vals+.mode{margin-top:14px}.mode+.mode{margin-top:10px}.stack{display:grid;gap:16px;align-content:start;min-width:0}.stack>.card{margin:0}.crow{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.crow>div{flex:1 1 160px;min-width:0}.checks .crow .btn{min-height:40px;padding:6px 16px}.hint{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:var(--tint);border-radius:14px;padding:12px 16px;margin-top:12px}.hint span{flex:1 1 180px}.month{margin:0 0 12px}.log.day1{margin-top:6px}svg.bars g.b[data-a]{cursor:pointer}svg.bars g.b.on rect.h{opacity:.14}svg.bars text.cold{font-size:11px;opacity:.85}.ai{margin-top:14px;border-top:1px solid var(--line);padding-top:12px}.ai h3{margin:0 0 4px}.ai p{margin:0 0 8px}.ai .bad{color:var(--poort)}.dev{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 0;border-top:1px solid var(--line)}.dev:first-child{border:0}.dev button.cl{border:0;background:none;padding:0;text-align:left;flex:1;min-width:0;overflow-wrap:anywhere}
@media(max-width:480px){.sum dd,.wrap .sum dd{font-size:19px}.sum div{padding:9px 10px}}
.wr{display:grid;gap:18px}.wr>section+section{border-top:1px solid var(--line);padding-top:16px}.wh{display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px}.wh .sico{width:28px;height:28px}.wh h3{margin:0 0 2px;font:700 18px/1.25 var(--display)}.wh p{margin:4px 0 0}.wh .acts{margin-top:12px}.wh .acts .btn{white-space:normal}.aib{background:var(--tint);border-radius:14px;padding:14px 16px;margin-top:12px}.aib h4{font:700 15.5px var(--display);margin:12px 0 2px}.aib ul{margin:0;padding-left:20px}.aib .let{white-space:pre-wrap;background:var(--surface);border-radius:12px;padding:12px 14px;margin:6px 0 8px;font-size:15px;overflow-wrap:anywhere}
.past{list-style:none;margin:0;padding:0}.past li{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:12px;padding:12px 0;border-top:1px solid var(--line)}.past li:first-child{border:0;padding-top:4px}.past .sico{width:26px;height:26px}.past b{font:700 16.5px var(--display);display:block}.past span{color:var(--muted);font-size:14.7px;display:block}.past .btn{min-height:38px;padding:5px 16px;white-space:normal}.past .acts{margin-top:8px}.past .am{font:800 20px var(--display);color:var(--ink);text-align:right;white-space:nowrap}
.who{list-style:none;margin:12px 0 0;padding:0}.who li{padding:7px 0;border-top:1px solid var(--line)}.who button{all:unset;cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;width:100%;box-sizing:border-box}.who button:focus-visible{outline:3px solid var(--main);outline-offset:3px;border-radius:6px}.who i{display:block;height:6px;border-radius:3px;background:var(--main);grid-column:1/-1}.who small{color:var(--muted)}.who .up{color:var(--poort);font-weight:700}
.tw{overflow-x:auto;margin-top:12px}.inv{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}.inv th,.inv td{padding:8px 6px;border-top:1px solid var(--line);text-align:right;white-space:nowrap}.inv tr:first-child>*{border:0}.inv th[scope=col]{color:var(--muted);font-weight:500;font-size:14px}.inv th[scope=row]{text-align:left;font-weight:600;white-space:normal}.inv button,.rd button{all:unset;cursor:pointer}.inv button:hover,.rd button:hover{text-decoration:underline}.inv button:focus-visible,.rd button:focus-visible{outline:3px solid var(--main);outline-offset:3px;border-radius:4px}
.fold{border:0;background:none;padding:14px 0 0;margin-top:8px;width:100%;text-align:left;font:700 16px var(--display);border-top:1px solid var(--line);display:flex;justify-content:space-between}.rd{list-style:none;margin:0;padding:0;columns:2 280px;column-gap:28px}.rd li{break-inside:avoid;border-top:1px solid var(--line);padding:7px 0}.rd button{display:flex;justify-content:space-between;gap:12px;width:100%}.rd b{white-space:nowrap}
.dy{margin-top:14px;background:var(--tint);border-radius:14px;padding:12px 14px}.dc{display:flex;justify-content:space-between;gap:10px;font-size:14px;font-weight:600;margin-top:8px}.dc:first-child{margin-top:0}.dc small{color:var(--muted);font-weight:500}.dy svg{display:block;width:100%;height:58px;border-bottom:1px solid var(--line)}.dx{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:var(--muted);margin-top:4px}.dx .dt{color:var(--ink);font-weight:600;text-align:center}.past li>div .dy span,.past .dx span{display:inline}.past .dx .dt{color:var(--ink)}
svg.nights{display:block;width:100%;touch-action:pan-y}svg.nights text{font-size:12px;fill:var(--muted)}`;

class StromwaechterPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `<style>${FAM.tokens}${FAM.parts}${CSS}</style><div id="up" class="fupd"></div><div id="m" role="main"></div><dialog id="d"></dialog>`;
    this._bar = new FAM.Bar(this, "stromwaechter", { help: () => this._help(), lang: () => { this._d.close(); this._upd(); this._render(); } }); this.shadowRoot.querySelector("style").after(this._bar.el);
    this._ai = {};
    const r = this.shadowRoot;
    r.addEventListener("click", (e) => this._click(e)); r.addEventListener("input", (e) => this._input(e));
    r.addEventListener("submit", (e) => { e.preventDefault(); this._submit(e.target); });
    r.addEventListener("pointerover", (e) => this._bartip(e)); r.addEventListener("focusin", (e) => this._bartip(e));
    this._d = r.getElementById("d"); this._d.addEventListener("close", () => { this._d.innerHTML = ""; });
    this._keys = (e) => this._key(e);
  }
  $(id) { return this.shadowRoot.getElementById(id); }
  set hass(h) {
    const old = this._hass; this._hass = h; this._bar.hass = h; if (!this._sub && this.isConnected) this._connect();
    const s = this._updSig(); if (s !== this._us || !old || old.connected !== h.connected) { this._us = s; this._upd(); }
    /* The tiles are drawn from Home Assistant itself, but not more often than every five seconds. */
    if (old && this._s && Date.now() - (this._at || 0) > 5000) { const c = this._s.settings; if ([...c.solar, ...c.devices, c.battery, c.level, c.grid, c.house].some((e) => e && old.states[e] !== h.states[e])) { this._at = Date.now(); this._render(); } }
  }
  set panel(p) { this._version = p?.config?.version; }
  set narrow(n) { this.classList.toggle("narrow", !!n); }
  connectedCallback() {
    this.classList.toggle("own", new URLSearchParams(location.search).has("window")); 
    window.addEventListener("keydown", this._keys);
    this._clock = setInterval(() => this._render(), 30000); if (this._hass) this._connect();
  }
  disconnectedCallback() {
    clearInterval(this._clock); window.removeEventListener("keydown", this._keys);
    if (this._sub) this._sub.then((f) => f()).catch(() => {}); this._sub = null;
  }
  _connect() { this._sub = this._hass.connection.subscribeMessage((d) => { this._s = d; this._render(); }, { type: "stromwaechter/subscribe" }); this._sub.catch(() => { this._sub = null; }); }
  _ws(kind, more) { return this._hass.callWS({ type: `stromwaechter/${kind}`, ...more }); }
  get de() { return FAM.lang(this._hass) === "de"; }
  t(k, a, b) { const v = (T[k] || CODE[k] || [k, k])[this.de ? 1 : 0]; return typeof v === "string" ? v.replace("{a}", a ?? "").replace("{b}", b ?? "") : v; }
  _err(e) { const c = e?.code; return CODE[c] ? this.t(c, String(e.message || "").slice(0, 120)) : this.t("device_error"); }
  get loc() { return this.de ? "de" : "en-GB"; }
  n(v, d = 1) { return v == null ? "–" : Number(v).toLocaleString(this.de ? "de" : "en", { maximumFractionDigits: d }); }
  w(v) { return v == null ? "–" : v >= 1000 ? `${this.n(v / 1000, 1)} kW` : `${this.n(v, 0)} W`; }
  money(v, d = 2) { try { return Number(v).toLocaleString(this.de ? "de" : "en", { style: "currency", currency: this._s.currency || "EUR", minimumFractionDigits: d, maximumFractionDigits: d }); } catch (e) { return this.n(v, d); } }
  _ago(x) { const m = Math.round((Date.now() - new Date(x)) / 60000); return m < 2 ? this.t("now") : m < 90 ? this.t("mAgo", m) : m < 2880 ? this.t("hAgo", Math.round(m / 60)) : this.t("dAgo", Math.round(m / 1440)); }
  _clockt(x) { const d = new Date(x), o = { hour: "2-digit", minute: "2-digit" }; return new Date().toDateString() === d.toDateString() ? d.toLocaleTimeString(this.loc, o) : d.toLocaleString(this.loc, { weekday: "short", ...o }); }
  face(l) { return `<img class="face" src="/stromwaechter_static/mascot/${l}.svg" alt="">`; }

  /* ---- update bar ---- */
  _newer(a, b) { const p = (v) => String(v || "").replace(/^v/, "").split(".").map(Number), q = p(a), w = p(b); for (let i = 0; i < 3; i++) if ((q[i] || 0) !== (w[i] || 0)) return (q[i] || 0) > (w[i] || 0); return false; }
  _updEnt() { return Object.values(this._hass?.states || {}).find((s) => s.entity_id.startsWith("update.") && /stromw(ä|ae|a)chter/i.test(s.entity_id + " " + (s.attributes.title || ""))); }
  _updSig() { const s = this._updEnt(); return s ? [s.state, s.attributes.installed_version, s.attributes.latest_version, s.attributes.in_progress].join() : ""; }
  _upd() {
    let h = ""; const s = this._updEnt(), a = s?.attributes || {}, bar = (x) => `<div class="ubar" role="status">${x}</div>`;
    if (this._hass?.connected === false) h = `<div class="ubar" role="status">${esc(this.t("lost"))}</div>`;
    if (s && this._version && this._hass.user?.is_admin) {
      if (this._newer(a.installed_version, this._version)) h += bar(`<span>${esc(this.t("upRestart", a.installed_version))}</span><button class="btn" data-a="restart">${esc(this.t(this._sure ? "upSure" : "upDo"))}</button>`);
      else if (s.state === "on" && this._newer(a.latest_version, this._version)) h += this._upMsg === "fail" ? bar(esc(this.t("upFail"))) : this._upMsg || a.in_progress ? bar(esc(this.t("upBusy"))) : bar(`<span>${esc(this.t("upReady", String(a.latest_version).replace(/^v/, "")))}</span>${/^https:\/\/github\.com\//.test(a.release_url || "") ? `<a href="${esc(a.release_url)}" target="_blank" rel="noopener noreferrer">${esc(this.t("upNew"))}</a>` : ""}<button class="btn" data-a="update" data-id="${esc(s.entity_id)}">${esc(this.t("upNow"))}</button>`);
    }
    this.$("up").innerHTML = h;
  }

  /* ---- page ---- */
  _render() {
    if (!this._s) return;
    const s = this._s, m = this.$("m"), act = this.shadowRoot.activeElement, key = act && m.contains(act) && act.dataset.a ? `[data-a="${act.dataset.a}"]${act.dataset.id ? `[data-id="${CSS_escape(act.dataset.id)}"]` : ""}` : "";
    this._bar.level(s.linked ? s.level : "neutral"); const html = `${s.linked ? this._page() : this._empty()}${FAM.foot("stromwaechter", this.de ? "de" : "en", this._version, this.classList.contains("own") ? "" : `<button class="linkb" data-a="own">${esc(this.t("own"))}</button>`)}</div>`;
    if (html === this._html && m.firstChild) return; this._html = html; m.innerHTML = html; this._chart(); if (key) m.querySelector(key)?.focus({ preventScroll: true });
  }
  _badge(l) { return `<span class="fbad b-${l}">${esc(this.t(l))}</span>`; }
  _say1() { return this.t(this._s.ready ? "sub_" + this._s.level : "sub_wait"); }
  _head(level, tally, acts) {
    return `<div class="band"><div class="bin">${this.face(level)}<div class="ti"><h1>Stromwächter</h1><p class="tagl">${level === "neutral" || !this._s.ready ? esc(this.t("tagl")) : this._badge(level)}</p><p class="sub" aria-live="polite">${esc(this._say1())}</p></div>${tally}${acts ? `<div class="acts" style="flex-basis:100%">${acts}</div>` : ""}</div></div><div class="wrap">${this._note ? `<div class="bar ${this._note[0] ? "bad" : ""}" role="status">${esc(this._note[1])}</div>` : ""}`;
  }
  _empty() { const w = this._s.can_write; return this._head("neutral", "", "") + `<div class="card emptyb"><img src="/stromwaechter_static/mascot/good.svg" alt=""><h2>${esc(this.t("empty"))}</h2><p>${esc(this.t("emptyText"))}</p>${w ? `<button class="btn go" data-a="setup">${esc(this.t("setup"))}</button>` : `<p class="muted">${esc(this.t("emptyRead"))}</p>`}</div>`; }
  _page() {
    const s = this._s, w = s.can_write, n = s.facts.night || {}, fig = (k, v, u) => `<div><dt>${esc(k)}</dt><dd>${v}${u ? `<small>${esc(u)}</small>` : ""}</dd></div>`;
    const tally = n.last == null ? "" : `<dl class="tally">${fig(this.t("k_night"), this.n(n.last, 0), "W")}</dl>`;
    const acts = w ? `<button class="btn" data-a="setup">${esc(this.t("sensors"))}</button><button class="btn" data-a="msg">${esc(this.t("msgT"))}</button>` : "";
    return this._head(s.level, tally, acts) + `${this._hints()}<div class="cols">${s.warnings.length ? `<section class="card wide"><h2>${esc(this.t("donow"))}</h2>${this._warns(s.warnings)}</section>` : ""}
      <section class="card"><h2>${esc(this.t("watchT"))}</h2>${this._checks()}${this._could()}${w && s.settings.feed_in == null && (s.settings.battery || s.settings.level) && [...s.past, ...s.warnings].some((f) => f.id === "battery") ? `<div class="hint"><span>${esc(this.t("feedH"))}</span><button class="btn" data-a="setup">${esc(this.t("add"))}</button></div>` : ""}${w && !s.settings.notify.length ? `<div class="hint"><span>${esc(this.t("msgNone"))}</span><button class="btn" data-a="msg">${esc(this.t("msgSet"))}</button></div>` : ""}</section>
      <section class="card"><h2>${esc(this.t("nowT"))}</h2><div class="vals">${this._vals()}</div></section>
      ${s.settings.house ? `<section class="card wide">${this._night(210)}${this._who()}</section>` : ""}
      ${this._months()}${this._inverters()}${this._battery()}
      <section class="card wide"><h2>${esc(this.t("pastT"))}</h2>${this._past()}</section>
      ${s.known.length ? `<section class="card wide"><h2>${esc(this.t("knownT"))}</h2>${this._warns(s.known, true)}</section>` : ""}</div>`;
  }
  _hints() {
    const s = this._s, name = (e) => this._hass.states[e]?.attributes.friendly_name || e;
    return s.hints.map((h) => `<div class="bar bad" role="status"><span style="flex:1 1 260px">${esc(this.t("h_" + h))}</span>${s.can_write ? `<button class="btn" data-a="turn" data-id="${h}">${esc(this.t("flip"))}</button>` : ""}</div>`).join("") + (s.ready && s.empty.length ? `<div class="bar bad" role="status">${esc(this.t("noHist", s.empty.map(name).join(", ")))}</div>` : "");
  }
  _date(x, y) { return new Date(x.length > 10 ? x : x + "T12:00").toLocaleDateString(this.loc, { day: "numeric", month: "long", ...(y ? { year: "numeric" } : {}) }); }
  _title(f) { const x = WARN[f.id][this.de ? 1 : 0][0]; return f.name && ["device", "device_silent", "device_more", "silent", "solar_part"].includes(f.id) ? `${this._plain(f.name)}: ${x}` : x; }
  /* What is over is told in the past. */
  _was(f) { const x = WAS[f.id]; if (!x) return this._title(f); const t = x[this.de ? 1 : 0]; return f.name && ["device", "device_more", "solar_part"].includes(f.id) ? `${this._plain(f.name)}: ${t}` : t; }
  /* The numbers of one warning in one line. */
  _line(f) {
    const p = [], since = f.start.length > 10 ? this._clockt(f.start) : this._date(f.start), d = this.de;
    p.push(d ? `Seit ${since}` : `Since ${since}`);
    if (f.id === "battery") p.push(d ? `${this.n(f.spare, 0)} kWh verkauft, die Batterie hätte dir etwa ${this.n(f.kwh, 0)} kWh Einkauf erspart` : `${this.n(f.spare, 0)} kWh sold, the battery would have saved you buying about ${this.n(f.kwh, 0)} kWh`);
    if (f.id === "solar_part") p.push(d ? `bringt ${this.n(f.ratio * 100, 0)} % des Erwarteten, an einem Sonnentag fehlen ${this.n(f.daily, 1)} kWh` : `makes ${this.n(f.ratio * 100, 0)} % of what I expect, ${this.n(f.daily, 1)} kWh missing on a sunny day`);
    if (f.id === "floor" || f.id === "device_more") p.push(this._more(f));
    if (f.id === "night") p.push(`${this.w(f.watts)} ${d ? "mehr als sonst" : "more than usual"}`, this._year(f.watts));
    if (f.money != null && f.money >= 1 && f.id === "battery") p.push(d ? `das sind etwa ${this.money(f.money, 0)}` : `that is about ${this.money(f.money, 0)}`);
    return p.filter(Boolean).join(d ? ", " : ", ") + ".";
  }
  _more(f) { const d = this.de; return f.id === "floor" ? (d ? `hört bei ${this.n(f.floor, 0)} % auf statt bei ${this.n(f.usual, 0)} %` : `stops at ${this.n(f.floor, 0)} % instead of ${this.n(f.usual, 0)} %`) : d ? `${this.n(f.daily, 1)} kWh am Tag, üblich sind ${this.n(f.usual, 1)}` : `${this.n(f.daily, 1)} kWh a day, usual is ${this.n(f.usual, 1)}`; }
  _year(w) { const k = w * 8.76, p = this._s.price; return p == null ? (this.de ? `im Jahr ${this.n(k, 0)} kWh` : `${this.n(k, 0)} kWh a year`) : this.de ? `im Jahr bis zu ${this.money(k * p, 0)}` : `up to ${this.money(k * p, 0)} a year`; }
  _warns(rows, known) {
    const s = this._s, w = s.can_write;
    return `<div class="wr">${rows.map((f) => { const a = this._ai[f.key] || {}, r = f.ai; return `<section class="wh">${FAM.icon[f.level]}<div><h3>${esc(this._title(f))}</h3><p>${esc(this._line(f))}</p>${known ? "" : `<p class="muted">${esc(WARN[f.id][this.de ? 1 : 0][1])}</p>`}${r && !known ? this._answer(f) : ""}${a.fail ? `<p class="warnt" role="alert">${esc(a.fail)}</p>` : ""}${w ? `<div class="acts">${s.ai && !known ? `<button class="btn ${r ? "" : "go"}" data-a="ai" data-id="${esc(f.key)}" ${a.busy ? "disabled" : ""}>${esc(this.t(a.busy ? "busy" : r ? "again" : "explain"))}</button>` : ""}<button class="btn" data-a="${known ? "unknow" : "known"}" data-id="${esc(f.key)}">${esc(this.t(known ? "unknow" : "known"))}</button>${this._daysBtn(f)}</div>` : ""}${this._days(f)}</div></section>`; }).join("")}</div>`;
  }
  _answer(f) {
    const r = f.ai; return `<div class="aib" aria-live="polite"><p style="margin:0">${esc(r.text)}</p>${r.steps.length ? `<h4>${esc(this.t("first"))}</h4><ul>${r.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${r.letter ? `<h4>${esc(this.t("letter"))}</h4><div class="let">${esc(r.letter)}</div><button class="btn" data-a="copy" data-id="${esc(f.key)}">${esc(this.t(this._copied === f.key ? "copied" : "copy"))}</button>` : ""}<p class="sm muted" style="margin:10px 0 0">${esc(this.t("aiAt", this._ago(r.at)))} ${esc(this.t("aiBy"))}</p></div>`;
  }
  _checklist() {
    const s = this._s, c = s.settings, F = s.facts, all = [...s.warnings, ...s.known], bad = (id, part) => all.find((f) => f.id === id && (!part || f.part === part)), kwh = (v) => `${this.n(v, 1)} kWh`, out = [], name = (e) => this._hass.states[e]?.attributes.friendly_name || e;
    const add = (id, label, lv, text) => { const f = bad(id); out.push([label, f ? f.level : lv, f ? `${this._title(f)}.` : text]); };
    if (F.battery) { const y = F.battery.yesterday; add("battery", this.t("k_battery"), y?.[0] == null ? "unknown" : "good", y?.[0] == null ? this.t("b_wait") : this.t("b_ok", kwh(y[0]), kwh(y[1]))); }
    if (F.no_solar) { const y = F.no_solar.yesterday; add("no_solar", this.t("k_no_solar"), y == null ? "unknown" : "good", y == null ? this.t("b_wait") : y < .05 ? this.t("s_none") : this.t("s_ok", kwh(y))); }
    if (F.solar_part) { const p = F.solar_part, r = p.ratio; add("solar_part", this.t("k_solar_part"), r == null ? "unknown" : "good", r == null ? this.t("p_dark") : r > .9 ? this.t("p_ok") : this.t("p_off", name(p.part), this.n(r * 100, 0))); }
    if (F.night) { const n = F.night; add("night", this.t("k_night"), n.usual == null ? "unknown" : "good", n.usual == null ? this.t("n_learn") : this.t("n_ok", this.w(n.last), this.w(n.usual))); }
    if (F.size && !out.some((x) => x[0] === this.t("k_battery"))) add("floor", this.t("k_battery"), "good", this.t("size", this.n(F.size.now, 1)));
    { const i = out.findIndex((x) => x[0] === this.t("k_battery")), f = bad("floor"); if (i >= 0 && f && out[i][1] !== "poor") out[i] = [out[i][0], f.level, `${this._title(f)}.`]; }
    for (const e of c.devices) { const pz = F.pause?.[e], rest = pz == null ? "" : ` ${pz ? this.t("pause", pz) : this.t("pause0")}`, f = bad("device", e) || bad("device_silent", e) || bad("device_more", e), st = this._hass.states[e], v = parseFloat(st?.state), k = st?.attributes.unit_of_measurement === "kW" ? 1000 : 1; out.push([this._plain(name(e)), f ? f.level : isNaN(v) ? "unknown" : "good", f ? `${WARN[f.id][this.de ? 1 : 0][0]}.` : isNaN(v) ? this.t("d_none") : v * k >= 5 ? this.t("d_run", this.w(v * k)) : s.seen[e] ? this.t("d_last", this._ago(s.seen[e])) + rest : this.t("d_none")]); }
    for (const f of all.filter((x) => x.id === "silent")) out.push([this.t("k_silent"), "fair", `${this._title(f)}. ${this._line(f)}`]);
    return out;
  }
  /* What is not linked yet, folded away: not every house has a battery. */
  _could() {
    const s = this._s, c = s.settings; if (!s.can_write) return "";
    const l = [["battery", (c.battery || c.level) && c.grid], ["no_solar", c.solar.length], ["solar_part", c.solar.length > 1], ["night", c.house], ["device", c.devices.length]].filter((x) => !x[1]).map((x) => x[0]); if (!l.length) return "";
    return `<button class="fold" data-a="could" aria-expanded="${!!this._cld}">${esc(this.t("moreT", l.length))}<span aria-hidden="true">${this._cld ? "−" : "+"}</span></button>${this._cld ? `<ul class="checks" style="margin-top:8px">${l.map((k) => `<li>${FAM.icon.unknown}<div><b>${esc(this.t("k_" + k))}</b><span>${esc(this.t("x_" + k))}</span></div></li>`).join("")}</ul><button class="btn" data-a="setup">${esc(this.t("add"))}</button>` : ""}`;
  }
  /* This month and the last one, each with the same days a year earlier. */
  _months() {
    const M = this._s.facts.months || {}, ks = ["this", "last"].filter((k) => M[k]); if (!ks.length) return "";
    const k = ks.includes(this._mon) ? this._mon : ks[0], m = M[k], b = m.before || {}, p = this._s.price, f = (n, v) => (n === "own" ? `${this.n(v * 100, 0)} %` : `${this.n(v, v < 10 ? 1 : 0)} kWh`);
    return `<section class="card wide"><div class="ch"><h2>${esc(this.t("monthT"))}</h2>${ks.length > 1 ? `<div class="seg" role="group">${ks.map((x) => `<button data-a="mon" data-id="${x}" aria-pressed="${x === k}">${esc(this.t("m_" + x))}</button>`).join("")}</div>` : `<span class="muted">${esc(this.t("m_" + k))}</span>`}</div><div class="vals">${["house", "solar", "bought", "sold", "own"].filter((n) => m.now[n] != null && (n !== "own" || m.now.solar != null)).map((n) => `<div class="val"><small>${esc(this.t("m_" + n))}</small><b>${esc(f(n, m.now[n]))}</b>${n === "bought" && p != null ? `<i>≈ ${esc(this.money(m.now[n] * p, 0))}</i>` : ""}${b[n] == null ? "" : `<i>${esc(this.t("m_before", f(n, b[n])))}</i>`}</div>`).join("")}</div><p class="sm muted" style="margin:10px 0 0">${esc(this.t("m_note", this._date(m.start), this._date(m.end)))}${m.before ? " " + esc(this.t("m_same")) : ""}</p></section>`;
  }
  /* The days around a finding: one small chart for each number, all on the same days. */
  _daysBtn(f) { return ["device_silent", "silent"].includes(f.id) ? "" : `<button class="btn" data-a="days" data-id="${esc(f.key)}" aria-expanded="${this._open === f.key}">${esc(this.t(this._open === f.key ? "daysX" : "days"))}</button>`; }
  _colname(c) { return T["c_" + c.name] ? this.t("c_" + c.name) : this._plain(c.name); }
  _days(f) {
    const D = this._dd; if (this._open !== f.key || !D) return ""; const n = D.days.length, W = 600, H = 58, bw = W / n, hot = (d) => d >= D.from && d <= D.to;
    return `<div class="dy">${D.columns.map((c) => { const top = Math.max(...c.values.map((v) => v || 0), .001); return `<div class="dc"><span>${esc(this._colname(c))}</span><small>${esc(this.de ? "bis" : "up to")} ${esc(this.n(top, top < 10 ? 1 : 0))} ${esc(c.unit)}</small></div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(this._colname(c))}">${D.days.map((d, i) => { const v = c.values[i], h = v == null ? 0 : Math.max(1.5, (v / top) * (H - 2)), x = `${this._date(d)}: ${v == null ? "–" : `${this.n(v, c.unit === "kWh" ? 1 : 0)} ${c.unit}`}`; return `<g data-day="${esc(x)}"><title>${esc(x)}</title><rect x="${i * bw}" y="0" width="${bw}" height="${H}" opacity="0"/><rect x="${i * bw + bw * .12}" y="${H - h}" width="${bw * .76}" height="${h}" fill="var(--${hot(d) ? "main" : "unk"})" opacity="${hot(d) ? 1 : .45}"/></g>`; }).join("")}</svg>`; }).join("")}<div class="dx"><span>${esc(this._date(D.days[0]))}</span><span class="dt" aria-live="polite"></span><span>${esc(this._date(D.days[n - 1], true))}</span></div><p class="sm muted" style="margin:8px 0">${esc(this.t("numsN"))}</p><button class="btn" data-a="nums" data-id="${esc(f.key)}">${esc(this.t(this._copied === "#" + f.key ? "copied" : "nums"))}</button></div>`;
  }
  /* The same days as plain text, ready for a message. */
  _numbers(f) {
    const D = this._dd, live = this._row(f.key), pad = (x, k) => String(x).padStart(k), cols = D.columns.map((c) => `${this._colname(c)} (${c.unit})`);
    return [`Stromwächter: ${live ? `${this._title(f)}. ${this._line(f)}` : `${this._was(f)}, ${this._date(f.start, true)} – ${this._date(f.end || f.start, true)}`}`, "", [this.t("dayW").padEnd(10), ...cols].join(" | "), ...D.days.map((d, i) => [d, ...D.columns.map((c, j) => pad(c.values[i] == null ? "–" : this.n(c.values[i], c.unit === "kWh" ? 1 : 0), cols[j].length))].join(" | "))].join("\n");
  }
  /* "Freezer Power" is the freezer. */
  _plain(n) { return n.replace(/[ _-]+(power|leistung|watt|w|electric consumption w)$/i, "") || n; }
  _checks() { return `<ul class="checks">${this._checklist().map(([k, l, x]) => `<li>${FAM.icon[l] || FAM.icon.unknown}<div><b>${esc(k)}</b><span>${esc(x)}</span></div></li>`).join("")}</ul>`; }
  _live(e, flip) { const s = this._hass.states[e], v = parseFloat(s?.state); return isNaN(v) ? null : v * ({ kW: 1000, MW: 1e6, mW: .001 }[s.attributes.unit_of_measurement] || 1) * (flip ? -1 : 1); }
  _vals() {
    const c = this._s.settings, h = [], box = (k, v, sub, e) => `<button class="val" data-a="info" data-id="${esc(e)}"><small>${esc(this.t(k))}</small><b>${esc(v == null ? "–" : this.w(Math.abs(v)))}</b><i>${esc(sub || "")}</i></button>`;
    if (c.solar.length) { const l = c.solar.map((e) => this._live(e)), ok = l.filter((v) => v != null); h.push(box("v_solar", ok.length ? ok.reduce((a, b) => a + b, 0) : null, l.length > 1 && ok.length ? l.map((v) => this.w(v)).join(" + ") : "", c.solar[0])); }
    if (c.house) h.push(box("v_house", this._live(c.house), "", c.house));
    if (c.battery) { const v = this._live(c.battery, c.battery_flip), l = this._live(c.level); h.push(box("v_battery", v, this.t(v == null || Math.abs(v) < 20 ? "still" : v > 0 ? "charging" : "giving", l == null ? "" : `${this.n(l, 0)} %`).replace(/, $/, ""), c.battery)); }
    if (c.grid) { const v = this._live(c.grid, c.grid_flip); h.push(box("v_grid", v, v == null ? "" : this.t(Math.abs(v) < 20 ? "even" : v > 0 ? "buying" : "selling"), c.grid)); }
    return h.join("") || `<p class="muted">–</p>`;
  }
  _fmt(s) { return this._hass.formatEntityState ? this._hass.formatEntityState(s) : `${s.state} ${s.attributes.unit_of_measurement || ""}`.trim(); }
  /* Everything the inverter itself reports. Its sensors are found over the device of the linked solar sensors. */
  _ids(l) { const E = this._hass.entities || {}; return [...new Set(l.map((e) => E[e]?.device_id).filter(Boolean))]; }
  _inverters() { return this._device(this._ids(this._s.settings.solar), "invT"); }
  /* The same for the battery, unless it is the inverter that reports it. And how much fits in. */
  _battery() {
    const c = this._s.settings, z = this._s.facts.size, seen = this._ids(c.solar), h = this._device(this._ids([c.battery, c.level]).filter((x) => !seen.includes(x)), "batT", true);
    const t = z ? `<p style="margin:0 0 4px">${esc(this.t("size", this.n(z.now, 1)))}${z.before ? " " + esc(this.t("sizeB", this.n(z.before, 1))) : ""}</p><p class="sm muted">${esc(this.t("sizeN"))}</p>` : "";
    return h ? h.replace("</h2>", () => "</h2>" + t) : t ? `<section class="card wide"><h2>${esc(this.t("batT"))}</h2>${t}</section>` : "";
  }
  _device(ids, title, bat) {
    const c = this._s.settings, E = this._hass.entities || {}, S = this._hass.states;
    return ids.map((id) => {
      const dev = this._hass.devices?.[id], name = dev?.name_by_user || dev?.name || "", all = Object.keys(S).filter((e) => E[e]?.device_id === id && !E[e].hidden && /^(binary_)?sensor\./.test(e)).map((e) => S[e]); if (all.length < 3) return "";
      const short = (x) => { let n = x.attributes.friendly_name || x.entity_id; if (name && n.toLowerCase().startsWith(name.toLowerCase())) n = n.slice(name.length).trim() || n; n = n.replace(/_/g, " "); return n[0].toUpperCase() + n.slice(1); }, num = (x) => x.state !== "" && !isNaN(x.state), cls = (x) => x.attributes.device_class, big = (x) => { const k = x.state * ({ Wh: .001, MWh: 1000 }[x.attributes.unit_of_measurement] || 1); return `${this.n(k, k < 100 ? 1 : 0)} kWh`; };
      const by = (x, k) => S[x.replace(/power|leistung/, k)], find = (e, ks) => { for (const k of ks) { const f = by(e, k); if (f && f.entity_id !== e && E[f.entity_id]?.device_id === id && num(f)) return f; } return null; };
      const row = (n, l) => `<tr><th scope="row">${esc(n)}</th>${l.map((x) => `<td>${x ? `<button data-a="info" data-id="${esc(x.entity_id)}">${esc(this._fmt(x))}</button>` : "–"}</td>`).join("")}</tr>`, set = (e) => [S[e], find(e, ["voltage", "spannung"]), find(e, ["current", "strom"])];
      const mine = c.solar.filter((e) => S[e] && E[e]?.device_id === id), names = mine.map((e) => short(S[e]).split(" ")); while (names.length > 1 && names.every((n) => n.length > 1 && n[0] === names[0][0])) names.forEach((n) => n.shift());
      const parts = mine.map((e, i) => row(names[i].join(" "), set(e))), lines = all.filter((x) => /(^|_)power_(l|phase_?|p)([123]|[abc])(_\d+)?$/.test(x.entity_id.split(".")[1])).map((x) => { const k = x.entity_id.match(/_(?:l|phase_?|p)([123abc])(?:_\d+)?$/)[1], q = (w) => all.find((y) => cls(y) === w && new RegExp(`_(l|phase_?|p)${k}(_\\d+)?$`).test(y.entity_id) && num(y)); return row(`${this.t("invL")} ${k.toUpperCase()}`, [x, q("voltage"), q("current")]); });
      const head = `<tr><td></td>${["g_power", "g_voltage", "g_current"].map((k) => `<th scope="col">${esc(this.t(k))}</th>`).join("")}</tr>`, words = all.filter((x) => !num(x) && !["unknown", "unavailable", ""].includes(x.state) && cls(x) !== "timestamp").slice(0, bat ? 2 : 4), extra = bat ? all.filter((x) => num(x) && ["battery", "temperature"].includes(cls(x))).slice(0, 5) : [], kwh = all.filter((x) => cls(x) === "energy" && num(x) && +x.state > 0).filter((x, i, a) => a.findIndex((y) => y.state === x.state) === i).slice(0, 4);
      const G = ["power", "voltage", "current", "energy"], groups = [...G, "other"].map((g) => [g, all.filter((x) => (g === "other" ? !G.includes(cls(x)) : cls(x) === g))]).filter(([, l]) => l.length);
      return `<section class="card wide"><h2>${esc(this.t(title))}${name ? ` <span class="muted" style="font-weight:500">${esc(name)}</span>` : ""}</h2>${words.length || kwh.length || extra.length ? `<div class="vals">${[...words, ...extra, ...kwh].map((x) => `<button class="val" data-a="info" data-id="${esc(x.entity_id)}"><small>${esc(short(x))}</small><b>${esc(cls(x) === "energy" && num(x) ? big(x) : this._fmt(x))}</b></button>`).join("")}</div>` : ""}${parts.length || lines.length ? `<div class="tw"><table class="inv">${head}${parts.join("")}${lines.join("")}</table></div>` : ""}
        <button class="fold" data-a="fold" data-id="${esc(id)}" aria-expanded="${this._fold === id}">${esc(this.t("allR", all.length))}<span aria-hidden="true">${this._fold === id ? "−" : "+"}</span></button>${this._fold === id ? groups.map(([g, l]) => `<h3>${esc(this.t("g_" + g))}</h3><ul class="rd">${l.sort((a, b) => short(a).localeCompare(short(b))).map((x) => `<li><button data-a="info" data-id="${esc(x.entity_id)}"><span>${esc(short(x))}</span><b>${esc(this._fmt(x))}</b></button></li>`).join("")}</ul>`).join("") : ""}</section>`;
    }).join("");
  }
  _night(H, small) {
    const n = this._s.facts.night || {}, p = this._s.price; if (n.last == null) return `<h2>${esc(this.t("nightT"))}</h2><p class="muted" style="margin:0">${esc(this.t("n_learn"))}</p>`; const w = n.usual ?? n.last;
    return `<h2>${esc(this.t("nightT"))}</h2><p style="margin:0 0 10px">${esc(p == null ? this.t("nightK", this.w(w), this.n(w * 8.76, 0)) : this.t("nightY", this.w(w), this.money(w * 8.76 * p, 0)))}${p == null || w < 150 ? "" : " " + esc(this.t("save100", this.money(876 * p, 0)))}</p>${!small && Object.keys(n.weeks || {}).length > 12 ? `<div class="seg" role="group" style="margin-bottom:8px">${[["", "n60"], ["y", "n365"]].map(([v, k]) => `<button data-a="span" data-id="${v}" aria-pressed="${(this._yr || "") === v}">${esc(this.t(k))}</button>`).join("")}</div>` : ""}<div id="nights" data-h="${H}" style="min-height:${H}px"></div><p class="sm muted tip" id="ntip" aria-live="polite" style="margin:6px 0 0">${small ? "" : esc(this.t("nightN"))}</p>`;
  }
  /* Drawn after the page is there, because it needs the real width. */
  _chart() {
    const el = this.$("nights"); if (!el) return; const n = this._s.facts.night, W = Math.max(240, el.clientWidth), H = +el.dataset.h, cnt = W < 420 ? 30 : 60, yr = this._yr === "y" && n.weeks, rows = Object.entries(yr ? n.weeks : n.nights).slice(yr ? -53 : -cnt); if (!rows.length) return;
    const max = Math.max(...rows.map((r) => r[1]), n.usual || 0) * 1.12, L = 46, B = 24, y = (v) => 8 + (1 - v / max) * (H - B - 8), bw = (W - L) / rows.length, raw = max / 3, p10 = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * p10).find((k) => k >= raw), warn = this._s.warnings.find((f) => f.id === "night"); let g = "";
    for (let v = 0; v <= max; v += step) g += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".13"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${this.n(v, 0)}</text>`;
    const every = Math.ceil(66 / bw), bars = rows.map(([d, v], i) => { const x = L + i * bw, tip = `${yr ? this.t("week", this._date(d, true)) : this._date(d)}: ${this.w(v)}`, hot = warn && d >= warn.start; return `<g data-tip="${esc(tip)}"><title>${esc(tip)}</title><rect x="${x}" y="8" width="${bw}" height="${H - B - 8}" opacity="0"/><rect x="${x + bw * .14}" y="${y(v)}" width="${bw * .72}" height="${Math.max(1, y(0) - y(v))}" rx="${Math.min(3, bw * .2)}" fill="var(--${hot ? "poor" : "main"})"/>${(rows.length - 1 - i) % every ? "" : `<text x="${Math.min(W - 24, Math.max(L + 14, x + bw / 2))}" y="${H - 6}" text-anchor="middle">${esc(new Date(d + "T12:00").toLocaleDateString(this.loc, { day: "numeric", month: "short" }))}</text>`}</g>`; }).join("");
    const u = n.usual == null ? "" : `<line x1="${L}" x2="${W}" y1="${y(n.usual)}" y2="${y(n.usual)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/>`;
    el.innerHTML = `<svg class="nights" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img" aria-label="${esc(`${this.t("nightT")}: ${this.t("n_ok", this.w(n.last), this.w(n.usual))}`)}">${g}${bars}${u}</svg>`;
  }
  _bartip(e) {
    const y = e.target.closest?.("[data-day]"); if (y) { y.closest(".dy").querySelector(".dt").textContent = y.dataset.day; return; }
    const b = e.target.closest?.("[data-tip]"), q = this.$("ntip"); if (b && q) q.textContent = b.dataset.tip + (this._s.facts.night?.usual == null ? "" : `, ${this.t("usual")} ${this.w(this._s.facts.night.usual)}`); }
  _who() {
    const m = this._meters; if (!m) return `<div class="acts" style="margin-top:12px"><button class="btn" data-a="who" ${this._whoBusy ? "disabled" : ""}>${esc(this.t(this._whoBusy ? "whoB" : "who"))}</button></div>`;
    const top = Math.max(...m.map((r) => r.watts), 1);
    return `<h3 style="margin-top:18px">${esc(this.t("who"))}</h3>${m.length ? `<ul class="who">${m.map((r) => { const d = r.before == null ? 0 : r.watts - r.before, big = Math.abs(d) >= 5 && Math.abs(d) > .25 * Math.max(r.before, 1); return `<li><button data-a="info" data-id="${esc(r.entity_id)}"><span>${esc(this._plain(r.name))}${big ? ` <small class="${d > 0 ? "up" : ""}">${esc(this.t(d > 0 ? "more" : "less", this.w(Math.abs(d))))}</small>` : ""}</span><b>${esc(this.w(r.watts))}</b><i style="width:${Math.max(1, (r.watts / top) * 100)}%"></i></button></li>`; }).join("")}</ul>${this._noMeter(m)}<p class="sm muted" style="margin:10px 0 0">${esc(this.t("whoN"))}</p>` : `<p class="muted">${esc(this.t("whoE"))}</p>`}`;
  }
  _noMeter(m) { const all = this._houseN, rest = all == null ? 0 : all - m.reduce((a, r) => a + r.watts, 0); return rest >= 30 ? `<p style="margin:14px 0 0"><b>${esc(this.t("noMeter", this.w(all), this.w(Math.round(rest / 10) * 10)))}</b></p>` : ""; }
  _past() {
    const s = this._s, rows = s.past; if (!s.ready) return `<p class="muted" style="margin:0">${esc(this.t("sub_wait"))}</p>`;
    const span = (f) => (f.start.slice(0, 10) === f.end.slice(0, 10) ? this._date(f.start, true) : `${this._date(f.start, f.start.slice(0, 4) !== f.end.slice(0, 4))} – ${this._date(f.end, true)}`), len = (f) => (f.hours ? this.t("hours", f.hours) : f.days === 1 ? this.t("day1") : this.t("lasted", f.days));
    const more = (f) => (f.id === "battery" ? (this.de ? `${this.n(f.spare, 0)} kWh verkauft. Eine laufende Batterie hätte dir etwa ${this.n(f.kwh, 0)} kWh Einkauf erspart.` : `${this.n(f.spare, 0)} kWh sold. A working battery would have saved you buying about ${this.n(f.kwh, 0)} kWh.`) : f.id === "night" ? `${this.w(f.watts)} ${this.de ? "mehr als sonst" : "more than usual"}, ${this.n(f.kwh, 0)} kWh.${f.used_to ? " " + this.t("usedTo") : ""}` : f.id === "solar_part" ? `${this.n(f.ratio * 100, 0)} % ${this.de ? "des Erwarteten" : "of what I expect"}.${f.used_to ? " " + this.t("usedPart") : ""}` : f.id === "floor" || f.id === "device_more" ? `${this._more(f).replace(/^./, (x) => x.toUpperCase())}.${f.used_to ? " " + this.t("usedTo") : ""}` : "");
    const told = (f) => (f.told && f.id !== "device" ? this.t("told", this._date(f.told)) : "");
    const w = s.can_write, item = (f) => `<li>${FAM.icon[f.level]}<div><b>${esc(this._was(f))}</b><span>${esc(span(f))}</span><span>${esc([more(f), told(f)].filter(Boolean).join(" "))}</span><div class="acts">${w ? `<button class="btn" data-a="${f.noted ? "unnote" : "note"}" data-id="${esc(f.key)}">${esc(this.t(f.noted ? "unnote" : "note"))}</button>` : ""}${this._daysBtn(f)}</div></div><div class="am">${esc(len(f))}${f.money >= 1 ? `<span>≈ ${esc(this.money(f.money, 0))}</span>` : ""}</div>${this._open === f.key ? `<div style="grid-column:1/-1;min-width:0">${this._days(f)}</div>` : ""}</li>`;
    const fresh = rows.filter((f) => !f.noted), old = rows.filter((f) => f.noted), list = (l) => `<ul class="past">${l.map(item).join("")}</ul>`, since = s.since ? `<p class="sm muted" style="margin:10px 0 0">${esc(this.t("since", this._date(s.since, true)))}</p>` : "";
    const sum = rows.reduce((a, f) => a + (f.money || 0), 0), tot = rows.filter((f) => f.money >= 1).length > 1 ? `<p style="margin:0 0 8px"><b>${esc(this.t("total", this.money(sum, 0)))}</b></p>` : "";
    if (!rows.length) return `<p style="margin:0 0 8px">${esc(this.t(s.since ? "none" : "noPast"))}</p>${since}`;
    return `${tot}${fresh.length ? list(fresh) : `<p class="muted" style="margin:0">${esc(this.t("noNews"))}</p>`}${w && fresh.length > 1 ? `<button class="btn" style="margin-top:8px" data-a="noteall">${esc(this.t("noteAll"))}</button>` : ""}${old.length ? `<button class="fold" data-a="hist" aria-expanded="${!!this._hist}">${esc(this.t("hist", old.length))}<span aria-hidden="true">${this._hist ? "−" : "+"}</span></button>${this._hist ? list(old) + since : ""}` : since}`;
  }

  /* ---- dialogs ---- */
  _dlg(title, body, foot, form) {
    const top = `<div class="dh"><h2 id="dt">${esc(title)}</h2><button type="button" class="btn icon" data-a="close" aria-label="${esc(this.t("close"))}">✕</button></div>`;
    const x = `${top}<div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ""}`;
    this._d.innerHTML = form ? `<form data-form="${form}" novalidate style="display:contents">${x}</form>` : x;
    this._d.setAttribute("aria-labelledby", "dt"); if (!this._d.open) this._d.showModal(); this._d.querySelector(".db").scrollTop = 0;
  }
  _say(text, ok) { const f = this._d.querySelector(".df"); if (!f) return; let m = f.querySelector(".msg"); if (!m) { m = document.createElement("div"); m.setAttribute("role", "alert"); f.prepend(m); } m.className = "msg" + (ok ? " ok" : ""); m.textContent = text; }
  _reading(id) { if (!id) return ""; const s = this._hass.states[id]; if (!s) return `<small class="bad">${esc(this.t("notfound"))}</small>`; const v = s.entity_id.includes("button.") ? s.attributes.friendly_name || id : (this._hass.formatEntityState ? this._hass.formatEntityState(s) : s.state); return `<small class="rd">${esc(this.t("cur", v))}</small>`; }
  _choices(k) {
    if (k === "notify") { const e = Object.keys(this._hass.states).filter((x) => x.startsWith("notify.")).map((x) => [x, this._hass.states[x].attributes.friendly_name]), s = Object.keys(this._hass.services?.notify || {}).filter((x) => x !== "send_message" && x !== "notify").map((x) => ["notify." + x, x.replace(/_/g, " ")]); return [...e, ...s].filter(([x], i, a) => a.findIndex((y) => y[0] === x) === i).map(([x, n]) => `<option value="${esc(x)}">${esc(n || "")}</option>`).join(""); }
    const [doms, cls] = ENT[k], all = Object.values(this._hass.states).filter((s) => doms.includes(s.entity_id.split(".")[0])), fit = (s) => cls.includes(s.attributes.device_class) || (k === "level" ? s.attributes.unit_of_measurement === "%" : /^[kM]?W$/.test(s.attributes.unit_of_measurement || ""));
    return all.filter(fit).sort((a, b) => a.entity_id.localeCompare(b.entity_id)).slice(0, 1500).map((s) => `<option value="${esc(s.entity_id)}">${esc(s.attributes.friendly_name || "")}</option>`).join("");
  }
  _field(k, v) {
    const help = T["h_" + k] ? `<small>${esc(this.t("h_" + k))}</small>` : "", lab = `<span>${esc(this.t("f_" + k))}</span>`;
    if (CHECKS.has(k)) return `<label class="cb fl full"><input type="checkbox" name="${k}" ${v ? "checked" : ""}><span style="font-weight:400;margin:0">${esc(this.t("f_" + k))}</span></label>`;
    if (LISTS.has(k)) return `<div class="fl full" role="group" aria-label="${esc(this.t("f_" + k))}">${lab}${[...v, ""].slice(0, MOST[k]).map((x) => this._ent(k, x)).join("")}${k === "devices" ? this._cold(v) : ""}${help}</div>`;
    if (ENT[k]) return `<label class="fl full">${lab}${this._ent(k, v)}<span class="now" style="margin:0">${this._reading(v)}</span>${help}</label>`;
    const [a, b, u] = RANGE[k]; return `<label class="fl">${lab}<span class="un" style="font-weight:400;margin:0">${this._num(k, a, b, v, k === "price" && this._s.price_auto != null ? `placeholder="${this.n(this._s.price_auto, 4)}"` : "")}${esc(u || this._s.currency)}</span>${help}</label>`;
  }
  /* Meters whose name says that something cold hangs on them. */
  _cold(v) { const l = Object.values(this._hass.states).filter((s) => s.attributes.device_class === "power" && /freez|fridge|refriger|gefrier|kühl|kuehl|tiefk|frigo|congel|vries|koelk/i.test(s.entity_id + " " + (s.attributes.friendly_name || "")) && !v.includes(s.entity_id)).slice(0, 5); return l.length ? `<small>${esc(this.t("foundD"))}</small><div class="acts" style="margin:6px 0">${l.map((s) => `<button type="button" class="btn" style="min-height:38px;padding:5px 14px;white-space:normal" data-a="cold" data-id="${esc(s.entity_id)}">+ ${esc(this._plain(s.attributes.friendly_name || s.entity_id))}</button>`).join("")}</div>` : ""; }
  _num(k, a, b, v, extra = "") { return `<input class="in" inputmode="${a < 0 ? "text" : "decimal"}" autocomplete="off" data-num name="${k}" data-min="${a}" data-max="${b}" value="${v == null ? "" : this.de ? String(v).replace(".", ",") : v}" ${extra}>`; }
  _numBad(i) {
    const v = numOf(i), a = +i.dataset.min, b = +i.dataset.max, bad = v !== null && !(v >= a && v <= b && (!i.dataset.whole || Number.isInteger(v)));
    i.setCustomValidity(bad ? this.t(i.dataset.whole ? "numWhole" : "numRange", this.n(a), this.n(b)) : ""); if (bad) i.addEventListener("input", () => i.setCustomValidity(""), { once: true }); return bad;
  }
  _ent(k, v) { return `<input class="in" name="${k}" list="l-${k}" value="${esc(v)}" placeholder="${ENT[k][0][0]}. …" autocomplete="off" spellcheck="false" autocapitalize="off" ${LISTS.has(k) ? `aria-label="${esc(this.t("f_" + k))}"` : ""}>`; }
  async _setup() {
    const c = { ...this._s.settings }, got = [];
    if (!this._s.linked) try {
      const p = await this._hass.callWS({ type: "energy/get_prefs" }), sun = [], put = (k, e) => { if (e && !c[k] && this._hass.states[e]) { c[k] = e; got.push(e); } };
      for (const x of p.energy_sources || []) { if (x.type === "solar" && this._hass.states[x.stat_rate]) sun.push(x.stat_rate); if (x.type === "battery") { put("battery", x.stat_rate); put("level", x.stat_soc); } if (x.type === "grid") put("grid", x.stat_rate); }
      if (sun.length) { c.solar = sun.slice(0, 6); got.push(...c.solar); }
    } catch (e) { /* no Energy dashboard */ }
    const body = Object.entries(FIELDS).map(([s, ks]) => `<details ${ks.some((k) => (Array.isArray(c[k]) ? c[k].length : c[k])) || s === "solar" ? "open" : ""}><summary>${esc(this.t("s_" + s))}</summary><div class="fg">${ks.map((k) => this._field(k, c[k])).join("")}</div></details>`).join("");
    this._dlg(this.t("sensors"), `${body}${Object.keys(ENT).filter((k) => k !== "notify").map((k) => `<datalist id="l-${k}">${this._choices(k)}</datalist>`).join("")}<details><summary>${esc(this.t("s_keep"))}</summary><div class="acts">${this._s.linked ? `<button type="button" class="btn" data-a="export">${esc(this.t("exp"))}</button>` : ""}<button type="button" class="btn" data-a="import">${esc(this.t("imp"))}</button></div><p class="sm muted" style="margin:8px 0 0">${esc(this.t("impH"))}</p></details>`, `<button type="button" class="btn" data-a="close">${esc(this.t("cancel"))}</button><button class="btn go">${esc(this.t("save"))}</button>`, "setup");
    if (got.length) this._say(this.t("auto", got.map((e) => this._hass.states[e].attributes.friendly_name || e).join(", ")), true);
  }
  _msgForm() {
    const c = this._s.settings;
    this._dlg(this.t("msgT"), `<p>${esc(this.t("msgP"))}</p><div class="fg">${["notify", "notify_clear", "remind", "summary"].map((k) => this._field(k, c[k])).join("")}</div><datalist id="l-notify">${this._choices("notify")}</datalist>`, `<button type="button" class="btn" data-a="test" style="margin-right:auto">${esc(this.t("msgTest"))}</button><button type="button" class="btn" data-a="close">${esc(this.t("cancel"))}</button><button class="btn go">${esc(this.t("save"))}</button>`, "msg");
  }
  _help() {
    const L = this.de ? 1 : 0, w = this._s?.can_write, ln = (u, l) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(this.t(l))}</a>`;
    this._dlg(this.t("help"), `<div class="faces">${["good", "fair", "poor", "unknown"].map((l) => `<span><img src="/stromwaechter_static/mascot/${l}.svg" alt="">${esc(this.t(l))}</span>`).join("")}</div><p>${esc(this.t("faceNote"))}</p>
      <h2 style="margin-top:18px">${esc(this.t("howT"))}</h2>${[...HOW, [FAM.TX.swapQ, FAM.TX.swap, "", ""], [FAM.TX.howQ, FAM.TX.how, "", ""]].map((q) => `<details><summary>${esc(q[0][L])}</summary><ol>${q[1][L].map((s) => `<li>${esc(s)}</li>`).join("")}</ol>${q[2] && w ? `<button type="button" class="btn" data-a="${q[2]}">${esc(q[3][L])}</button>` : ""}</details>`).join("")}
      <h2 style="margin-top:22px">${esc(this.t("safeT"))}</h2><ul style="padding-left:20px;margin:0">${this.t("safeL").map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
      <h2 style="margin-top:22px">${esc(this.t("warnT"))}</h2>${Object.values(WARN).map((x) => `<h3>${esc(x[L][0])}</h3><p>${esc(x[L][2])} ${esc(x[L][1])}</p>`).join("")}
      <p class="sm muted" style="margin-top:16px">${esc(this.t("using", "Stromwächter " + (this._version || "")))}</p><p class="links">${ln(L ? GH + "/blob/main/README.de.md" : GH, "guide")}${ln(GH + "/blob/main/CHANGELOG.md", "news")}${ln(GH + "/issues", "bug")}${ln("https://buymeacoffee.com/dstasiak", "coffee")}${ln("https://paypal.biz/DanStasiak", "paypal")}</p>`);
  }

  /* ---- actions ---- */
  _flash(bad, text) { this._note = [bad, text]; this._render(); clearTimeout(this._nt); this._nt = setTimeout(() => { this._note = null; this._render(); }, 9000); }
  _row(key) { return [...this._s.warnings, ...this._s.known].find((f) => f.key === key); }
  async _click(e) {
    const b = e.target.closest("[data-a]"); if (!b) { if (e.target === this._d) this._d.close(); return; }
    const id = b.dataset.id;
    switch (b.dataset.a) {
      case "own": window.open(`${location.pathname}?window`, "stromwaechter", "popup,width=1180,height=900"); break;
      case "close": this._d.close(); break;
      case "setup": this._setup(); break;
      case "msg": this._msgForm(); break;
      case "test": { const l = [...this._d.querySelectorAll("[name=notify]")].map((i) => i.value.trim()).filter(Boolean); if (!l.length) { this._say(this.t("no_target")); break; } b.disabled = true; try { const r = await this._ws("test_message", { targets: l }); this._say(r.failed.length ? this.t("msgFail", r.failed.join(", ")) : this.t("msgSent"), !r.failed.length); } catch (x) { this._say(this._err(x)); } b.disabled = false; break; }
      case "ai": this._ai[id] = { busy: true }; this._render(); try { const r = await this._ws("ask_ai", { key: id, language: this.de ? "de" : "en" }), f = this._row(id); if (f) f.ai = r; this._ai[id] = {}; } catch (x) { this._ai[id] = { fail: this._err(x) }; } this._render(); break;
      case "copy": { const f = this._row(id); try { await navigator.clipboard.writeText(f.ai.letter); this._copied = id; this._render(); setTimeout(() => { this._copied = ""; this._render(); }, 4000); } catch (x) { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling); const q = getSelection(); q.removeAllRanges(); q.addRange(r); } break; }
      case "known": case "unknow": try { await this._ws("known", { key: id, undo: b.dataset.a === "unknow" }); } catch (x) { this._flash(true, this._err(x)); } break;
      case "note": case "unnote": case "noteall": try { await this._ws("noted", { keys: b.dataset.a === "noteall" ? this._s.past.filter((f) => !f.noted).map((f) => f.key) : [id], undo: b.dataset.a === "unnote" }); } catch (x) { this._flash(true, this._err(x)); } break;
      case "could": this._cld = !this._cld; this._render(); break;
      case "mon": this._mon = id; this._render(); break;
      case "span": this._yr = id; this._render(); this._chart(); break;
      case "days": if (this._open === id) { this._open = ""; this._render(); break; } try { this._dd = await this._ws("days", { key: id }); this._open = id; this._render(); } catch (x) { this._flash(true, this._err(x)); } break;
      case "nums": { const f = this._row(id) || this._s.past.find((x) => x.key === id), t = f && this._numbers(f); if (!t) break; try { await navigator.clipboard.writeText(t); this._copied = "#" + id; this._render(); setTimeout(() => { this._copied = ""; this._render(); }, 4000); } catch (x) { this._dlg(this.t("nums"), `<textarea class="in" readonly rows="14" style="font:13px/1.5 monospace">${esc(t)}</textarea>`, ""); this._d.querySelector("textarea").select(); } break; }
      case "cold": { const l = [...this._d.querySelectorAll("[name=devices]")], i = l.find((x) => !x.value.trim()); if (i) { i.value = id; this._input({ target: i }); b.remove(); } break; }
      case "import": { const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = async () => { let d; try { d = JSON.parse(await i.files[0].text()); } catch (x) { d = {}; } this._say(this.t("sub_wait"), true); try { await this._ws("restore", { data: d && typeof d === "object" && !Array.isArray(d) ? d : {} }); this._d.close(); this._flash(false, this.t("impOk")); } catch (x) { this._say(this._err(x)); } }; i.click(); break; }
      case "hist": this._hist = !this._hist; this._render(); break;
      case "turn": b.disabled = true; try { await this._ws("save_settings", { data: { ...this._s.settings, [id]: !this._s.settings[id] } }); } catch (x) { this._flash(true, this._err(x)); } break;
      case "who": this._whoBusy = true; this._render(); try { const r = await this._ws("night"); this._meters = r.meters; this._houseN = r.house; } catch (x) { this._flash(true, this._err(x)); } this._whoBusy = false; this._render(); break;
      case "info": this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: id } })); break;
      case "fold": this._fold = this._fold === id ? "" : id; this._render(); break;
      case "open": FAM.open("/stromwaechter"); break;
      case "export": try { const u = URL.createObjectURL(new Blob([JSON.stringify(await this._ws("export"), null, 1)], { type: "application/json" })), a = document.createElement("a"); a.href = u; a.download = `stromwaechter-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); } catch (x) { this._say(this._err(x)); } break;
      case "update": this._upMsg = "busy"; this._upd(); try { await this._hass.callService("update", "install", { entity_id: id }); this._upMsg = ""; } catch (x) { this._upMsg = "fail"; } this._upd(); break;
      case "restart": if (!this._sure) { this._sure = true; this._upd(); break; } this._sure = false; this._hass.callService("homeassistant", "restart", {}); this._upd(); break;
    }
  }
  _input(e) {
    const f = e.target; if (!f.list) return;
    if (!LISTS.has(f.name)) { const n = f.parentNode.querySelector(".now"); if (n) n.innerHTML = this._hass.states[f.value] ? this._reading(f.value) : ""; return; }
    const all = [...this._d.querySelectorAll(`[name=${f.name}]`)]; if (f.value && f === all[all.length - 1] && all.length < MOST[f.name]) f.insertAdjacentHTML("afterend", this._ent(f.name, ""));
  }
  async _submit(f) {
    const go = f.querySelector(".btn.go"); if (go.disabled) return; const data = {}, bad = [...f.querySelectorAll("[data-num]")].find((i) => this._numBad(i));
    if (bad) { bad.closest("details")?.setAttribute("open", ""); bad.focus(); bad.reportValidity(); return; }
    go.disabled = true; this._note = null; if (f.dataset.form === "setup") this._say(this.t("sub_wait"), true);
    try {
      for (const i of f.querySelectorAll("[name]")) { if (LISTS.has(i.name)) continue; if ("num" in i.dataset && numOf(i) === null) { if (BLANK.includes(i.name)) data[i.name] = null; continue; } data[i.name] = i.type === "checkbox" ? i.checked : "num" in i.dataset ? numOf(i) : i.value.trim(); }
      for (const k of LISTS) if (f.querySelector(`[name=${k}]`)) data[k] = [...f.querySelectorAll(`[name=${k}]`)].map((i) => i.value.trim()).filter(Boolean);
      await this._ws("save_settings", { data: { ...this._s.settings, ...data } }); this._meters = null; this._d.close();
    } catch (x) { go.disabled = false; this._say(this._err(x)); }
  }
  _key(e) { if (this._d.open || e.ctrlKey || e.metaKey || e.altKey || !this._s) return; const p = e.composedPath()[0]; if (/^(INPUT|SELECT|TEXTAREA)$/.test(p?.tagName || "") || p?.isContentEditable) return; if (e.key === "?") { e.preventDefault(); this._help(); } }
}
if (!customElements.get("stromwaechter-panel")) customElements.define("stromwaechter-panel", StromwaechterPanel);
export { StromwaechterPanel, FAM, esc };

/* LifeAdmin MY — static, no tracking. All personal data stays in localStorage. */
(function () {
  "use strict";

  var main = document.getElementById("main");
  var DATA = null;
  var STORE_KEY = "malaysiaadult.v1"; // old name kept: changing it would wipe saved checklists
  var LANGS = { en: "English", ms: "Bahasa Melayu", zh: "简体中文" };
  // UI text lives in i18n.js; states matter where rules are set per state (e.g. Muslim family law).
  var LANG, T, REGION_LABEL, RELIGION_LABEL, STATE_LABEL; // set by setLang()
  var DAY = 86400000;
  var SOON_DAYS = 3 * 365; // "coming up" horizon

  /* ---------- storage (never required for the page to work) ---------- */
  function load() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      var s = raw ? JSON.parse(raw) : null;
      if (s && typeof s === "object") return { people: s.people || [], done: s.done || {}, filters: s.filters || {}, lang: s.lang };
    } catch (e) { /* storage blocked or corrupt */ }
    return { people: [], done: {}, filters: {} };
  }
  function save() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  var state = load();

  /* ---------- language ---------- */
  function merge(en, lang) {
    var out = {};
    Object.keys(en).forEach(function (k) { out[k] = en[k]; });
    Object.keys(lang).forEach(function (k) {
      out[k] = (en[k] && typeof en[k] === "object" && !Array.isArray(en[k])) ? merge(en[k], lang[k]) : lang[k];
    });
    return out;
  }
  function setLang(code) {
    if (!LANGS[code]) code = "en";
    LANG = code;
    T = merge(window.I18N.en, window.I18N[code]);
    REGION_LABEL = T.region; RELIGION_LABEL = T.religion; STATE_LABEL = T.state;
    document.documentElement.lang = T.htmlLang;
    document.title = T.docTitle;
    document.querySelectorAll("[data-i18n]").forEach(function (n) { n.textContent = T[n.getAttribute("data-i18n")]; });
    var sel = document.getElementById("lang");
    sel.value = code;
    sel.setAttribute("aria-label", T.langLabel);
    if (DATA) setFooterMeta();
  }
  // Item text in the current language; English fills anything not translated.
  function localize(item) {
    var t = item.i18n && item.i18n[LANG];
    if (!t) return item;
    var o = {};
    Object.keys(item).forEach(function (k) { o[k] = item[k]; });
    Object.keys(t).forEach(function (k) { o[k] = t[k]; });
    o.when = merge(item.when, t.when || {});
    if (t.fees) o.fees = item.fees.map(function (f, i) { return merge(f, t.fees[i]); });
    return o;
  }
  function stageText(s) { var x = T.stage[s.id] || []; return { title: x[0] || s.title, ages: x[1] || s.ages }; }
  function contentNote() { return T.contentNote ? el("p", { class: "content-note" }, [icon("info"), el("span", { text: T.contentNote })]) : null; }
  // Small inline SVG icons (decorative: hidden from screen readers; the text beside them carries the meaning).
  var ICONS = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>'
  };
  function icon(name, cls) {
    var n = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    n.setAttribute("viewBox", "0 0 24 24"); n.setAttribute("fill", "none"); n.setAttribute("stroke", "currentColor");
    n.setAttribute("stroke-width", "2"); n.setAttribute("stroke-linecap", "round"); n.setAttribute("stroke-linejoin", "round");
    n.setAttribute("aria-hidden", "true"); n.setAttribute("class", cls || "icon");
    n.innerHTML = ICONS[name];
    return n;
  }
  function setFooterMeta() {
    document.getElementById("footer-meta").textContent = T.footerMeta(DATA.items.length, fmtDate(DATA.last_verified));
  }

  /* ---------- helpers ---------- */
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  // Render text with bare URLs turned into links (content is plain text from YAML).
  function linkify(text) {
    var frag = document.createDocumentFragment();
    var re = /\b((?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:gov\.my|com\.my|gov\.uk)(?:\/[^\s)]*)?)/gi;
    var last = 0, m;
    while ((m = re.exec(text))) {
      frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      var url = m[1].replace(/[.,;]$/, "");
      var href = /^https?:/.test(url) ? url : "https://" + url;
      frag.appendChild(el("a", { href: href, rel: "noopener", target: "_blank" }, [url]));
      last = m.index + url.length;
    }
    frag.appendChild(document.createTextNode(text.slice(last)));
    return frag;
  }
  function p(text, cls) { var n = el("p", { class: cls }); n.appendChild(linkify(String(text))); return n; }
  function li(text) { var n = el("li"); n.appendChild(linkify(String(text))); return n; }
  function fmtDate(iso) {
    var d = new Date(iso + "T00:00:00");
    return isNaN(d) ? iso : d.toLocaleDateString(T.locale, { day: "numeric", month: "short", year: "numeric" });
  }
  function matchesFilters(item, region, religion, st) {
    var a = item.applies_to;
    if (region && a.region.indexOf(region) === -1) return false;
    if (st && a.state && a.state.indexOf(st) === -1) return false;
    if (religion && a.religion.indexOf("all") === -1 && a.religion.indexOf(religion) === -1) return false;
    return true;
  }
  function stageOf(id) { return DATA.stages.filter(function (s) { return s.id === id; })[0]; }
  function feeSummary(item) {
    var f = item.fees[0];
    return f ? f.label + ": " + f.amount : "";
  }

  /* ---------- item card ---------- */
  function itemCard(item, open) {
    item = localize(item);
    var a = item.applies_to;
    var chips = el("div", { class: "chips" }, [
      el("span", { class: "chip" }, [a.region.map(function (r) { return REGION_LABEL[r]; }).join(" · ")]),
      a.religion.indexOf("all") === -1 ? el("span", { class: "chip" }, [T.only(a.religion.map(function (r) { return RELIGION_LABEL[r]; }).join(", "))]) : null,
      a.state ? el("span", { class: "chip state" }, [a.state.map(function (x) { return STATE_LABEL[x]; }).join(", ")]) : null,
      item.fees[0] ? el("span", { class: "chip fee" }, [feeSummary(item)]) : null
    ]);
    var summary = el("summary", null, [
      el("div", { class: "item-title" }, [el("span", { text: item.title }), icon("chevron", "chev")]),
      el("div", { class: "item-deadline" }, [icon("clock"), el("span", { text: item.when.deadline })]),
      chips
    ]);

    var body = el("div", { class: "item-body" });
    if (a.state) {
      body.appendChild(el("p", { class: "state-note", text: T.stateNote(a.state.map(function (x) { return STATE_LABEL[x]; }).join(", ")) }));
    }
    body.appendChild(el("h3", { text: T.hWhen }));
    body.appendChild(p(item.when.trigger));
    if (item.when.if_late) body.appendChild(p(T.ifLate + item.when.if_late, "late"));
    body.appendChild(el("h3", { text: T.hWhere }));
    body.appendChild(p(item.agency));
    body.appendChild(p(item.where_how));
    if (item.who_can_apply) {
      body.appendChild(el("h3", { text: T.hWho }));
      body.appendChild(el("ul", null, item.who_can_apply.map(li)));
    }
    body.appendChild(el("h3", { text: T.hDocs }));
    body.appendChild(el("ul", null, item.documents.map(li)));
    body.appendChild(el("h3", { text: T.hFees }));
    body.appendChild(el("table", { class: "fees-table" }, [el("tbody", null, item.fees.map(function (f) {
      return el("tr", null, [el("td", { text: f.label }), el("td", { text: f.amount })]);
    }))]));
    if (item.notes && item.notes.length) {
      body.appendChild(el("h3", { text: T.hNotes }));
      body.appendChild(el("ul", null, item.notes.map(li)));
    }
    body.appendChild(el("h3", { text: T.hSource }));
    body.appendChild(el("ul", null, item.sources.map(function (s) {
      return el("li", null, [el("a", { href: s.url, rel: "noopener", target: "_blank" }, [s.title])]);
    })));
    body.appendChild(el("p", { class: "verified" }, [
      T.verified + fmtDate(item.last_verified) + " · ",
      el("a", { class: "permalink", href: "#/item/" + item.id }, [T.permalink])
    ]));

    return el("details", { class: "item", id: "item-" + item.id, open: open ? "" : null }, [summary, body]);
  }

  /* ---------- views ---------- */
  function viewTimeline(focusId) {
    var f = state.filters;
    var frag = document.createDocumentFragment();
    frag.appendChild(el("h1", { text: T.timelineH1 }));
    frag.appendChild(el("p", { class: "lead", text: T.timelineLead }));
    var note = contentNote(); if (note) frag.appendChild(note);

    var regionSel = el("select", { id: "f-region", onchange: function () { f.region = this.value; save(); render(); } },
      [el("option", { value: "" }, [T.allRegions])].concat(Object.keys(REGION_LABEL).map(function (k) {
        return el("option", { value: k, selected: f.region === k ? "" : null }, [REGION_LABEL[k]]);
      })));
    var relSel = el("select", { id: "f-religion", onchange: function () { f.religion = this.value; save(); render(); } }, [
      el("option", { value: "" }, [RELIGION_LABEL.all]),
      el("option", { value: "muslim", selected: f.religion === "muslim" ? "" : null }, [RELIGION_LABEL.muslim]),
      el("option", { value: "non-muslim", selected: f.religion === "non-muslim" ? "" : null }, [RELIGION_LABEL["non-muslim"]])
    ]);
    var stateSel = el("select", { id: "f-state", onchange: function () { f.state = this.value; save(); render(); } },
      [el("option", { value: "" }, [T.allStates])].concat(Object.keys(STATE_LABEL).map(function (k) {
        return el("option", { value: k, selected: f.state === k ? "" : null }, [STATE_LABEL[k]]);
      })));
    var search = el("input", { type: "search", id: "f-q", placeholder: T.searchPh, value: f.q || "",
      oninput: function () { f.q = this.value; save(); renderResults(); } });
    frag.appendChild(el("div", { class: "filters" }, [
      el("label", { class: "field search" }, [T.fSearch, search]),
      el("label", { class: "field" }, [T.fWhere, regionSel]),
      el("label", { class: "field" }, [T.fReligion, relSel]),
      el("label", { class: "field search" }, [T.fState, stateSel])
    ]));
    frag.appendChild(el("div", { class: "toolbar" }, [
      el("button", { class: "btn small", type: "button", onclick: function () { window.print(); } }, [T.print])
    ]));
    var results = el("div", { id: "results" });
    frag.appendChild(results);
    main.replaceChildren(frag);

    function renderResults() {
      var query = (f.q || "").trim().toLowerCase();
      var count = 0;
      var out = document.createDocumentFragment();
      // Title/agency matches win; fall back to full text only when no title matches.
      // Search both English and the current language.
      function inTitle(it) { var l = localize(it); return (it.title + " " + it.agency + " " + l.title + " " + l.agency).toLowerCase().indexOf(query) !== -1; }
      function inText(it) {
        return [it, localize(it)].some(function (x) {
          return JSON.stringify([x.title, x.agency, x.where_how, x.documents, x.notes || [], x.when, x.fees]).toLowerCase().indexOf(query) !== -1;
        });
      }
      var visible = DATA.items.filter(function (it) { return matchesFilters(it, f.region, f.religion, f.state); });
      var matcher = !query ? null : (visible.some(inTitle) ? inTitle : inText);
      DATA.stages.forEach(function (s) {
        var items = visible.filter(function (it) {
          return it.stage === s.id && (!matcher || matcher(it));
        });
        count += items.length;
        if (query && !items.length) return;
        var sec = el("section", { class: "stage", id: "stage-" + s.id }, [
          el("div", { class: "stage-head" }, [el("h2", { text: stageText(s).title }), el("span", { class: "ages", text: stageText(s).ages })])
        ]);
        if (!items.length) sec.appendChild(el("p", { class: "stage-empty", text: T.stageEmpty }));
        items.forEach(function (it) { sec.appendChild(itemCard(it, it.id === focusId)); });
        out.appendChild(sec);
      });
      results.replaceChildren(el("p", { class: "result-count", text: T.count(count) }), out);
    }
    renderResults();
    if (focusId) {
      var target = document.getElementById("item-" + focusId);
      if (target) target.scrollIntoView({ block: "start" });
    }
  }

  function ageDays(dob) {
    var d = new Date(dob + "T00:00:00");
    return Math.floor((Date.now() - d.getTime()) / DAY);
  }
  function ageText(days) {
    if (days < 0) return T.notBorn;
    if (days < 60) return T.daysOld(days);
    var y = Math.floor(days / 365.25);
    if (y < 2) return T.monthsOld(Math.floor(days / 30.44));
    return T.yearsOld(y);
  }
  function windowText(w) {
    function t(d) { return d < 730 ? d + " days" : Math.round(d / 365.25) + " years"; }
    return "from age " + t(w.from) + " to " + t(w.to);
  }

  function viewChecklist() {
    var frag = document.createDocumentFragment();
    frag.appendChild(el("h1", { text: T.checklistH1 }));
    frag.appendChild(el("p", { class: "lead", text: T.checklistLead }));
    var note = contentNote(); if (note) frag.appendChild(note);
    frag.appendChild(el("p", { class: "privacy" }, [icon("lock"), el("span", { text: T.privacy })]));

    var form = el("form", { class: "card person-form", onsubmit: function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var person = { id: String(Date.now()), name: (fd.get("name") || "").trim() || T.me, dob: fd.get("dob"),
        region: fd.get("region"), religion: fd.get("religion"), state: fd.get("state") || "" };
      if (!person.dob) return;
      state.people.push(person); save(); render();
    } }, [
      el("label", { class: "field" }, [T.fName, el("input", { type: "text", name: "name", placeholder: T.namePh, maxlength: "40" })]),
      el("label", { class: "field" }, [T.fDob, el("input", { type: "date", name: "dob", required: "" })]),
      el("label", { class: "field" }, [T.fLives, el("select", { name: "region" }, Object.keys(REGION_LABEL).map(function (k) {
        return el("option", { value: k }, [REGION_LABEL[k]]);
      }))]),
      el("label", { class: "field" }, [T.fReligion, el("select", { name: "religion" }, [
        el("option", { value: "non-muslim" }, [RELIGION_LABEL["non-muslim"]]), el("option", { value: "muslim" }, [RELIGION_LABEL.muslim])
      ])]),
      el("label", { class: "field full" }, [T.fStateOpt, el("select", { name: "state" },
        [el("option", { value: "" }, [T.notSet])].concat(Object.keys(STATE_LABEL).map(function (k) {
          return el("option", { value: k }, [STATE_LABEL[k]]);
        })))]),
      el("div", { class: "full" }, [el("button", { class: "btn primary", type: "submit" }, [T.addPerson])])
    ]);
    frag.appendChild(form);

    if (state.people.length) {
      frag.appendChild(el("div", { class: "toolbar" }, [
        el("button", { class: "btn small", type: "button", onclick: function () { window.print(); } }, [T.print])
      ]));
    }
    state.people.forEach(function (person) { frag.appendChild(personCard(person)); });
    main.replaceChildren(frag);
  }

  function personCard(person) {
    var days = ageDays(person.dob);
    var groups = { due: [], soon: [], past: [], anytime: [] };
    DATA.items.forEach(function (it) {
      if (!it.in_checklist || !matchesFilters(it, person.region, person.religion, person.state)) return;
      var pa = it.person_age || {};
      if ((pa.min !== undefined && days < pa.min) || (pa.max !== undefined && days > pa.max)) return;
      var w = it.age_window;
      if (it.when_needed || !w) { groups.anytime.push({ it: it }); return; }
      if (days >= w.from && days <= w.to) groups.due.push({ it: it, w: w });
      else if (days < w.from && w.from - days <= SOON_DAYS) groups.soon.push({ it: it, w: w, inDays: w.from - days });
      else if (days > w.to) groups.past.push({ it: it, w: w });
    });
    groups.soon.sort(function (a, b) { return a.inDays - b.inDays; });

    var card = el("section", { class: "card" }, [
      el("div", { class: "person-head" }, [
        el("div", null, [
          el("h2", { text: person.name }),
          el("div", { class: "person-meta", text: [ageText(days), REGION_LABEL[person.region], person.state ? STATE_LABEL[person.state] : null, RELIGION_LABEL[person.religion]].filter(Boolean).join(" · ") })
        ]),
        el("button", { class: "btn small", type: "button", onclick: function () {
          if (!window.confirm(T.confirmRemove(person.name))) return;
          state.people = state.people.filter(function (x) { return x.id !== person.id; });
          Object.keys(state.done).forEach(function (k) { if (k.indexOf(person.id + ":") === 0) delete state.done[k]; });
          save(); render();
        } }, [T.remove])
      ])
    ]);

    function task(entry, badge) {
      var it = localize(entry.it), key = person.id + ":" + it.id, done = !!state.done[key];
      var box = el("input", { type: "checkbox", "aria-label": T.markDone + it.title, checked: done ? "" : null, onchange: function () {
        if (this.checked) state.done[key] = new Date().toISOString().slice(0, 10); else delete state.done[key];
        save(); render();
      } });
      var sub = it.when.deadline;
      if (entry.inDays !== undefined) sub = T.startsIn(entry.inDays < 60 ? T.days(entry.inDays) : T.months(Math.round(entry.inDays / 30.44))) + " · " + sub;
      return el("div", { class: "task" + (done ? " done" : "") }, [box, el("div", null, [
        el("div", { class: "t-title" }, [el("a", { href: "#/item/" + it.id }, [it.title]), badge && !done ? el("span", { class: "badge " + badge[0], text: badge[1] }) : null]),
        el("div", { class: "t-sub", text: sub })
      ])]);
    }
    function group(title, list, badge, emptyText) {
      card.appendChild(el("div", { class: "group-title", text: title }));
      if (!list.length) { card.appendChild(el("p", { class: "empty", text: emptyText })); return; }
      list.forEach(function (e) { card.appendChild(task(e, badge)); });
    }
    group(T.gDue, groups.due, ["due", T.bDue], T.eDue);
    group(T.gSoon, groups.soon, ["soon", T.bSoon], T.eSoon);
    if (groups.past.length) group(T.gPast, groups.past, ["past", T.bPast], "");
    if (groups.anytime.length) {
      // Kept collapsed: these only matter if the situation comes up.
      var later = el("details", { class: "later" }, [el("summary", { class: "group-title", text: T.gAnytime(groups.anytime.length) })]);
      groups.anytime.forEach(function (e) { later.appendChild(task(e, null)); });
      card.appendChild(later);
    }
    return card;
  }

  function viewAbout() {
    var n = DATA.items.length;
    var frag = el("div", null, [
      el("h1", { text: T.aboutH1 }),
      el("p", { text: T.aboutP1 }),
      el("h2", { text: T.aboutH2Facts }),
      el("ul", null, T.aboutFacts.map(function (x) { return el("li", { text: x }); })),
      el("p", { text: T.aboutCount(n) }),
      el("h2", { text: T.aboutH2Privacy }),
      el("p", { text: T.aboutPrivacy }),
      el("h2", { text: T.aboutH2Mistake }),
      el("p", null, [el("a", { href: "https://github.com/jay8123-ctrl/malaysiaadult/issues/new", rel: "noopener" }, [T.aboutReport]), T.aboutReportTail])
    ]);
    main.replaceChildren(frag);
  }

  /* ---------- router ---------- */
  function render() {
    var hash = location.hash || "#/";
    var tab = "timeline";
    if (hash.indexOf("#/checklist") === 0) { tab = "checklist"; viewChecklist(); }
    else if (hash.indexOf("#/about") === 0) { tab = "about"; viewAbout(); }
    else if (hash.indexOf("#/item/") === 0) { viewTimeline(decodeURIComponent(hash.slice(7))); }
    else viewTimeline(null);
    document.querySelectorAll(".tabs a").forEach(function (a) {
      if (a.getAttribute("data-tab") === tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  // Print every card fully expanded, then restore.
  var reopened = [];
  window.addEventListener("beforeprint", function () {
    reopened = Array.prototype.filter.call(document.querySelectorAll("details.item"), function (d) { return !d.open; });
    reopened.forEach(function (d) { d.open = true; });
  });
  window.addEventListener("afterprint", function () { reopened.forEach(function (d) { d.open = false; }); reopened = []; });

  // Default: saved choice, else the browser's language.
  var nav = (navigator.language || "").toLowerCase();
  setLang(state.lang || (nav.indexOf("ms") === 0 ? "ms" : nav.indexOf("zh") === 0 ? "zh" : "en"));
  document.getElementById("lang").addEventListener("change", function () {
    state.lang = this.value; save(); setLang(state.lang); if (DATA) render();
  });

  fetch("data.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      DATA = d;
      setFooterMeta();
      window.addEventListener("hashchange", render);
      render();
    })
    .catch(function () {
      main.replaceChildren(el("p", { text: T.loadError }));
    });
})();

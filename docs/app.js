/* MalaysiaAdult — static, no tracking. All personal data stays in localStorage. */
(function () {
  "use strict";

  var main = document.getElementById("main");
  var DATA = null;
  var STORE_KEY = "malaysiaadult.v1";
  var REGION_LABEL = { peninsular: "Peninsular", sabah: "Sabah", sarawak: "Sarawak", overseas: "Overseas" };
  var RELIGION_LABEL = { all: "All", muslim: "Muslim", "non-muslim": "Non-Muslim" };
  // States matter where rules are set per state (e.g. Muslim family law).
  var STATE_LABEL = { johor: "Johor", kedah: "Kedah", kelantan: "Kelantan", melaka: "Melaka",
    "negeri-sembilan": "Negeri Sembilan", pahang: "Pahang", perak: "Perak", perlis: "Perlis",
    "pulau-pinang": "Pulau Pinang", sabah: "Sabah", sarawak: "Sarawak", selangor: "Selangor",
    terengganu: "Terengganu", wp: "Federal Territories (KL, Putrajaya, Labuan)" };
  var DAY = 86400000;
  var SOON_DAYS = 3 * 365; // "coming up" horizon

  /* ---------- storage (never required for the page to work) ---------- */
  function load() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      var s = raw ? JSON.parse(raw) : null;
      if (s && typeof s === "object") return { people: s.people || [], done: s.done || {}, filters: s.filters || {} };
    } catch (e) { /* storage blocked or corrupt */ }
    return { people: [], done: {}, filters: {} };
  }
  function save() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  var state = load();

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
    return isNaN(d) ? iso : d.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" });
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
    var a = item.applies_to;
    var chips = el("div", { class: "chips" }, [
      el("span", { class: "chip" }, [a.region.map(function (r) { return REGION_LABEL[r]; }).join(" · ")]),
      a.religion.indexOf("all") === -1 ? el("span", { class: "chip" }, [a.religion.map(function (r) { return RELIGION_LABEL[r]; }).join(", ") + " only"]) : null,
      a.state ? el("span", { class: "chip state" }, [a.state.map(function (x) { return STATE_LABEL[x]; }).join(", ")]) : null,
      item.fees[0] ? el("span", { class: "chip fee" }, [feeSummary(item)]) : null
    ]);
    var summary = el("summary", null, [
      el("div", { class: "item-title" }, [el("span", { text: item.title })]),
      el("div", { class: "item-deadline", text: "⏱ " + item.when.deadline }),
      chips
    ]);

    var body = el("div", { class: "item-body" });
    if (a.state) {
      body.appendChild(el("p", { class: "state-note", text: "Rules for this are set by each state. This item covers only: " +
        a.state.map(function (x) { return STATE_LABEL[x]; }).join(", ") +
        ". If you live in another state, check with your state's Islamic religious department or Syariah court." }));
    }
    body.appendChild(el("h3", { text: "When" }));
    body.appendChild(p(item.when.trigger));
    if (item.when.if_late) body.appendChild(p("If late: " + item.when.if_late, "late"));
    body.appendChild(el("h3", { text: "Where and how" }));
    body.appendChild(p(item.agency));
    body.appendChild(p(item.where_how));
    if (item.who_can_apply) {
      body.appendChild(el("h3", { text: "Who can apply" }));
      body.appendChild(el("ul", null, item.who_can_apply.map(li)));
    }
    body.appendChild(el("h3", { text: "Documents to bring" }));
    body.appendChild(el("ul", null, item.documents.map(li)));
    body.appendChild(el("h3", { text: "Fees" }));
    body.appendChild(el("table", { class: "fees-table" }, [el("tbody", null, item.fees.map(function (f) {
      return el("tr", null, [el("td", { text: f.label }), el("td", { text: f.amount })]);
    }))]));
    if (item.notes && item.notes.length) {
      body.appendChild(el("h3", { text: "Good to know" }));
      body.appendChild(el("ul", null, item.notes.map(li)));
    }
    body.appendChild(el("h3", { text: "Official source" }));
    body.appendChild(el("ul", null, item.sources.map(function (s) {
      return el("li", null, [el("a", { href: s.url, rel: "noopener", target: "_blank" }, [s.title])]);
    })));
    body.appendChild(el("p", { class: "verified" }, [
      "Last checked against the official source: " + fmtDate(item.last_verified) + " · ",
      el("a", { class: "permalink", href: "#/item/" + item.id }, ["Link to this item"])
    ]));

    return el("details", { class: "item", id: "item-" + item.id, open: open ? "" : null }, [summary, body]);
  }

  /* ---------- views ---------- */
  function viewTimeline(focusId) {
    var f = state.filters;
    var frag = document.createDocumentFragment();
    frag.appendChild(el("h1", { text: "Life admin timeline" }));
    frag.appendChild(el("p", { class: "lead", text: "Government processes and documents in Malaysia, in the order life brings them. Tap an item for documents, fees and the official link." }));

    var regionSel = el("select", { id: "f-region", onchange: function () { f.region = this.value; save(); render(); } },
      [el("option", { value: "" }, ["All regions"])].concat(Object.keys(REGION_LABEL).map(function (k) {
        return el("option", { value: k, selected: f.region === k ? "" : null }, [REGION_LABEL[k]]);
      })));
    var relSel = el("select", { id: "f-religion", onchange: function () { f.religion = this.value; save(); render(); } }, [
      el("option", { value: "" }, ["All"]),
      el("option", { value: "muslim", selected: f.religion === "muslim" ? "" : null }, ["Muslim"]),
      el("option", { value: "non-muslim", selected: f.religion === "non-muslim" ? "" : null }, ["Non-Muslim"])
    ]);
    var stateSel = el("select", { id: "f-state", onchange: function () { f.state = this.value; save(); render(); } },
      [el("option", { value: "" }, ["All states"])].concat(Object.keys(STATE_LABEL).map(function (k) {
        return el("option", { value: k, selected: f.state === k ? "" : null }, [STATE_LABEL[k]]);
      })));
    var search = el("input", { type: "search", id: "f-q", placeholder: "Search e.g. passport, MyKad, marriage", value: f.q || "",
      oninput: function () { f.q = this.value; save(); renderResults(); } });
    frag.appendChild(el("div", { class: "filters" }, [
      el("label", { class: "field search" }, ["Search", search]),
      el("label", { class: "field" }, ["Where it happens", regionSel]),
      el("label", { class: "field" }, ["Religion", relSel]),
      el("label", { class: "field search" }, ["State (for state-specific rules)", stateSel])
    ]));
    frag.appendChild(el("div", { class: "toolbar" }, [
      el("button", { class: "btn small", type: "button", onclick: function () { window.print(); } }, ["Print / save as PDF"])
    ]));
    var results = el("div", { id: "results" });
    frag.appendChild(results);
    main.replaceChildren(frag);

    function renderResults() {
      var query = (f.q || "").trim().toLowerCase();
      var count = 0;
      var out = document.createDocumentFragment();
      // Title/agency matches win; fall back to full text only when no title matches.
      function inTitle(it) { return (it.title + " " + it.agency).toLowerCase().indexOf(query) !== -1; }
      function inText(it) {
        return JSON.stringify([it.title, it.agency, it.where_how, it.documents, it.notes || [], it.when, it.fees]).toLowerCase().indexOf(query) !== -1;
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
          el("div", { class: "stage-head" }, [el("h2", { text: s.title }), el("span", { class: "ages", text: s.ages })])
        ]);
        if (!items.length) sec.appendChild(el("p", { class: "stage-empty", text: "Nothing verified for this stage yet — coming soon." }));
        items.forEach(function (it) { sec.appendChild(itemCard(it, it.id === focusId)); });
        out.appendChild(sec);
      });
      results.replaceChildren(el("p", { class: "result-count", text: count + " item" + (count === 1 ? "" : "s") + " shown" }), out);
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
    if (days < 0) return "not born yet";
    if (days < 60) return days + " day" + (days === 1 ? "" : "s") + " old";
    var y = Math.floor(days / 365.25);
    if (y < 2) return Math.floor(days / 30.44) + " months old";
    return y + " years old";
  }
  function windowText(w) {
    function t(d) { return d < 730 ? d + " days" : Math.round(d / 365.25) + " years"; }
    return "from age " + t(w.from) + " to " + t(w.to);
  }

  function viewChecklist() {
    var frag = document.createDocumentFragment();
    frag.appendChild(el("h1", { text: "My checklist" }));
    frag.appendChild(el("p", { class: "lead", text: "Add yourself or a family member. You'll see what's due now and what's coming up, based on age and where they live." }));
    frag.appendChild(el("p", { class: "privacy", text: "🔒 Names and dates are saved only in this browser on this device. Nothing is sent anywhere. Clearing your browser data removes them." }));

    var form = el("form", { class: "card person-form", onsubmit: function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var person = { id: String(Date.now()), name: (fd.get("name") || "").trim() || "Me", dob: fd.get("dob"),
        region: fd.get("region"), religion: fd.get("religion"), state: fd.get("state") || "" };
      if (!person.dob) return;
      state.people.push(person); save(); render();
    } }, [
      el("label", { class: "field" }, ["Name (only for you)", el("input", { type: "text", name: "name", placeholder: "e.g. Me, Baby Aina", maxlength: "40" })]),
      el("label", { class: "field" }, ["Date of birth (or due date)", el("input", { type: "date", name: "dob", required: "" })]),
      el("label", { class: "field" }, ["Lives in", el("select", { name: "region" }, Object.keys(REGION_LABEL).map(function (k) {
        return el("option", { value: k }, [REGION_LABEL[k]]);
      }))]),
      el("label", { class: "field" }, ["Religion", el("select", { name: "religion" }, [
        el("option", { value: "non-muslim" }, ["Non-Muslim"]), el("option", { value: "muslim" }, ["Muslim"])
      ])]),
      el("label", { class: "field full" }, ["State (optional — needed for state-specific rules such as Muslim marriage)", el("select", { name: "state" },
        [el("option", { value: "" }, ["Not set"])].concat(Object.keys(STATE_LABEL).map(function (k) {
          return el("option", { value: k }, [STATE_LABEL[k]]);
        })))]),
      el("div", { class: "full" }, [el("button", { class: "btn primary", type: "submit" }, ["Add person"])])
    ]);
    frag.appendChild(form);

    if (state.people.length) {
      frag.appendChild(el("div", { class: "toolbar" }, [
        el("button", { class: "btn small", type: "button", onclick: function () { window.print(); } }, ["Print / save as PDF"])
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
          if (!window.confirm("Remove " + person.name + " and their ticks from this browser?")) return;
          state.people = state.people.filter(function (x) { return x.id !== person.id; });
          Object.keys(state.done).forEach(function (k) { if (k.indexOf(person.id + ":") === 0) delete state.done[k]; });
          save(); render();
        } }, ["Remove"])
      ])
    ]);

    function task(entry, badge) {
      var it = entry.it, key = person.id + ":" + it.id, done = !!state.done[key];
      var box = el("input", { type: "checkbox", "aria-label": "Mark done: " + it.title, checked: done ? "" : null, onchange: function () {
        if (this.checked) state.done[key] = new Date().toISOString().slice(0, 10); else delete state.done[key];
        save(); render();
      } });
      var sub = it.when.deadline;
      if (entry.inDays !== undefined) sub = "Starts in about " + (entry.inDays < 60 ? entry.inDays + " days" : Math.round(entry.inDays / 30.44) + " months") + " · " + sub;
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
    group("Due now", groups.due, ["due", "Due now"], "Nothing due right now.");
    group("Coming up (next 3 years)", groups.soon, ["soon", "Soon"], "Nothing in the next 3 years from what we've verified so far.");
    if (groups.past.length) group("Should already be done", groups.past, ["past", "Check"], "");
    if (groups.anytime.length) {
      // Kept collapsed: these only matter if the situation comes up.
      var later = el("details", { class: "later" }, [el("summary", { class: "group-title", text: "If it comes up (" + groups.anytime.length + ")" })]);
      groups.anytime.forEach(function (e) { later.appendChild(task(e, null)); });
      card.appendChild(later);
    }
    return card;
  }

  function viewAbout() {
    var n = DATA.items.length;
    var frag = el("div", null, [
      el("h1", { text: "About this guide" }),
      el("p", { text: "MalaysiaAdult is a free public guide to the government processes Malaysians go through from birth to death: what to do, at what age, where, with which documents, and what it costs." }),
      el("h2", { text: "How we check facts" }),
      el("ul", null, [
        el("li", { text: "Every item is copied from the official government page linked under it, on the date shown." }),
        el("li", { text: "If we can't read the official source, the item stays hidden until we can." }),
        el("li", { text: "We re-check sources regularly, and again after each national Budget." })
      ]),
      el("p", { text: n + " verified items so far. More stages (pregnancy, school, EPF, tax, Muslim marriage and estates, state benefits) are being researched." }),
      el("h2", { text: "Privacy" }),
      el("p", { text: "No ads, no analytics, no cookies. The checklist is stored only in your browser (localStorage) and never leaves your device." }),
      el("h2", { text: "Found a mistake?" }),
      el("p", null, [el("a", { href: "https://github.com/jay8123-ctrl/malaysiaadult/issues/new", rel: "noopener" }, ["Report it on GitHub"]), " with the item name and the official page that shows the correct information."])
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

  fetch("data.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      DATA = d;
      document.getElementById("footer-meta").textContent =
        DATA.items.length + " verified items · most recent check " + fmtDate(DATA.last_verified);
      window.addEventListener("hashchange", render);
      render();
    })
    .catch(function () {
      main.replaceChildren(el("p", { text: "Could not load the guide data. Please refresh the page." }));
    });
})();

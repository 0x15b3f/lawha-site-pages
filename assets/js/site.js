/* لوحة / Lawha — site behaviour. No dependencies. */
(function () {
  "use strict";

  /* ---- theme ---- */
  var root = document.documentElement;
  var stored = null;
  try { stored = localStorage.getItem("lawha-theme"); } catch (e) {}
  if (stored === "dark" || stored === "light") root.setAttribute("data-theme", stored);
  else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    root.setAttribute("data-theme", "dark");
  }

  function syncThemeButtons() {
    var dark = root.getAttribute("data-theme") === "dark";
    document.querySelectorAll("[data-theme-toggle]").forEach(function (b) {
      b.setAttribute("aria-pressed", dark ? "true" : "false");
      var t = b.querySelector("[data-theme-label]");
      if (t) t.textContent = dark ? (b.dataset.labelLight || "Light") : (b.dataset.labelDark || "Dark");
    });
  }
  syncThemeButtons();

  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-theme-toggle]");
    if (!btn) return;
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("lawha-theme", next); } catch (e) {}
    syncThemeButtons();
  });

  /* ---- mobile nav ---- */
  var burger = document.querySelector("[data-burger]");
  if (burger) {
    burger.addEventListener("click", function () {
      var nav = document.querySelector(".s-nav");
      if (!nav) return;
      var open = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ---- copy buttons ---- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        resolve();
      } catch (err) { reject(err); }
    });
  }

  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-copy]");
    if (!btn) return;
    var target = btn.dataset.copy;
    var src = target ? document.querySelector(target) : btn.closest(".code") && btn.closest(".code").querySelector("pre");
    if (!src) return;
    var text = src.innerText;
    copyText(text).then(function () {
      var label = btn.querySelector("[data-copy-label]") || btn;
      var old = label.textContent;
      btn.classList.add("is-done");
      label.textContent = btn.dataset.copied || "Copied";
      setTimeout(function () {
        btn.classList.remove("is-done");
        label.textContent = old;
      }, 1600);
    }).catch(function () {
      var label = btn.querySelector("[data-copy-label]") || btn;
      label.textContent = btn.dataset.failed || "Copy failed";
    });
  });

  /* ---- tabs ---- */
  document.querySelectorAll("[data-tabs]").forEach(function (group) {
    var tabs = group.querySelectorAll('[role="tab"]');
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (t) { t.setAttribute("aria-selected", t === tab ? "true" : "false"); });
        var panelId = tab.getAttribute("aria-controls");
        group.querySelectorAll("[data-tabpanel]").forEach(function (p) {
          p.hidden = p.id !== panelId;
        });
      });
    });
  });

  /* ---- modals ---- */
  document.addEventListener("click", function (ev) {
    var opener = ev.target.closest("[data-modal-open]");
    if (opener) {
      var dlg = document.getElementById(opener.dataset.modalOpen);
      if (dlg && dlg.showModal) dlg.showModal();
      return;
    }
    var closer = ev.target.closest("[data-modal-close]");
    if (closer) {
      var d = closer.closest("dialog");
      if (d) d.close();
      return;
    }
    if (ev.target.tagName === "DIALOG") ev.target.close();
  });

  /* ---- dismissible alerts ---- */
  document.addEventListener("click", function (ev) {
    var x = ev.target.closest("[data-dismiss]");
    if (!x) return;
    var a = x.closest(".lw-alert");
    if (a) a.remove();
  });

  /* ---- filter chips ---- */
  document.querySelectorAll("[data-chips]").forEach(function (wrap) {
    wrap.addEventListener("click", function (ev) {
      var chip = ev.target.closest(".lw-chip");
      if (!chip || chip.dataset.static) return;
      chip.classList.toggle("is-on");
      var out = wrap.querySelector("[data-chips-out]");
      if (out) {
        var on = Array.prototype.map.call(wrap.querySelectorAll(".lw-chip.is-on"), function (c) {
          return c.dataset.value || c.textContent.trim();
        });
        out.textContent = on.length ? on.join(" · ") : "—";
      }
    });
  });

  /* ---- demo tables: search, sort, paginate ---- */
  document.querySelectorAll("[data-table-demo]").forEach(function (host) {
    var table = host.querySelector("table");
    if (!table) return;
    var tbody = table.tBodies[0];
    var rows = Array.prototype.slice.call(tbody.rows);
    var search = host.querySelector("[data-table-search]");
    var pager = host.querySelector("[data-table-pager]");
    var empty = host.querySelector("[data-table-empty]");
    var perPage = parseInt(host.dataset.perPage || "6", 10);
    var page = 1;
    var sortCol = -1;
    var sortDir = 1;

    function matches(row) {
      if (!search) return true;
      var q = search.value.trim().toLowerCase();
      if (!q) return true;
      return row.textContent.toLowerCase().indexOf(q) !== -1;
    }

    function render() {
      var visible = rows.filter(matches);
      var pages = Math.max(1, Math.ceil(visible.length / perPage));
      if (page > pages) page = pages;
      rows.forEach(function (r) { r.style.display = "none"; });
      visible.slice((page - 1) * perPage, page * perPage).forEach(function (r) { r.style.display = ""; });
      if (empty) empty.hidden = visible.length !== 0;
      if (pager) {
        pager.innerHTML = "";
        var info = document.createElement("span");
        info.textContent = host.dataset.labelOf ? host.dataset.labelOf.replace("{a}", visible.length) : visible.length + " rows";
        pager.appendChild(info);
        var box = document.createElement("div");
        box.className = "pages";
        for (var i = 1; i <= pages; i++) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "lw-page" + (i === page ? " is-on" : "");
          b.textContent = String(i);
          b.setAttribute("aria-label", "Page " + i);
          (function (n) { b.addEventListener("click", function () { page = n; render(); }); })(i);
          box.appendChild(b);
        }
        pager.appendChild(box);
      }
    }

    if (search) search.addEventListener("input", function () { page = 1; render(); });

    table.querySelectorAll("th[data-sort]").forEach(function (th, idx) {
      th.querySelector("button").addEventListener("click", function () {
        var col = parseInt(th.dataset.sort, 10);
        if (sortCol === col) sortDir = -sortDir; else { sortCol = col; sortDir = 1; }
        var sorted = rows.slice().sort(function (a, b) {
          var av = a.cells[col].dataset.value || a.cells[col].textContent.trim();
          var bv = b.cells[col].dataset.value || b.cells[col].textContent.trim();
          var an = parseFloat(av), bn = parseFloat(bv);
          if (!isNaN(an) && !isNaN(bn)) return (an - bn) * sortDir;
          return av.localeCompare(bv, "ar") * sortDir;
        });
        sorted.forEach(function (r) { tbody.appendChild(r); });
        rows = sorted;
        table.querySelectorAll("th").forEach(function (t) { t.removeAttribute("aria-sort"); });
        th.setAttribute("aria-sort", sortDir === 1 ? "ascending" : "descending");
        render();
      });
    });

    render();
  });


  /* ---- toast ---- */
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest("[data-toast]");
    if (!t) return;
    var box = t.parentElement.querySelector("[data-toast-box]") || document.querySelector("[data-toast-box]");
    if (!box) return;
    box.classList.add("is-on");
    clearTimeout(box._t);
    box._t = setTimeout(function () { box.classList.remove("is-on"); }, 2400);
  });

  /* ---- drawer ---- */
  document.addEventListener("click", function (ev) {
    var open = ev.target.closest("[data-drawer-open]");
    if (open) {
      var d = open.parentElement.querySelector(".lw-drawer") || document.querySelector(".lw-drawer");
      if (d && d.showModal) d.showModal();
      return;
    }
    var close = ev.target.closest("[data-drawer-close]");
    if (close) {
      var dlg = close.closest(".lw-drawer");
      if (dlg) dlg.close();
    }
  });


  /* ---- multi-step form ---- */
  document.addEventListener("click", function (ev) {
    var next = ev.target.closest("[data-step-next]");
    var prev = ev.target.closest("[data-step-prev]");
    if (!next && !prev) return;
    var form = ev.target.closest("[data-steps]");
    if (!form) return;
    var panels = form.querySelectorAll("[data-step-panel]");
    var dots = form.querySelectorAll("[data-step-dot]");
    var i = 0;
    panels.forEach(function (p, idx) { if (!p.hidden) i = idx; });
    var j = Math.min(panels.length - 1, Math.max(0, i + (next ? 1 : -1)));
    panels.forEach(function (p, idx) { p.hidden = idx !== j; });
    dots.forEach(function (d, idx) {
      d.classList.toggle("on", idx === j);
      d.classList.toggle("done", idx < j);
    });
  });

  /* ---- rich text toolbar ---- */
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-cmd]");
    if (!b) return;
    ev.preventDefault();
    var cmd = b.getAttribute("data-cmd");
    var editor = b.closest(".lw-editor");
    var body = editor && editor.querySelector(".lw-editor-body");
    if (!body) return;
    body.focus();
    if (cmd === "createLink") {
      var url = window.prompt("الرابط", "https://");
      if (url) document.execCommand("createLink", false, url);
    } else {
      document.execCommand(cmd, false, null);
    }
  });

  /* ---- library scroll spy ---- */
  var libNav = document.querySelector(".lib-nav");
  if (libNav) {
    var links = Array.prototype.slice.call(libNav.querySelectorAll("a[href^='#']"));
    var groups = links.map(function (l) { return document.querySelector(l.getAttribute("href")); }).filter(Boolean);
    var spy = function () {
      var y = window.pageYOffset + 96;
      var current = groups[0];
      groups.forEach(function (g) { if (g.getBoundingClientRect().top + window.pageYOffset <= y) current = g; });
      links.forEach(function (l) {
        l.classList.toggle("is-active", current && l.getAttribute("href") === "#" + current.id);
      });
    };
    window.addEventListener("scroll", spy, { passive: true });
    window.addEventListener("resize", spy);
    spy();
  }

  /* ---- batch 1: forms and feedback ---- */
  document.addEventListener("click", function (ev) {
    var pop = ev.target.closest("[data-pop]");
    document.querySelectorAll("[data-pop]").forEach(function (b) {
      if (b === pop) return;
      var other = document.querySelector(b.getAttribute("data-pop"));
      if (other) { other.hidden = true; b.setAttribute("aria-expanded", "false"); }
    });
    if (pop) {
      var box = document.querySelector(pop.getAttribute("data-pop"));
      if (box) {
        var open = box.hidden;
        box.hidden = !open;
        pop.setAttribute("aria-expanded", open ? "true" : "false");
      }
      ev.preventDefault();
    }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    document.querySelectorAll("[data-pop]").forEach(function (b) {
      var box = document.querySelector(b.getAttribute("data-pop"));
      if (box && !box.hidden) { box.hidden = true; b.setAttribute("aria-expanded", "false"); }
    });
  });

  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("[data-num]");
    if (!btn) return;
    var wrap = btn.closest(".lw-number");
    var input = wrap && wrap.querySelector("input");
    if (!input) return;
    var step = parseInt(btn.getAttribute("data-num"), 10) || 1;
    var min = input.min === "" ? -Infinity : parseFloat(input.min);
    var max = input.max === "" ? Infinity : parseFloat(input.max);
    var v = (parseFloat(input.value) || 0) + step;
    input.value = Math.min(max, Math.max(min, v));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  document.addEventListener("input", function (ev) {
    var ta = ev.target;
    if (!ta.id || !ta.maxLength || ta.maxLength < 0) return;
    var out = document.querySelector('[data-counter-for="' + ta.id + '"]');
    if (!out) return;
    var fmt = function (n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
    out.textContent = fmt(ta.value.length) + " من " + fmt(ta.maxLength);
  });

  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-toast-type]");
    if (!b) return;
    var box = b.parentElement.parentElement.querySelector("[data-toast-box]") || document.querySelector("[data-toast-box]");
    if (!box) return;
    box.textContent = b.getAttribute("data-msg") || "";
    box.className = "lw-toast " + b.getAttribute("data-toast-type");
    box.classList.add("is-on");
    clearTimeout(box._t2);
    box._t2 = setTimeout(function () { box.classList.remove("is-on"); }, 2600);
  });

  /* ---- library search ---- */
  var libSearch = document.getElementById("lib-search");
  if (libSearch) {
    var allDemos = Array.prototype.slice.call(document.querySelectorAll(".lib-group .demo"));
    var emptyNote = document.createElement("p");
    emptyNote.className = "lib-empty-note";
    emptyNote.textContent = libSearch.getAttribute("data-empty") || "لا يوجد مكوّن بهذا الاسم.";
    var host = document.querySelector(".lib");
    if (host) host.parentNode.appendChild(emptyNote);
    var runFilter = function () {
      var q = libSearch.value.trim().toLowerCase();
      var shown = 0;
      allDemos.forEach(function (d) {
        var hit = !q || d.textContent.toLowerCase().indexOf(q) !== -1;
        d.style.display = hit ? "" : "none";
        if (hit) shown++;
      });
      document.querySelectorAll(".lib-group").forEach(function (g) {
        var any = g.querySelector(".demo:not([style*='display: none'])");
        g.style.display = any ? "" : "none";
      });
      emptyNote.style.display = shown ? "none" : "block";
    };
    libSearch.addEventListener("input", runFilter);
  }


  /* ---- validation on blur (batch 1) ---- */
  var vForms = document.querySelectorAll("[data-validate]");
  Array.prototype.forEach.call(vForms, function (form) {
    var fields = Array.prototype.slice.call(form.querySelectorAll("[data-req]"));
    var summary = form.querySelector("[data-error-summary]");
    var list = form.querySelector("[data-error-list]");
    var check = function (f) {
      var out = form.querySelector("#" + f.id + "-e");
      var bad = !f.value.trim();
      if (!bad && f.hasAttribute("data-min") && parseFloat(f.value) < parseFloat(f.getAttribute("data-min"))) bad = true;
      if (!bad && f.hasAttribute("data-min") && isNaN(parseFloat(f.value))) bad = true;
      f.classList.toggle("has-error", bad);
      f.setAttribute("aria-invalid", bad ? "true" : "false");
      if (out) {
        out.hidden = !bad;
        out.textContent = bad ? (f.getAttribute("data-msg") || "") : "";
      }
      return !bad;
    };
    fields.forEach(function (f) {
      f.addEventListener("blur", function () { check(f); });
      f.addEventListener("input", function () {
        if (f.classList.contains("has-error")) check(f);
      });
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var bad = fields.filter(function (f) { return !check(f); });
      if (summary && list) {
        summary.hidden = bad.length === 0;
        list.innerHTML = bad.map(function (f) {
          var label = form.querySelector('label[for="' + f.id + '"]');
          return '<li><a href="#' + f.id + '">' + (label ? label.textContent.replace("*", "").trim() : f.id) + '</a></li>';
        }).join("");
      }
      if (bad.length) bad[0].focus();
    });
    form.addEventListener("reset", function () {
      fields.forEach(function (f) { f.classList.remove("has-error"); f.setAttribute("aria-invalid", "false"); var o = form.querySelector("#" + f.id + "-e"); if (o) { o.hidden = true; o.textContent = ""; } });
      if (summary) summary.hidden = true;
    });
  });

})();

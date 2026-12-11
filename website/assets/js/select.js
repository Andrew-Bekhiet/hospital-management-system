/* ================================================================
   Balshafa — القايمة المنسدلة القابلة للبحث
   بتستخدمها صفحة تسجيل المريض: المحافظة + المدينة
   الاستخدام: BalshafaSelect.mount({ box, btn, valueEl, panel, search, list, foot, input, options, ... })
   ================================================================ */
(function () {
  "use strict";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }

  function mount(o) {
    var box = o.box, btn = o.btn, valueEl = o.valueEl, panel = o.panel,
        search = o.search, list = o.list, foot = o.foot, input = o.input;
    if (!box || !btn || !panel || !search || !list) return null;

    var placeholder = o.placeholder || "Select";
    var label = o.label || "options";
    var emptyNote = o.emptyNote || "Nothing to choose yet";
    var source = o.options || function () { return []; };
    var onChange = o.onChange || function () {};

    var items = [], rows = [], active = -1, isOpen = false;

    function options() { var v = source(); return Array.isArray(v) ? v.slice() : []; }

    function syncValue() {
      var v = input ? input.value : "";
      valueEl.textContent = v || placeholder;
      valueEl.classList.toggle("is-ph", !v);
      box.classList.toggle("is-filled", !!v);
      btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }

    function paint(q) {
      q = String(q || "").trim().toLowerCase();
      var all = options();
      items = q ? all.filter(function (x) { return String(x).toLowerCase().indexOf(q) >= 0; }) : all;
      rows = [];
      active = -1;

      if (!all.length) {
        list.innerHTML = '<div class="cselect-empty">' + esc(emptyNote) + "</div>";
      } else if (!items.length) {
        list.innerHTML = '<div class="cselect-empty">No ' + esc(label) + " match that search</div>";
      } else {
        var cur = input ? input.value : "";
        list.innerHTML = items.map(function (x, i) {
          var sel = x === cur;
          return '<div class="cselect-row' + (sel ? " is-sel" : "") + '" role="option" data-i="' + i + '"' +
            (sel ? ' aria-selected="true"' : "") + "><span>" + esc(x) + "</span>" +
            '<i class="cselect-tick" aria-hidden="true"></i></div>';
        }).join("");
        rows = Array.prototype.slice.call(list.querySelectorAll(".cselect-row"));
        active = Math.max(0, items.indexOf(cur));
        highlight();
      }

      if (foot) foot.textContent = q && all.length
        ? items.length + " of " + all.length + " " + label
        : all.length + " " + label;
    }

    function highlight() {
      rows.forEach(function (r, i) { r.classList.toggle("is-active", i === active); });
      var r = rows[active];
      if (r && r.scrollIntoView) { try { r.scrollIntoView({ block: "nearest" }); } catch (e) {} }
    }

    function openPanel() {
      if (isOpen) return;
      isOpen = true;
      panel.hidden = false;
      box.classList.add("is-open");
      syncValue();
      search.value = "";
      paint("");
      try { search.focus({ preventScroll: true }); } catch (e) { search.focus(); }
    }

    function closePanel(focusBtn) {
      if (!isOpen) return;
      isOpen = false;
      panel.hidden = true;
      box.classList.remove("is-open");
      syncValue();
      if (focusBtn) btn.focus();
    }

    function choose(v) {
      if (input) input.value = v;
      syncValue();
      closePanel(true);
      if (input) input.dispatchEvent(new Event("input", { bubbles: true }));
      onChange(v);
    }

    function move(step) {
      if (!rows.length) return;
      active = (active + step + rows.length) % rows.length;
      highlight();
    }

    btn.addEventListener("click", function () { if (isOpen) closePanel(true); else openPanel(); });

    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openPanel();
        if (e.key === "ArrowUp" && rows.length) { active = rows.length - 1; highlight(); }
      } else if (e.key === "Escape") {
        closePanel(false);
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        openPanel();
        search.value = e.key;
        paint(e.key);
      }
    });

    search.addEventListener("input", function () { paint(search.value); });

    search.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") {
        e.preventDefault();
        if (items[active] != null) choose(items[active]);
      } else if (e.key === "Escape") { e.preventDefault(); closePanel(true); }
      else if (e.key === "Tab") { closePanel(false); }
    });

    /* منع فقدان الفوكس قبل ما النقرة توصل للصف */
    list.addEventListener("mousedown", function (e) { e.preventDefault(); });

    list.addEventListener("click", function (e) {
      var row = e.target.closest(".cselect-row");
      if (!row) return;
      var i = Number(row.getAttribute("data-i"));
      if (items[i] != null) choose(items[i]);
    });

    document.addEventListener("mousedown", function (e) {
      if (isOpen && !box.contains(e.target)) closePanel(false);
    });

    syncValue();

    return {
      set: function (v) { if (input) input.value = v || ""; syncValue(); },
      get: function () { return input ? input.value : ""; },
      refresh: function () { syncValue(); if (isOpen) paint(search.value); },
      close: function () { closePanel(false); }
    };
  }

  window.BalshafaSelect = { mount: mount };
})();

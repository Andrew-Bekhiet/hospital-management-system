/* ================================================================
   Top-bar search — one behaviour on every page that has the box
   Pages: dashboard / appointments / queue / book-appointment

   Typing does two things at once:
   1. it filters the list already on the page (the page's own search
      field gets the same words and its own render runs), and
   2. it drops a small results panel under the box with every patient
      that matches by name, patient ID or phone.

   Click a result, or press Enter when there is a single match, to open
   that patient's record. Escape (or clearing the box) puts the page
   back the way it was.
   ================================================================ */
(function () {
  "use strict";

  if (!window.Balshafa) return;
  var Store = window.Balshafa;

  var box = document.querySelector(".topbar-search");
  if (!box) return;

  var input = box.querySelector("input");
  if (!input) return;

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* the field on the page itself that filters the visible list */
  var mirror = null;
  ["#apptSearch", "#queueSearch", "#ptSearch"].forEach(function (sel) {
    if (mirror) return;
    var el = document.querySelector(sel);
    if (el && el !== input) mirror = el;
  });
  if (!mirror) {
    var wizard = document.querySelector(".sheet-search input");
    if (wizard && wizard !== input) mirror = wizard;
  }

  var panel = document.createElement("div");
  panel.className = "search-panel";
  panel.setAttribute("role", "listbox");
  panel.setAttribute("aria-label", "Patient search results");
  box.appendChild(panel);

  function digitsOf(v) { return String(v || "").replace(/\D/g, ""); }

  function matches(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    var digits = digitsOf(q);
    return Store.patients().filter(function (p) {
      var phone = digitsOf(p.phone);
      return String(p.name).toLowerCase().indexOf(q) >= 0 ||
        String(p.id).toLowerCase().indexOf(q) >= 0 ||
        (!!digits && phone.indexOf(digits) >= 0);
    });
  }

  function open() { panel.classList.add("is-open"); }
  function close() { panel.classList.remove("is-open"); }

  function openPatient(id) {
    window.location.href = "patients.html?pid=" + encodeURIComponent(id);
  }

  function render(q) {
    if (!q.trim()) { close(); return; }

    var list = matches(q);
    if (!list.length) {
      panel.innerHTML = '<p class="search-empty">No patient matches &ldquo;' + esc(q.trim()) + '&rdquo;</p>';
      open();
      return;
    }

    panel.innerHTML = list.slice(0, 6).map(function (p) {
      return '<button class="search-row" type="button" role="option" data-pid="' + esc(p.id) + '">' +
        '<span class="search-ava">' + esc(Store.initials(p.name)) + '</span>' +
        '<span class="search-main">' +
          '<span class="search-name">' + esc(p.name) + '</span>' +
          '<span class="search-meta">' + esc(p.id) + (p.phone ? " · " + esc(p.phone) : "") + '</span>' +
        '</span>' +
        '<span class="search-dept">' + esc(p.dept || "") + '</span>' +
      '</button>';
    }).join("") +
      (list.length > 6
        ? '<p class="search-empty">+' + (list.length - 6) + ' more — keep typing</p>'
        : '');
    open();
  }

  /* tell the rest of the page (the queue lanes) what is being searched */
  function broadcast(q) {
    document.dispatchEvent(new CustomEvent("topsearch", { detail: q }));
  }

  /* keep the page's own list in step with the box */
  function mirrorTo(q) {
    if (!mirror || mirror.value === q) return;
    mirror.value = q;
    mirror.dispatchEvent(new Event("input", { bubbles: true }));
  }

  var timer = null;

  input.addEventListener("input", function () {
    var q = input.value;
    mirrorTo(q);
    broadcast(q);
    clearTimeout(timer);
    timer = setTimeout(function () { render(q); }, 140);
  });

  input.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      input.value = "";
      mirrorTo("");
      broadcast("");
      clearTimeout(timer);
      close();
      return;
    }
    if (e.key !== "Enter") return;
    var list = matches(input.value);
    if (list.length === 1) {
      e.preventDefault();
      openPatient(list[0].id);
    }
  });

  input.addEventListener("focus", function () {
    if (input.value.trim()) render(input.value);
  });

  panel.addEventListener("click", function (e) {
    var row = e.target.closest("[data-pid]");
    if (row) openPatient(row.getAttribute("data-pid"));
  });

  document.addEventListener("click", function (e) {
    if (!box.contains(e.target)) close();
  });

  if (Store.onChange) {
    Store.onChange(function () {
      if (panel.classList.contains("is-open")) render(input.value);
    });
  }
})();

/* ================================================================
   Balshafa — the doctor's screens, wired to the shared store
   صفحة: doctor/dashboard.html / doctor/new-visit.html
   كل حاجة بتتقرأ من Store، فأي شيك إن في الريسبشن بيظهر هنا فورًا
   (ونفس الحال في تاب تاني مفتوح، عن طريق Store.onChange).
   ================================================================ */
(function () {
  "use strict";

  var Store = window.Store;
  if (!Store) return;

  /* The signed-in doctor, from the login response. */
  var DOCTOR = Store.user ? Store.user.name : "";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function today() { return Store.todayISO(); }

  /* ---------- الأرقام الأربعة ---------- */
  function apptsToday() {
    return Store.appointments().filter(function (a) {
      return a.doctor === DOCTOR && (a.date || today()) === today();
    });
  }

  function setStat(re, value) {
    var cards = $$(".stat");
    for (var i = 0; i < cards.length; i++) {
      var label = cards[i].querySelector(".stat-label");
      var val = cards[i].querySelector(".stat-value");
      if (label && val && re.test(label.textContent)) { val.textContent = value; return; }
    }
  }

  function waitingTickets() {
    return Store.ticketsFor(DOCTOR).filter(function (t) {
      return t.apiStatus === "waiting";
    });
  }

  function renderStats() {
    var appts = apptsToday();
    var done = appts.filter(function (a) { return a.status === "done" || a.status === "completed"; }).length;
    var noshow = appts.filter(function (a) { return a.status === "noshow"; }).length;
    var seen = appts.filter(function (a) {
      return a.status === "checked" || a.status === "progress" || a.status === "done" || a.status === "completed";
    }).length;
    setStat(/patients today/i, seen || appts.length);
    setStat(/^completed$/i, done);
    setStat(/^waiting$/i, waitingTickets().length);
    setStat(/no-show/i, noshow);
  }

  /* ---------- اللي في الأوضة دلوقتي ---------- */
  function roomTicket() {
    var found = null;
    Store.ticketsFor(DOCTOR).forEach(function (t) { if (t.status === "room") found = t; });
    return found;
  }

  function renderRoom() {
    var box = $(".inroom");
    if (!box) return;
    var t = roomTicket();
    var chip = $(".card-head .chip-right", box.parentNode);

    if (!t) {
      if (chip) chip.innerHTML = "Room is free";
      box.innerHTML = '<div class="empty-state" style="padding:18px 0">' +
        '<p class="empty-title">No patient in the room</p>' +
        '<p class="empty-sub">Call the next patient from the waiting list</p></div>';
      return;
    }

    var p = t.patientId ? Store.patient(t.patientId) : null;
    var meta = [];
    if (p && p.age) meta.push(p.age + " yrs");
    if (p && p.sex) meta.push(p.sex);
    meta.push(t.patientId || "—");

    if (chip) {
      chip.innerHTML = '<img src="../assets/img/icons/clock.svg" alt="" width="9" height="9" style="width:9px;height:9px;"> ' +
        (t.minutes || 0) + " min elapsed";
    }

    box.innerHTML =
      '<div class="inroom-top">' +
        '<span class="inroom-ava">' + esc(Store.initials(t.patient)) + "</span>" +
        "<div><h3 class=\"inroom-name\">" + esc(t.patient) + "</h3>" +
        '<p class="inroom-meta">' + esc(meta.join(" · ")) + "</p></div>" +
        '<span class="inroom-code">' + esc(t.code) + "</span>" +
      "</div>" +
      (p && p.lastVisit
        ? '<div class="allergy-row"><span class="allergy-last">Last visit: ' + esc(p.lastVisit) + (p.dept ? " · " + esc(p.dept) : "") + "</span></div>"
        : "") +
      '<div class="inroom-actions">' +
        '<a class="btn btn-dark" href="new-visit.html?pid=' + encodeURIComponent(t.patientId || "") + '">' +
          '<img src="../assets/img/icons/play.svg" alt=""> Start Visit</a>' +
        '<a class="btn btn-ghost" href="patients.html?pid=' + encodeURIComponent(t.patientId || "") + '">' +
          '<img src="../assets/img/icons/stat-doc.svg" alt="" style="width:10px;height:10px;"> Open Record</a>' +
      "</div>";
  }

  /* ---------- قائمة الانتظار ---------- */
  function pillFor(t) {
    if (t.status === "next") return '<span class="wait-tag pill pill-confirmed">Next</span>';
    if (t.status === "checked") return '<span class="wait-tag pill pill-progress">Just checked in</span>';
    return '<span class="wait-tag pill pill-pending">Waiting</span>';
  }

  function renderWaiting() {
    var list = $(".wait-list");
    if (!list) return;
    var tickets = waitingTickets();
    var head = $(".wait-list") && $(".card-head .chip-right", list.parentNode);
    var foot = $(".wait-note");

    if (head) head.textContent = tickets.length + " waiting";
    var sum = Store.laneSummary(DOCTOR);
    if (foot) foot.textContent = sum.waiting + " waiting · ~" + sum.approx + " min";

    if (!tickets.length) {
      list.innerHTML = '<div class="empty-state" style="padding:16px 0">' +
        '<p class="empty-title">Nobody waiting</p>' +
        '<p class="empty-sub">Patients checked in at reception show up here</p></div>';
      return;
    }

    list.innerHTML = tickets.map(function (t) {
      return '<div class="wait-row' + (t.status === "next" ? " is-next" : "") + '" data-code="' + esc(t.code) + '">' +
        '<span class="wait-code">' + esc(t.code) + "</span>" +
        "<div><div class=\"wait-name\">" + esc(t.patient) + "</div>" +
        '<div class="wait-meta">Waiting ' + (t.minutes || 0) + " min</div></div>" +
        pillFor(t) + "</div>";
    }).join("");
  }

  /* ---------- Call Next Patient ---------- */
  /* Completes the patient in the room and calls position 1. A doctor
     does this through their own appointments; the server moves the queue. */
  function callNext() {
    var button = this;
    if (button) button.disabled = true;
    Store.callNext(DOCTOR).then(function (res) {
      Store.toast(res.ticket ? "Now serving " + res.ticket.code + " · " + res.ticket.patient : "Nobody else is waiting");
    }, function () {}).then(function () { if (button) button.disabled = false; render(); });
  }

  function renderHeader() {
    var me = Store.doctor(DOCTOR);
    var sub = $(".room-sub");
    if (sub && me) sub.textContent = (me.dept ? me.dept + " · " : "") + me.name;
    var title = $(".room-title");
    if (title && me) title.textContent = me.specialty || me.dept || "Clinic";
  }

  function render() {
    renderHeader();
    renderStats();
    renderRoom();
    renderWaiting();
  }

  /* ---------- صفحة الزيارة الجديدة: المريض من الرابط ---------- */
  function fillVisit() {
    var name = $(".pt-name");
    if (!name) return;
    var pid = new URLSearchParams(window.location.search).get("pid");
    var p = pid ? Store.patient(pid) : null;
    if (!p) return;
    name.textContent = p.name;
    $$(".rx-pt-name").forEach(function (el) { el.textContent = p.name; });
    var meta = $(".pt-meta");
    if (meta) meta.textContent = [p.id, p.age !== "" ? p.age + " yrs" : "", p.sex].filter(Boolean).join(" · ");
    var ava = $(".pt-ava");
    if (ava) ava.textContent = Store.initials(p.name);
    var chip = $(".pt-chip.is-red");
    if (chip) chip.style.display = "none";
    $$(".crumbs a").forEach(function (a) { if (a.textContent !== "My Patients") a.textContent = p.name; });
  }

  var btn = $(".wait-foot .btn");
  if (btn) btn.addEventListener("click", callNext);

  var list = $(".wait-list");
  if (list) {
    list.addEventListener("click", function (e) {
      var row = e.target.closest(".wait-row");
      if (!row) return;
      var code = row.getAttribute("data-code");
      var t = null;
      Store.tickets().forEach(function (x) { if (x.code === code) t = x; });
      if (t && t.patientId) window.location.href = "patients.html?pid=" + encodeURIComponent(t.patientId);
    });
  }

  render();
  fillVisit();
  if (Store.onChange) Store.onChange(function () { render(); fillVisit(); });
})();

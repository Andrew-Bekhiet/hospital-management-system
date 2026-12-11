/* ================================================================
   ربط الصفحات بالمخزن المشترك
   الصفحة: queue / patients / doctor-patients / register / new-visit /
           dashboard / employees / departments / hospital-overview
   ================================================================ */
(function () {
  "use strict";

  if (!window.Balshafa) return;

  var Store = window.Balshafa;
  var params = new URLSearchParams(window.location.search);

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function money(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function clock() {
    var d = new Date();
    var h = d.getHours(), m = d.getMinutes();
    var ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return h + ":" + (m < 10 ? "0" + m : m) + " " + ap;
  }

  if (params.get("reset") === "1") Store.reset();

  var BARS = "../assets/img/barcode.svg";
  var CHECK = "../assets/img/icons/check-green.svg";

  function barcode(id) {
    return '<div class="prow-bar"><img src="' + BARS + '" alt=""><span>' + esc(id) + "</span></div>";
  }

  function dots() {
    return '<span class="prow-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  }


  /* =====================================================
     منطق "Call next" — مشترك بين الطابور والداشبورد
  ===================================================== */
  var OPEN_STATUS = { room: 1, next: 1, waiting: 1, checked: 1 };
  var laneSyncing = false;

  /* رسالة قصيرة أسفل الشاشة (الطابور والداشبورد) */
  function toast(text) {
    var box = document.getElementById("dashToast");
    if (!box) {
      box = document.createElement("div");
      box.id = "dashToast";
      box.className = "toast";
      document.body.appendChild(box);
    }
    box.textContent = text;
    box.classList.add("is-on");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { box.classList.remove("is-on"); }, 2800);
  }

  function laneOpen(doctor) {
    return Store.ticketsFor(doctor).filter(function (t) { return OPEN_STATUS[t.status]; });
  }

  /* اللي المفروض يتنادى بعد كده: تذكرة next لو موجودة، وإلا أطول واحد مستني، وبعده اللي لسه متسجل */
  function callCandidate(doctor) {
    var list = laneOpen(doctor);
    var nx = list.filter(function (t) { return t.status === "next"; })[0];
    if (nx) return nx;
    var pool = list.filter(function (t) { return t.status === "waiting" || t.status === "checked"; });
    if (!pool.length) return null;
    pool.sort(function (a, b) {
      var aw = a.status === "waiting" ? 1 : 0, bw = b.status === "waiting" ? 1 : 0;
      if (aw !== bw) return bw - aw;
      if ((b.minutes || 0) !== (a.minutes || 0)) return (b.minutes || 0) - (a.minutes || 0);
      return String(a.code).localeCompare(String(b.code));
    });
    return pool[0];
  }

  /* يظبط اللين: أوضة واحدة بالكتير، وتذكرة next واحدة بالظبط طول ما فيه حد مستني */
  function syncLane(doctor) {
    var list = Store.ticketsFor(doctor);
    var rooms = list.filter(function (t) { return t.status === "room"; });
    if (rooms.length > 1) {
      rooms.sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0); });
      rooms.slice(1).forEach(function (t) { Store.updateTicket(t.code, { status: "waiting", chip: "" }); });
    }
    var nx = Store.ticketsFor(doctor).filter(function (t) { return t.status === "next"; });
    if (nx.length > 1) {
      nx.slice(1).forEach(function (t) { Store.updateTicket(t.code, { status: "waiting", chip: "" }); });
    } else if (!nx.length) {
      var cand = callCandidate(doctor);
      if (cand) Store.updateTicket(cand.code, { status: "next", chip: "" });
    }
  }

  function syncLanes() {
    if (laneSyncing) return;
    laneSyncing = true;
    try {
      Store.doctors().forEach(function (d) { syncLane(d.name); });
    } finally { laneSyncing = false; }
  }

  /* Call next في لين واحد: يقفل الأوضة الحالية وينادي اللي بعده */
  function callNextInLane(doctor) {
    var rooms = Store.ticketsFor(doctor).filter(function (t) { return t.status === "room"; });
    rooms.forEach(function (t) { Store.updateTicket(t.code, { status: "done", minutes: 0, chip: "" }); });
    var cand = callCandidate(doctor);
    if (!cand) return null;
    Store.updateTicket(cand.code, { status: "room", minutes: 0, chip: "", calledAt: Date.now() });
    return { ticket: cand, closed: rooms.length };
  }

  var HISTORY = {
    "P-10234": [["Today", "Dr. Sara Ahmed", "Cardiology", "checked"], ["25 Nov 2026", "Dr. Sara Ahmed", "Cardiology", "done"], ["14 Oct 2026", "Dr. Sara Ahmed", "Cardiology", "done"], ["02 Sep 2026", "Dr. Karim Sami", "Dermatology", "done"]],
    "P-10261": [["25 Nov 2026", "Dr. Sara Ahmed", "Cardiology", "done"], ["14 Oct 2026", "Dr. Sara Ahmed", "Cardiology", "done"], ["02 Sep 2026", "Dr. Sara Ahmed", "Cardiology", "done"]]
  };

  function kv(label, value) {
    return '<div><div class="kv-label">' + esc(label) + '</div><div class="kv-value">' + esc(value || "—") + "</div></div>";
  }

  /* =====================================================
     الطابور
  ===================================================== */
  var laneWrap = $("#lanes");

  if (laneWrap) {
    var deptFilter = "all";
    var laneQuery = "";
    var activeResult = null;

    function ticketHTML(t) {
      var cls = { room: "is-room", next: "is-next", waiting: "", checked: "is-checked", skipped: "is-skip", done: "is-done" }[t.status] || "";
      var chip = t.chip || { room: "In room now", next: "Next", waiting: "Waiting", checked: "Just checked in", skipped: "Skipped", done: "Completed" }[t.status];
      var meta = t.status === "room" ? t.minutes + " min elapsed"
        : (t.status === "skipped" ? "No-show" : (t.status === "done" ? "visit done" : "waiting " + t.minutes + " min"));
      return '<div class="tk ' + cls + '">' +
        '<div class="tk-top"><span class="tk-code">' + esc(t.code) + '</span><span class="tk-chip">' + esc(chip) + "</span></div>" +
        '<div class="tk-name">' + esc(t.patient) + "</div>" +
        '<div class="tk-meta">' + esc(meta) + "</div></div>";
    }

    function laneMatches(t, q, digits) {
      var p = t.patientId ? Store.patient(t.patientId) : null;
      var phone = p ? String(p.phone).replace(/\D/g, "") : "";
      return String(t.patient).toLowerCase().indexOf(q) >= 0 ||
        String(t.patientId || "").toLowerCase().indexOf(q) >= 0 ||
        (!!digits && phone.indexOf(digits) >= 0);
    }

    function laneList(d) {
      var list = Store.ticketsFor(d.name);
      var q = laneQuery.trim().toLowerCase();
      if (!q) return list;
      var digits = q.replace(/\D/g, "");
      return list.filter(function (t) { return laneMatches(t, q, digits); });
    }

    function laneHTML(d) {
      var list = laneList(d);
      var sum = Store.laneSummary(d.name);
      var state = d.status === "on-break"
        ? '<span class="lane-state is-break"><i></i> On break</span>'
        : '<span class="lane-state"><i></i> In session</span>';
      var tickets = list.map(ticketHTML).join("");
      return '<div class="lane" data-lane-dept="' + esc(d.dept) + '">' +
        '<div class="lane-doc">' +
          '<div class="lane-ava is-initials">' + esc(Store.initials(d.name)) + "</div>" +
          "<div><div class=\"lane-doc-name\">" + esc(d.name) + "</div>" +
          '<div class="lane-doc-meta">' + esc(d.dept) + " · Room " + esc(d.room) + "</div>" + state + "</div>" +
        "</div>" +
        '<div class="lane-tickets">' + tickets + "</div>" +
        '<div class="lane-call"><button class="lane-call-btn" type="button" data-call="' + esc(d.name) + '">Call next</button>' +
        '<span class="lane-call-note">' + sum.waiting + " waiting · ~" + sum.approx + " min</span></div>" +
        "</div>";
    }

    function renderLanes() {
      syncLanes();
      var docs = Store.doctors().filter(function (d) { return deptFilter === "all" || d.dept === deptFilter; });
      if (laneQuery.trim()) {
        docs = docs.filter(function (d) { return laneList(d).length > 0; });
        if (!docs.length) {
          laneWrap.innerHTML = '<div class="empty-state" style="padding:26px 0">' +
            '<p class="empty-title">No ticket matches that search</p>' +
            '<p class="empty-sub">Clear the search box to see every lane</p></div>';
          $("#laneCount").textContent = 0;
          return;
        }
      }
      laneWrap.innerHTML = docs.map(laneHTML).join("");
      var totalWaiting = 0;
      docs.forEach(function (d) {
        totalWaiting += laneQuery.trim() ? laneList(d).length : Store.laneSummary(d.name).waiting;
      });
      $("#laneCount").textContent = totalWaiting;
    }

    function ticketPanelEmpty() {
      return '<div class="ticket"><div class="ticket-top">' +
        '<img src="../assets/img/logo-on-blue.png" alt="">' +
        '<div class="ticket-lockup"><span class="ticket-ar" lang="ar" dir="rtl">بالشفا</span><span class="ticket-en">Balshafa Hospital</span></div>' +
        '</div><div class="ticket-ghost"><img src="../assets/img/icons/printer.svg" alt="" width="20" height="20"><p>Tickets will print here</p></div></div>';
    }

    function ticketPanelError() {
      return '<div class="ticket"><div class="ticket-top">' +
        '<img src="../assets/img/logo-on-blue.png" alt="">' +
        '<div class="ticket-lockup"><span class="ticket-ar" lang="ar" dir="rtl">بالشفا</span><span class="ticket-en">Balshafa Hospital</span></div>' +
        '</div><div class="ticket-ghost" style="padding-bottom:34px"></div></div>' +
        '<div class="ticket-note is-error"><img src="../assets/img/icons/alert.svg" alt=""> Can&rsquo;t print a ticket</div>';
    }

    function ticketPanelFilled(t, appt) {
      return '<div class="ticket"><div class="ticket-top">' +
        '<img src="../assets/img/logo-on-blue.png" alt="">' +
        '<div class="ticket-lockup"><span class="ticket-ar" lang="ar" dir="rtl">بالشفا</span><span class="ticket-en">Balshafa Hospital</span></div>' +
        '</div><div class="ticket-body">' +
        '<div class="ticket-code">' + esc(t.code) + "</div>" +
        '<div class="ticket-doc">' + esc(t.doctor) + " · Room " + esc((appt && appt.room) || "204") + "</div>" +
        '<div class="ticket-wait">Estimated wait: <b>15 min</b></div>' +
        '<img class="ticket-bar" src="' + BARS + '" alt="">' +
        '<div class="ticket-time">' + clock() + "</div>" +
        "</div></div>" +
        '<div class="ticket-note"><img src="' + CHECK + '" alt=""> Ticket sent to patient&rsquo;s app</div>';
    }

    function findPatient(q) {
      q = q.trim().toLowerCase();
      if (!q) return null;
      var list = Store.patients();
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        var phone = String(p.phone).replace(/\s/g, "");
        if (p.name.toLowerCase().indexOf(q) === 0 || p.name.toLowerCase().indexOf(q) > 0 ||
            p.id.toLowerCase() === q || (phone && phone.indexOf(q.replace(/\s/g, "")) >= 0)) return p;
      }
      if ("omar khaled".indexOf(q) >= 0 || "p-10411".indexOf(q) >= 0) {
        return { id: "P-10411", name: "Omar Khaled", age: 38, sex: "Male", phone: "", lastVisit: "2 Nov · Dermatology", noAppt: true };
      }
      return null;
    }

    function renderSearch() {
      var q = $("#queueSearch").value;
      var out = $("#queueResult");
      var btn = $("#queueCheckin");
      var book = $("#queueBook");
      var panel = $("#ticketPanel");
      var p = findPatient(q);

      activeResult = null;
      book.classList.add("is-hidden");

      if (!q.trim()) {
        out.innerHTML = '<div class="empty-state">' +
          '<div class="empty-icon"><img src="../assets/img/icons/search.svg" alt="" width="18" height="18"></div>' +
          '<p class="empty-title">Search for a patient to check them in</p>' +
          '<p class="empty-sub">Only today&rsquo;s confirmed appointments appear here</p></div>';
        btn.disabled = true;
        panel.innerHTML = ticketPanelEmpty();
        return;
      }

      if (!p) {
        out.innerHTML = '<div class="empty-state">' +
          '<div class="empty-icon"><img src="../assets/img/icons/search.svg" alt="" width="18" height="18"></div>' +
          '<p class="empty-title">No patient matches that search</p>' +
          '<p class="empty-sub">Try the patient ID or the phone number</p></div>';
        btn.disabled = true;
        panel.innerHTML = ticketPanelEmpty();
        return;
      }

      var appt = p.noAppt ? null : Store.appointmentFor(p.id);

      if (!appt) {
        activeResult = null;
        out.innerHTML = '<div class="result-card is-error">' +
          '<div class="result-ava">' + esc(Store.initials(p.name)) + "</div>" +
          '<div class="result-main"><div class="result-name">' + esc(p.name) + "<span>" + esc(p.id) + "</span></div>" +
          '<div class="result-warn"><img src="../assets/img/icons/alert.svg" alt=""> No appointment found for today</div>' +
          '<div class="result-meta">Last visit: ' + esc(p.lastVisit || "—") + "</div></div></div>";
        btn.disabled = true;
        book.classList.remove("is-hidden");
        panel.innerHTML = ticketPanelError();
        return;
      }

      activeResult = { patient: p, appointment: appt };
      var existing = Store.ticketFor(p.id);
      out.innerHTML = '<div class="result-card">' +
        '<div class="result-ava">' + esc(Store.initials(p.name)) + "</div>" +
        '<div class="result-main"><div class="result-name">' + esc(p.name) + "<span>" + esc(p.id) + "</span></div>" +
        '<div class="result-meta">' + esc(appt.time) + " · " + esc(appt.doctor) + " · " + esc(appt.dept) + "</div></div>" +
        '<span class="prow-chip chip-green" style="margin-left:auto">Confirmed</span></div>';
      btn.disabled = false;
      panel.innerHTML = existing ? ticketPanelFilled(existing, appt) : ticketPanelEmpty();
    }

    $("#queueSearch").addEventListener("input", renderSearch);

    /* كلمة البحث في التوب بار بتفلتر اللينز كمان */
    document.addEventListener("topsearch", function (e) {
      laneQuery = e.detail || "";
      renderLanes();
    });

    $("#queueCheckin").addEventListener("click", function () {
      if (!activeResult) return;
      var p = activeResult.patient;
      var appt = activeResult.appointment;
      var t = Store.ticketFor(p.id) || Store.addTicket({
        patient: p.name, patientId: p.id, doctor: appt.doctor, status: "checked", minutes: 0
      });
      Store.updatePatient(p.id, { apptToday: true });
      $("#ticketPanel").innerHTML = ticketPanelFilled(t, appt);
      renderLanes();
    });

    $$("#laneFilters .fchip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        $$("#laneFilters .fchip").forEach(function (c) { c.classList.remove("is-active"); });
        this.classList.add("is-active");
        deptFilter = this.getAttribute("data-dept");
        renderLanes();
      });
    });

    laneWrap.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-call]");
      if (!btn) return;
      var doctor = btn.getAttribute("data-call");
      var res = callNextInLane(doctor);
      if (res) toast("Now serving " + res.ticket.code + " · " + res.ticket.patient + " · " + doctor);
      else toast("Nobody is waiting for " + doctor);
      renderLanes();
    });

    renderLanes();

    if (Store.onChange) Store.onChange(function () { renderLanes(); renderSearch(); });

    if (params.get("q")) {
      $("#queueSearch").value = params.get("q");
      renderSearch();
      if (params.get("checked") === "1") $("#queueCheckin").click();
    } else {
      renderSearch();
    }
  }

  /* =====================================================
     دليل المرضى — الاستقبال
  ===================================================== */
  var ptList = $("#ptList");

  if (ptList) {
    var ptFilter = "all";
    var ptQuery = "";
    var ptSelected = null;
    var ptPage = 1;
    var PT_PER_PAGE = 6;
    var editModal = null;

    function historyFor(p) {
      var past = (HISTORY[p.id] || (p.isNew ? [] : [["12 Nov 2026", p.doctor || "Dr. Sara Ahmed", p.dept || "Cardiology", "done"], ["03 Oct 2026", "Dr. Khaled Nour", "Orthopedics", "done"]]))
        .filter(function (r) { return r[0] !== "Today"; });
      var today = Store.todayISO();
      var booked = Store.appointments().filter(function (a) { return a.patientId === p.id; })
        .map(function (a) {
          var when = !a.date || a.date === today ? "Today" : Store.isoOf(new Date(a.date + "T00:00:00")).slice(5).split("-").reverse().join("/");
          if (a.date && a.date !== today) {
            var d = new Date(a.date + "T00:00:00");
            when = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()] + ", " + d.getDate() + " " +
              ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()];
          }
          return [when, a.doctor, a.dept, a.status || "confirmed"];
        });
      return booked.concat(past);
    }

    function tone(p) { return p.allergy ? "is-pink" : (p.apptToday ? "is-green" : "is-blue"); }

    function rowChip(p) {
      if (p.allergy) return '<span class="prow-chip chip-pink">Allergy</span>';
      if (p.apptToday) return '<span class="prow-chip chip-green">Appointment today</span>';
      if (p.isNew) return '<span class="prow-chip chip-blue">New</span>';
      return "";
    }

    function matches(p) {
      if (ptQuery) {
        var q = ptQuery.toLowerCase();
        var phone = String(p.phone).replace(/\s/g, "");
        if (p.name.toLowerCase().indexOf(q) < 0 && p.id.toLowerCase().indexOf(q) < 0 && phone.indexOf(q.replace(/\s/g, "")) < 0) return false;
      }
      if (ptFilter === "today") return !!p.apptToday;
      if (ptFilter === "app") return p.source === "app";
      if (ptFilter === "reception") return p.source === "reception";
      if (ptFilter === "allergy") return !!p.allergy;
      return true;
    }

    function renderPtPager(pages) {
      var box = $("#ptPager");
      if (!box) return;
      if (pages <= 1) { box.innerHTML = ""; return; }
      var html = '<button class="pg" type="button" data-page="' + (ptPage - 1) + '" aria-label="Previous page"' +
        (ptPage === 1 ? " disabled" : "") + '><img src="../assets/img/icons/chevron-left.svg" alt=""></button>';
      for (var i = 1; i <= pages; i++) {
        html += '<button class="pg' + (i === ptPage ? " is-active" : "") + '" type="button" data-page="' + i + '">' + i + "</button>";
      }
      html += '<button class="pg" type="button" data-page="' + (ptPage + 1) + '" aria-label="Next page"' +
        (ptPage === pages ? " disabled" : "") + '><img src="../assets/img/icons/chevron-right.svg" alt=""></button>';
      box.innerHTML = html;
    }

    function renderPtList() {
      var all = Store.patients();
      var rows = all.filter(matches);
      var pages = Math.max(1, Math.ceil(rows.length / PT_PER_PAGE));
      if (ptPage > pages) ptPage = pages;
      if (ptPage < 1) ptPage = 1;
      var start = (ptPage - 1) * PT_PER_PAGE;
      var pageRows = rows.slice(start, start + PT_PER_PAGE);

      /* المريض المختار يفضل ظاهر: لو مش في الصفحة الحالية نروح لصفحته */
      var selIdx = -1;
      rows.forEach(function (p, i) { if (p.id === ptSelected) selIdx = i; });
      if (selIdx === -1) {
        ptSelected = pageRows.length ? pageRows[0].id : (rows.length ? rows[0].id : null);
      } else if (selIdx < start || selIdx >= start + PT_PER_PAGE) {
        ptPage = Math.floor(selIdx / PT_PER_PAGE) + 1;
        start = (ptPage - 1) * PT_PER_PAGE;
        pageRows = rows.slice(start, start + PT_PER_PAGE);
      }
      ptList.innerHTML = pageRows.map(function (p) {
        return '<div class="prow ' + tone(p) + (p.id === ptSelected ? " is-selected" : "") + '" data-pt="' + esc(p.id) + '" tabindex="0">' +
          '<span class="prow-dot"></span>' +
          '<span class="prow-ava">' + esc(Store.initials(p.name)) + "</span>" +
          '<div class="prow-main"><div class="prow-top"><span class="prow-name">' + esc(p.name) + "</span>" +
          '<span class="prow-id">' + esc(p.id) + "</span>" + rowChip(p) + "</div>" +
          '<div class="prow-meta">' + esc([p.age ? p.age + " yrs" : "", p.sex, Store.formatPhone(p.phone)].filter(Boolean).join(" · ")) + "</div></div>" +
          dots() + barcode(p.id) + "</div>";
      }).join("") || ('<div class="empty-state" style="padding:18px 0">' +
        '<p class="empty-title">No patient matches that search</p>' +
        '<p class="empty-sub">Try another name, patient ID or phone number</p></div>');

      $("#ptCount").textContent = money(Store.totalPatients()) + " patients";
      $("#ptShowing").textContent = rows.length
        ? "Showing " + (start + 1) + "-" + (start + pageRows.length) + " of " + money(rows.length)
        : "Showing 0 of " + money(rows.length);
      renderPtPager(pages);
      renderPtDetail();
    }

    function historyTable(p) {
      var hist = historyFor(p);
      if (!hist.length) {
        return '<div class="empty-state" style="padding:14px 0"><p class="empty-title">No previous visits</p>' +
          '<p class="empty-sub">Visits booked from here on will show up in this list</p></div>';
      }
      var HIST_PILL = {
        checked: '<span class="prow-chip chip-green">Checked-in</span>',
        confirmed: '<span class="prow-chip chip-blue">Confirmed</span>',
        progress: '<span class="prow-chip chip-green">In progress</span>',
        pending: '<span class="prow-chip chip-blue">Pending</span>',
        noshow: '<span class="prow-chip chip-pink">No-show</span>',
        cancelled: '<span class="prow-chip chip-pink">Cancelled</span>',
        done: '<span class="prow-chip chip-blue">Completed</span>'
      };
      var rows = hist.map(function (r) {
        var pill = HIST_PILL[r[3]] || HIST_PILL.done;
        return "<tr><td><b>" + esc(r[0]) + "</b></td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td><td>" + pill + "</td></tr>";
      }).join("");
      return '<table class="mini-table"><thead><tr><th>Date</th><th>Doctor</th><th>Department</th><th>Status</th></tr></thead><tbody>' + rows + "</tbody></table>";
    }

    /* ---------- نافذة تعديل بيانات المريض ---------- */
    var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

    function ageFromBirth(str) {
      var s = String(str || "").trim();
      var d = null;
      var m = /^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/.exec(s);
      if (m) {
        var mi = MONTHS[m[2].slice(0, 3).toLowerCase()];
        if (mi != null) d = new Date(Number(m[3]), mi, Number(m[1]));
      }
      if (!d) {
        var iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
        if (iso) d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
      }
      if (!d || isNaN(d.getTime())) return null;
      var now = new Date();
      var age = now.getFullYear() - d.getFullYear();
      var months = now.getMonth() - d.getMonth();
      if (months < 0 || (months === 0 && now.getDate() < d.getDate())) age--;
      return age >= 0 && age < 130 ? age : null;
    }

    function normalisePhone(v) {
      var raw = String(v || "").trim();
      return raw ? Store.formatPhone(raw) : "";
    }

    function editField(id, label, opts) {
      opts = opts || {};
      return '<label class="pt-edit-field' + (opts.wide ? " pt-edit-wide" : "") + '">' +
        '<span class="resched-label">' + esc(label) + '</span>' +
        '<input class="resched-input" id="' + id + '" type="' + (opts.type || "text") + '"' +
        (opts.mode ? ' inputmode="' + opts.mode + '"' : "") + ' autocomplete="off">' +
      '</label>';
    }

    function editVal(sel, v) { var el = $(sel); if (el) el.value = v == null ? "" : v; }
    function editGet(sel) { var el = $(sel); return el ? el.value.trim() : ""; }

    function editError(msg) {
      var box = $("#ptEditError");
      if (box) box.textContent = msg || "";
    }

    function buildEditModal() {
      var el = document.createElement("div");
      el.className = "modal is-hidden";
      el.id = "ptEditModal";
      el.innerHTML =
        '<div class="modal-scrim" data-pt-edit-close></div>' +
        '<div class="modal-card modal-card-left pt-edit-card" role="dialog" aria-modal="true" aria-labelledby="ptEditTitle">' +
          '<h3 class="modal-title" id="ptEditTitle">Edit patient</h3>' +
          '<p class="modal-sub" id="ptEditWho"></p>' +
          '<div class="pt-edit-grid">' +
            editField("peName", "Full name", { wide: true }) +
            editField("peBirth", "Birth date", {}) +
            editField("peAge", "Age", { mode: "numeric" }) +
            '<label class="pt-edit-field"><span class="resched-label">Gender</span>' +
              '<select class="resched-input" id="peSex"><option>Male</option><option>Female</option></select></label>' +
            editField("pePhone", "Phone", { mode: "tel" }) +
            editField("peEmail", "Email", { type: "email" }) +
            editField("peNid", "National ID (optional)", {}) +
            editField("peAddress", "Address", { wide: true }) +
            editField("peEmName", "Emergency contact", {}) +
            editField("peEmRel", "Relation", {}) +
            editField("peEmPhone", "Emergency phone", { mode: "tel" }) +
          '</div>' +
          '<p class="pt-edit-error" id="ptEditError"></p>' +
          '<div class="resched-actions">' +
            '<button class="btn btn-pill btn-ghost" type="button" data-pt-edit-close>Cancel</button>' +
            '<button class="btn btn-pill" type="button" id="ptEditSave">Save changes</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(el);
      el.addEventListener("click", function (e) {
        if (e.target.closest("[data-pt-edit-close]")) closeEdit();
      });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Escape") closeEdit();
        if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); saveEdit(); }
      });
      $("#ptEditSave", el).addEventListener("click", saveEdit);
      return el;
    }

    function openEdit() {
      var p = ptSelected ? Store.patient(ptSelected) : null;
      if (!p) return;
      if (!editModal) editModal = buildEditModal();
      var em = p.emergency || {};
      editVal("#peName", p.name);
      editVal("#peBirth", p.birth);
      editVal("#peAge", p.age);
      editVal("#peSex", p.sex === "Female" ? "Female" : "Male");
      editVal("#pePhone", p.phone);
      editVal("#peEmail", p.email);
      editVal("#peNid", p.nid);
      editVal("#peAddress", p.address);
      editVal("#peEmName", em.name === "Not provided" ? "" : em.name);
      editVal("#peEmRel", em.relation === "—" ? "" : em.relation);
      editVal("#peEmPhone", em.phone === "—" ? "" : em.phone);
      $("#ptEditWho").textContent = p.id + " · " + (p.phone ? Store.formatPhone(p.phone) : "no phone yet");
      editError("");
      editModal.classList.remove("is-hidden");
      document.body.style.overflow = "hidden";
      setTimeout(function () { var n = $("#peName"); if (n) { n.focus(); n.select(); } }, 30);
    }

    function closeEdit() {
      if (!editModal) return;
      editModal.classList.add("is-hidden");
      document.body.style.overflow = "";
    }

    function saveEdit() {
      var p = ptSelected ? Store.patient(ptSelected) : null;
      if (!p) return;

      var name = editGet("#peName");
      if (!name) { editError("Name is required."); var f = $("#peName"); if (f) f.focus(); return; }

      var birth = editGet("#peBirth");
      var typedAge = editGet("#peAge").replace(/\D/g, "");
      var computed = ageFromBirth(birth);
      var age = computed != null ? computed : (typedAge ? Number(typedAge) : "");

      var emName = editGet("#peEmName");
      var emRel = editGet("#peEmRel");
      var emPhone = normalisePhone(editGet("#peEmPhone"));
      var emergency = (emName || emRel || emPhone)
        ? { name: emName || "—", relation: emRel || "—", phone: emPhone || "—" }
        : null;

      Store.updatePatient(p.id, {
        name: name,
        birth: birth,
        age: age,
        sex: editGet("#peSex") || "Male",
        phone: normalisePhone(editGet("#pePhone")),
        email: editGet("#peEmail"),
        nid: editGet("#peNid"),
        address: editGet("#peAddress"),
        emergency: emergency
      });

      /* الاسم الجديد يمشي على المواعيد والتكتات اللي مربوطة بالمريض */
      Store.appointments().forEach(function (a) {
        if (a.patientId === p.id && a.patient !== name) Store.updateAppointment(a.id, { patient: name });
      });
      Store.tickets().forEach(function (t) {
        if (t.patientId === p.id && t.patient !== name) Store.updateTicket(t.code, { patient: name });
      });

      closeEdit();
      renderPtList();
    }

    function renderPtDetail() {
      var box = $("#ptDetail");
      var p = ptSelected ? Store.patient(ptSelected) : null;
      if (!p) { box.innerHTML = '<div class="empty-state"><p class="empty-title">No patient selected</p><p class="empty-sub">Pick a patient from the directory</p></div>'; return; }

      var em = p.emergency || { name: "Not provided", relation: "—", phone: "—" };
      var chip = p.source === "app"
        ? '<span class="prow-chip chip-green">Registered via app</span>'
        : '<span class="prow-chip chip-blue">Added by reception</span>';

      box.innerHTML =
        '<div class="det-head"><div class="det-ava">' + esc(Store.initials(p.name)) + "</div>" +
        "<div><h2 class=\"det-name\">" + esc(p.name) + "</h2>" +
        '<div class="det-meta"><span>' + esc(p.id) + "</span>" + chip + "</div></div>" +
        '<div class="det-actions"><button class="btn btn-pill btn-ghost" type="button" data-pt-edit>Edit</button>' +
        '<a class="btn btn-pill btn-dark" href="book-appointment.html?pid=' + encodeURIComponent(p.id) + '"><img src="../assets/img/icons/plus.svg" alt="" width="11" height="11"> Book Appointment</a></div></div>' +
        '<div class="det-tabs">' +
          '<button class="tab is-active" type="button" data-tab="info">Personal Info</button>' +
          '<button class="tab" type="button" data-tab="appts">Appointments</button>' +
          '<button class="tab" type="button" data-tab="docs">Documents</button>' +
        "</div>" +
        '<div class="tab-panel" data-panel="info">' +
          '<div class="kv-grid">' + kv("Birth date", p.birth) + kv("Age", p.age ? p.age + " years" : "") + kv("Gender", p.sex) +
          kv("Phone", Store.formatPhone(p.phone)) + kv("Email", p.email) + kv("National ID", p.nid) +
          '<div style="grid-column:1/-1">' + '<div class="kv-label">Address</div><div class="kv-value">' + esc(p.address || "—") + "</div></div></div>" +
          '<div class="info-block"><div class="info-block-head"><img src="../assets/img/icons/phone-call.svg" alt=""> Emergency contact</div>' +
          '<div class="kv-grid">' + kv("Name", em.name) + kv("Relation", em.relation) + kv("Phone", Store.formatPhone(em.phone)) + "</div></div>" +
          '<div class="locked"><img src="../assets/img/icons/lock.svg" alt=""><div><b>Medical info</b>Medical records are visible to doctors only</div></div>' +
          '<h3 class="sect-title">Appointment history <button class="sect-link" type="button" data-tab-go="appts">View all</button></h3>' + historyTable(p) +
        "</div>" +
        '<div class="tab-panel is-hidden" data-panel="appts">' +
          '<h3 class="sect-title" style="margin-top:4px">All appointments</h3>' + historyTable(p) +
        "</div>" +
        '<div class="tab-panel is-hidden" data-panel="docs">' +
          '<div class="empty-state"><div class="empty-icon"><img src="../assets/img/icons/file-pdf.svg" alt="" width="18" height="18"></div>' +
          '<p class="empty-title">No documents yet</p><p class="empty-sub">Visit reports and lab results will appear here</p></div>' +
        "</div>";
    }

    ptList.addEventListener("click", function (e) {
      var row = e.target.closest("[data-pt]");
      if (!row) return;
      ptSelected = row.getAttribute("data-pt");
      renderPtList();
    });

    $("#ptDetail").addEventListener("click", function (e) {
      if (e.target.closest("[data-pt-edit]")) { openEdit(); return; }

      var go = e.target.closest("[data-tab-go]");
      var tab = go ? $('[data-tab="' + go.getAttribute("data-tab-go") + '"]', this) : e.target.closest("[data-tab]");
      if (!tab) return;
      $$(".tab", this).forEach(function (t) { t.classList.remove("is-active"); });
      tab.classList.add("is-active");
      $$("[data-panel]", this).forEach(function (p) {
        p.classList.toggle("is-hidden", p.getAttribute("data-panel") !== tab.getAttribute("data-tab"));
      });
    });

    var ptPager = $("#ptPager");
    if (ptPager) {
      ptPager.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-page]");
        if (!btn || btn.disabled) return;
        ptPage = Number(btn.getAttribute("data-page")) || 1;
        ptSelected = null;
        renderPtList();
      });
    }

    ptList.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var row = e.target.closest("[data-pt]");
      if (!row) return;
      e.preventDefault();
      ptSelected = row.getAttribute("data-pt");
      renderPtList();
    });

    $("#ptSearch").addEventListener("input", function () { ptQuery = this.value.trim(); ptPage = 1; renderPtList(); });

    $$("#ptFilters .fchip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        $$("#ptFilters .fchip").forEach(function (c) { c.classList.remove("is-active"); });
        this.classList.add("is-active");
        ptFilter = this.getAttribute("data-pt-filter");
        ptPage = 1;
        renderPtList();
      });
    });

    if (params.get("pid") && Store.patient(params.get("pid"))) ptSelected = params.get("pid");
    if (params.get("q")) {
      ptQuery = params.get("q").trim();
      if ($("#ptSearch")) $("#ptSearch").value = ptQuery;
    }

    renderPtList();

    if (Store.onChange) Store.onChange(function () { renderPtList(); renderPtDetail(); });
  }

  /* =====================================================
     دليل مرضى الطبيب
  ===================================================== */
  var dpList = $("#dpList");

  if (dpList) {
    var dpFilter = "all";
    var dpQuery = "";
    var dpSelected = null;
    var dpPage = 1;
    var DP_PER_PAGE = 6;

    function dTone(p) { return p.inRoom ? "is-green" : (p.allergy ? "is-pink" : (p.apptToday ? "is-green" : "is-blue")); }

    function dChip(p) {
      if (p.inRoom) return '<span class="prow-chip chip-green">In room now</span>';
      if (p.allergy) return '<span class="prow-chip chip-pink">Allergy</span>';
      if (p.apptToday) return '<span class="prow-chip chip-green">Appointment today</span>';
      return "";
    }

    function dMatches(p) {
      if (dpQuery) {
        var q = dpQuery.toLowerCase();
        var phone = String(p.phone).replace(/\s/g, "");
        if (p.name.toLowerCase().indexOf(q) < 0 && p.id.toLowerCase().indexOf(q) < 0 && phone.indexOf(q.replace(/\s/g, "")) < 0) return false;
      }
      if (dpFilter === "today") return !!p.apptToday;
      if (dpFilter === "allergy") return !!p.allergy;
      if (dpFilter === "followup") return !!p.chronic;
      return true;
    }

    function renderDpPager(pages) {
      var box = $("#dpPager");
      if (!box) return;
      if (pages <= 1) { box.innerHTML = ""; return; }
      var html = '<button class="pg" type="button" data-dpage="' + (dpPage - 1) + '" aria-label="Previous page"' +
        (dpPage === 1 ? " disabled" : "") + '><img src="../assets/img/icons/chevron-left.svg" alt=""></button>';
      for (var i = 1; i <= pages; i++) {
        html += '<button class="pg' + (i === dpPage ? " is-active" : "") + '" type="button" data-dpage="' + i + '">' + i + "</button>";
      }
      html += '<button class="pg" type="button" data-dpage="' + (dpPage + 1) + '" aria-label="Next page"' +
        (dpPage === pages ? " disabled" : "") + '><img src="../assets/img/icons/chevron-right.svg" alt=""></button>';
      box.innerHTML = html;
    }

    function renderDp() {
      var rows = Store.doctorPatients().filter(dMatches);
      var pages = Math.max(1, Math.ceil(rows.length / DP_PER_PAGE));
      if (dpPage > pages) dpPage = pages;
      if (dpPage < 1) dpPage = 1;
      var start = (dpPage - 1) * DP_PER_PAGE;
      var pageRows = rows.slice(start, start + DP_PER_PAGE);

      var selIdx = -1;
      rows.forEach(function (p, i) { if (p.id === dpSelected) selIdx = i; });
      if (selIdx === -1) {
        dpSelected = pageRows.length ? pageRows[0].id : (rows.length ? rows[0].id : null);
      } else if (selIdx < start || selIdx >= start + DP_PER_PAGE) {
        dpPage = Math.floor(selIdx / DP_PER_PAGE) + 1;
        start = (dpPage - 1) * DP_PER_PAGE;
        pageRows = rows.slice(start, start + DP_PER_PAGE);
      }

      dpList.innerHTML = pageRows.map(function (p) {
        return '<div class="prow ' + dTone(p) + (p.id === dpSelected ? " is-selected" : "") + '" data-dp="' + esc(p.id) + '" tabindex="0">' +
          '<span class="prow-dot"></span><span class="prow-ava">' + esc(Store.initials(p.name)) + "</span>" +
          '<div class="prow-main"><div class="prow-top"><span class="prow-name">' + esc(p.name) + "</span>" +
          '<span class="prow-id">' + esc(p.id) + "</span>" + dChip(p) + "</div>" +
          '<div class="prow-meta">' + esc([p.age ? p.age + " yrs" : "", p.sex, Store.formatPhone(p.phone)].filter(Boolean).join(" · ")) + "</div></div>" +
          dots() + barcode(p.id) + "</div>";
      }).join("") || ('<div class="empty-state" style="padding:18px 0">' +
        '<p class="empty-title">No patient matches that search</p>' +
        '<p class="empty-sub">Try another name, patient ID or phone number</p></div>');

      $("#dpCount").textContent = Store.totalDoctorPatients() + " patients";
      $("#dpShowing").textContent = rows.length
        ? "Showing " + (start + 1) + "-" + (start + pageRows.length) + " of " + money(rows.length)
        : "Showing 0 of " + money(rows.length);
      renderDpPager(pages);
      renderDpDetail();
    }

    function renderDpDetail() {
      var box = $("#dpDetail");
      var p = dpSelected ? Store.patient(dpSelected) : null;
      if (!p) { box.innerHTML = '<div class="empty-state"><p class="empty-title">No patient selected</p></div>'; return; }
      var em = p.emergency || { name: "Not provided", relation: "—", phone: "—" };
      var allergyChip = p.allergy ? '<span class="prow-chip chip-pink">Allergy: ' + esc(p.allergy) + "</span>" : "";

      var visits = (HISTORY[p.id] || (p.isNew ? [] : [["25 Nov 2026", "Dr. Sara Ahmed", "Cardiology", "done"], ["14 Oct 2026", "Dr. Sara Ahmed", "Cardiology", "done"], ["02 Sep 2026", "Dr. Sara Ahmed", "Cardiology", "done"]]));
      var visitRows = visits.map(function (v) {
        return '<div class="visit-row"><div class="visit-date">' + esc(v[0]) + "</div>" +
          '<div class="visit-main"><div class="visit-doc">' + esc(v[1]) + " · " + esc(v[2]) + "</div>" +
          '<div class="visit-dept">' + ["Hypertension follow-up", "Elevated blood pressure", "Routine cardiac review"][visits.indexOf(v) % 3] + "</div></div>" +
          '<span class="visit-file is-empty">Report not uploaded</span></div>';
      }).join("");

      box.innerHTML =
        '<div class="det-head"><div class="det-ava">' + esc(Store.initials(p.name)) + "</div>" +
        '<div><h2 class="det-name">' + esc(p.name) + "</h2>" +
        '<div class="det-meta"><span>' + esc(p.id) + " · " + esc(p.age) + " yrs · " + esc(p.sex) + "</span>" + allergyChip + "</div></div>" +
        '<div class="det-actions"><a class="btn btn-pill btn-dark" href="new-visit.html?pid=' + encodeURIComponent(p.id) + '"><img src="../assets/img/icons/play.svg" alt="" width="10" height="10"> Start Visit</a>' +
        '<a class="btn btn-pill btn-ghost" href="dashboard.html"><img src="../assets/img/icons/arrow-left.svg" alt="" width="10" height="10"> Back to Dashboard</a></div></div>' +
        '<div class="det-tabs">' +
          '<button class="tab is-active" type="button" data-tab="med">Medical</button>' +
          '<button class="tab" type="button" data-tab="visits">Visits</button>' +
          '<button class="tab" type="button" data-tab="rx">Prescriptions</button>' +
          '<button class="tab" type="button" data-tab="info">Personal Info</button>' +
        "</div>" +
        '<div class="tab-panel" data-panel="med">' +
          '<div class="med-strip"><img src="../assets/img/icons/lock.svg" alt=""> Medical information - visible to doctors only</div>' +
          '<div class="med-cards">' +
            '<div class="med-card is-red"><div class="med-card-title">Allergies</div>' +
              (p.allergy ? '<span class="med-tag"><img src="../assets/img/icons/alert.svg" alt="">' + esc(p.allergy) + "</span>" : '<span class="med-tag">None recorded</span>') + "</div>" +
            '<div class="med-card is-blue"><div class="med-card-title">Chronic conditions</div>' +
              (p.chronic ? '<span class="med-tag"><img src="../assets/img/icons/heart.svg" alt="">' + esc(p.chronic) + " · Since 2023</span>" : '<span class="med-tag">None recorded</span>') + "</div>" +
          "</div>" +
          '<h3 class="sect-title">Last vitals <span class="sect-link" style="color:#8b9bad">' + esc(p.lastVisit || "25 Nov 2026") + "</span></h3>" +
          '<div class="vmini-row">' +
            '<div class="vmini"><img src="../assets/img/icons/pulse.svg" alt=""><div><div class="vmini-label">Blood pressure</div><div class="vmini-value">120/80 mmHg</div></div></div>' +
            '<div class="vmini"><img src="../assets/img/icons/heart.svg" alt=""><div><div class="vmini-label">Heart rate</div><div class="vmini-value">75 bpm</div></div></div>' +
            '<div class="vmini"><img src="../assets/img/icons/droplet.svg" alt=""><div><div class="vmini-label">Temperature</div><div class="vmini-value">37°C</div></div></div>' +
          "</div>" +
          '<h3 class="sect-title">Previous visits</h3><div>' + visitRows + "</div>" +
          '<h3 class="sect-title">Current medication</h3>' +
          '<div class="med-list">' +
            '<div class="med-row"><img src="../assets/img/icons/syringe.svg" alt=""><b>Amlodipine 5 mg</b> · once daily</div>' +
            '<div class="med-row"><img src="../assets/img/icons/syringe.svg" alt=""><b>Losartan 50 mg</b> · once daily</div>' +
          "</div>" +
        "</div>" +
        '<div class="tab-panel is-hidden" data-panel="visits"><h3 class="sect-title" style="margin-top:4px">Visit history</h3><div>' + visitRows + "</div></div>" +
        '<div class="tab-panel is-hidden" data-panel="rx">' +
          '<div class="med-list" style="margin-top:4px">' +
            '<div class="med-row"><img src="../assets/img/icons/rx.svg" alt=""><b>Aspirin 81 mg</b> · Once daily · 30 days · After food</div>' +
            '<div class="med-row"><img src="../assets/img/icons/rx.svg" alt=""><b>Amlodipine 5 mg</b> · Once daily · 30 days · Same time daily</div>' +
          "</div></div>" +
        '<div class="tab-panel is-hidden" data-panel="info"><div class="kv-grid">' +
          kv("Birth date", p.birth) + kv("Age", p.age ? p.age + " years" : "") + kv("Gender", p.sex) +
          kv("Phone", Store.formatPhone(p.phone)) + kv("Email", p.email) + kv("National ID", p.nid) +
          '<div style="grid-column:1/-1"><div class="kv-label">Address</div><div class="kv-value">' + esc(p.address || "—") + "</div></div></div>" +
          '<div class="info-block"><div class="info-block-head"><img src="../assets/img/icons/phone-call.svg" alt=""> Emergency contact</div>' +
          '<div class="kv-grid">' + kv("Name", em.name) + kv("Relation", em.relation) + kv("Phone", Store.formatPhone(em.phone)) + "</div></div></div>";
    }

    dpList.addEventListener("click", function (e) {
      var row = e.target.closest("[data-dp]");
      if (!row) return;
      dpSelected = row.getAttribute("data-dp");
      renderDp();
    });

    $("#dpDetail").addEventListener("click", function (e) {
      var tab = e.target.closest("[data-tab]");
      if (!tab) return;
      $$(".tab", this).forEach(function (t) { t.classList.remove("is-active"); });
      tab.classList.add("is-active");
      $$("[data-panel]", this).forEach(function (p) {
        p.classList.toggle("is-hidden", p.getAttribute("data-panel") !== tab.getAttribute("data-tab"));
      });
    });

    $("#dpSearch").addEventListener("input", function () { dpQuery = this.value.trim(); dpPage = 1; renderDp(); });

    var dpPager = $("#dpPager");
    if (dpPager) {
      dpPager.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-dpage]");
        if (!btn || btn.disabled) return;
        dpPage = Number(btn.getAttribute("data-dpage")) || 1;
        dpSelected = null;
        renderDp();
      });
    }

    dpList.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var row = e.target.closest("[data-dp]");
      if (!row) return;
      e.preventDefault();
      dpSelected = row.getAttribute("data-dp");
      renderDp();
    });
    $$("#dpFilters .fchip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        $$("#dpFilters .fchip").forEach(function (c) { c.classList.remove("is-active"); });
        this.classList.add("is-active");
        dpFilter = this.getAttribute("data-dp-filter");
        dpPage = 1;
        renderDp();
      });
    });

    renderDp();

    if (Store.onChange) Store.onChange(function () { renderDp(); renderDpDetail(); });
  }


  /* =====================================================
     تسجيل مريض جديد
  ===================================================== */
  var regCard = $("#regCard");

  if (regCard) {
    var regStep = 1;
    var regDone = false;
    var TITLES = {
      1: ["Personal Info", "Enter the patient's name, age and gender."],
      2: ["Contact", "Enter the patient's phone number and address."],
      3: ["Emergency Contact", "Who we call if something happens during the visit."]
    };

    function rv(id) { var el = $("#" + id); return el ? String(el.value || "").trim() : ""; }

    /* ---- المحافظة والمدينة: قايمة منسدلة قابلة للبحث، وبياناتها من المخزن ---- */
    var govSel = window.BalshafaSelect ? window.BalshafaSelect.mount({
      box: $("#rpGovBox"), btn: $("#rpGovBtn"), valueEl: $("#rpGovValue"),
      panel: $("#rpGovPanel"), search: $("#rpGovSearch"), list: $("#rpGovList"),
      foot: $("#rpGovFoot"), input: $("#rpGov"),
      placeholder: "Select governorate", label: "governorates",
      options: function () {
        return Store.governorates().map(function (g) { return g.name; });
      },
      onChange: function () {
        if (citySel) { citySel.set(""); citySel.refresh(); }
      }
    }) : null;

    var citySel = window.BalshafaSelect ? window.BalshafaSelect.mount({
      box: $("#rpCityBox"), btn: $("#rpCityBtn"), valueEl: $("#rpCityValue"),
      panel: $("#rpCityPanel"), search: $("#rpCitySearch"), list: $("#rpCityList"),
      foot: $("#rpCityFoot"), input: $("#rpCity"),
      placeholder: "Select city", label: "cities",
      emptyNote: "Choose a governorate first",
      options: function () { return rv("rpGov") ? Store.citiesFor(rv("rpGov")) : []; }
    }) : null;

    /* ---- الجنس: اختيار من اتنين، والقيمة في #rpSex ---- */
    function setSex(v) {
      var box = $("#rpSexBox");
      if (!box) return;
      $$(".seg-btn", box).forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-sex") === v); });
      var input = $("#rpSex");
      if (input) input.value = v || "";
    }
    var sexBox = $("#rpSexBox");
    if (sexBox) {
      sexBox.addEventListener("click", function (e) {
        var btn = e.target.closest(".seg-btn");
        if (!btn) return;
        setSex(btn.getAttribute("data-sex"));
        updateWrist();
        setChecklist();
      });
    }
    function onlyDigits(v) { return String(v).replace(/\D/g, ""); }
    function phoneOk() { var d = onlyDigits(rv("rpPhone")); return d.length === 11 && d.charAt(0) === "0"; }

    function updateWrist() {
      var name = rv("rpName"), age = rv("rpAge"), sex = rv("rpSex"), phone = rv("rpPhone");
      $("#wName").textContent = name;
      $("#wMeta").textContent = [age ? age + " yrs" : "", sex, phone ? Store.formatPhone(phone) : ""].filter(Boolean).join(" · ");
      $("#wristSub").textContent = regDone
        ? "Patient ID assigned. The wristband is ready to print."
        : "The wristband updates as you enter patient details.";
    }

    function setChecklist() {
      var personal = rv("rpName") && rv("rpAge") && rv("rpSex");
      var contact = phoneOk();
      var emergency = rv("rpEmName") && rv("rpEmPhone");

      function paint(n, state) {
        var row = $('[data-chk="' + n + '"]');
        if (!row) return;
        row.classList.toggle("is-done", state === "done");
        row.classList.toggle("is-progress", state === "progress");
        $(".chk-state", row).textContent = state === "done" ? "Complete" : (state === "progress" ? "In progress …" : "Pending …");
      }

      if (regDone) { paint(1, "done"); paint(2, "done"); paint(3, "done"); return; }
      if (regStep === 1) { paint(1, personal ? "done" : "progress"); paint(2, "pending"); paint(3, "pending"); }
      else if (regStep === 2) { paint(1, "done"); paint(2, contact ? "done" : "progress"); paint(3, "pending"); }
      else { paint(1, "done"); paint(2, "done"); paint(3, emergency ? "done" : "progress"); }
    }

    function setProgress() {
      var track = $("#rpTrack");
      var p = regDone ? "100%" : (regStep === 1 ? "20%" : (regStep === 2 ? "57%" : "100%"));
      track.style.setProperty("--p", p);
      track.classList.toggle("has-progress", regStep >= 2 || regDone);
      track.classList.toggle("is-complete", regDone);
      $("#rpCount").textContent = regDone ? "3 of 3 steps complete" : "Step " + regStep + " of 3";

      $$("[data-step-dot]").forEach(function (dot) {
        var n = Number(dot.getAttribute("data-step-dot"));
        dot.classList.remove("is-active", "is-done");
        if (regDone || n < regStep) dot.classList.add("is-done");
        else if (n === regStep) dot.classList.add("is-active");
      });
    }

    function showStep(n) {
      regStep = n;
      $("#regTitle").textContent = TITLES[n][0];
      $("#regSub").textContent = TITLES[n][1];
      $$("#regFields .rf").forEach(function (f) {
        var s = f.getAttribute("data-step");
        f.classList.toggle("is-hidden", s.indexOf(String(n)) < 0);
      });
      $("#regNext").innerHTML = (n === 3 ? "Register patient" : "Next: Emergency Contact") +
        ' <img src="../assets/img/icons/arrow-right.svg" alt="" width="11" height="11">';
      $("#rpPhoneErr").classList.add("is-hidden");
      $("#rpPhoneBox").classList.remove("is-error");
      $("#regNext").disabled = (n === 1 && !rv("rpName"));
      setProgress();
      setChecklist();
    }

    function showSuccess(p) {
      regDone = true;
      var regHead = $(".reg-form-head");
      if (regHead) regHead.classList.add("is-hidden");
      $("#regFields").classList.add("is-hidden");
      $("#regFoot").classList.add("is-hidden");
      $("#regSuccess").classList.remove("is-hidden");
      $("#succFoot").classList.remove("is-hidden");
      $("#succName").textContent = p.name;
      $("#succId").textContent = p.id;
      $("#succPhone").textContent = Store.formatPhone(p.phone);
      $("#succSub").textContent = p.name + " has been added to the patient directory.";
      $("#wName").textContent = p.name;
      $("#wMeta").textContent = [p.age ? p.age + " yrs" : "", p.sex, Store.formatPhone(p.phone)].filter(Boolean).join(" · ");
      $("#wId").textContent = p.id;
      $("#wBarId").textContent = p.id;
      $("#wristNote").innerHTML = '<span class="wrist-registered">Registered ✓</span>';
      setProgress();
      setChecklist();
      updateWrist();
    }

    function submitReg() {
      var p = Store.addPatient({
        name: rv("rpName"),
        age: parseInt(rv("rpAge"), 10) || 30,
        sex: rv("rpSex") || "Male",
        phone: rv("rpPhone"),
        email: rv("rpEmail"),
        gov: rv("rpGov"),
        city: rv("rpCity"),
        street: rv("rpStreet"),
        emergency: rv("rpEmName") ? { name: rv("rpEmName"), relation: rv("rpEmRel") || "—", phone: rv("rpEmPhone") } : null
      });
      showSuccess(p);
    }

    $("#regNext").addEventListener("click", function () {
      if (regStep === 1) {
        if (!rv("rpName")) { $("#rpName").focus(); return; }
        showStep(2);
        if (!phoneOk()) {
          $("#rpPhoneErr").classList.remove("is-hidden");
          $("#rpPhoneBox").classList.add("is-error");
        }
        return;
      }
      if (regStep === 2) {
        if (!phoneOk()) {
          $("#rpPhoneErr").classList.remove("is-hidden");
          $("#rpPhoneBox").classList.add("is-error");
          $("#rpPhone").focus();
          return;
        }
        showStep(3);
        return;
      }
      if (!rv("rpEmName")) { $("#rpEmName").focus(); return; }
      submitReg();
    });

    $("#regBack").addEventListener("click", function (e) {
      if (regStep > 1 && !regDone) {
        e.preventDefault();
        showStep(regStep - 1);
      }
    });

    $$("#regFields input, #regFields select").forEach(function (el) {
      el.addEventListener("input", function () {
        if (el.id === "rpPhone" && phoneOk()) {
          $("#rpPhoneErr").classList.add("is-hidden");
          $("#rpPhoneBox").classList.remove("is-error");
        }
        updateWrist();
        setChecklist();
        if (regStep === 1) $("#regNext").disabled = !rv("rpName");
      });
    });

    $("#succPrint").addEventListener("click", function () {
      this.innerHTML = '<img src="../assets/img/icons/check.svg" alt="" width="11" height="11"> Wristband sent to printer';
    });

    /* ?demo=1 / ?demo=err تملأ الحقول للعرض والصور */
    var demo = params.get("demo");
    if (demo) {
      $("#rpName").value = "Youssef Adel";
      $("#rpAge").value = "28";
      setSex("Male");
      $("#rpPhone").value = demo === "err" ? "010 123" : "010 1234 5678";
      $("#rpEmail").value = "youssef.adel@example.com";
      if (govSel) govSel.set("Cairo"); else $("#rpGov").value = "Cairo";
      if (citySel) citySel.set("Nasr City"); else $("#rpCity").value = "Nasr City";
      $("#rpStreet").value = "12 Abbas El-Akkad";
    }

    var startStep = Number(params.get("step"));
    showStep(startStep >= 1 && startStep <= 3 ? startStep : 1);
    if (startStep === 2 && demo === "err") {
      $("#rpPhoneErr").classList.remove("is-hidden");
      $("#rpPhoneBox").classList.add("is-error");
    }
    updateWrist();

    if (params.get("done") === "1") {
      $("#rpName").value = "Youssef Adel";
      $("#rpAge").value = "28";
      setSex("Male");
      $("#rpPhone").value = "010 1234 5678";
      showSuccess(Store.addPatient({ name: "Youssef Adel", age: 28, sex: "Male", phone: "010 1234 5678", gov: "Cairo", city: "Nasr City", street: "12 Abbas El-Akkad", emergency: { name: "Omar Adel", relation: "Brother", phone: "010 0000 0190" } }));
    }
  }

  /* =====================================================
     زيارة جديدة — الطبيب
  ===================================================== */
  var visitModal = $("#visitModal");

  if (visitModal) {
    var secs = 6 * 60 + 12;
    var timerEl = $("#visitTimer");
    setInterval(function () {
      secs++;
      var m = Math.floor(secs / 60), s = secs % 60;
      timerEl.textContent = (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
    }, 1000);

    var sw = $("#followSwitch");
    sw.addEventListener("click", function () {
      this.setAttribute("aria-checked", this.getAttribute("aria-checked") === "true" ? "false" : "true");
    });

    $("#rxAdd").addEventListener("click", function () {
      var tr = document.createElement("tr");
      tr.innerHTML = '<td contenteditable="true">New medicine</td><td contenteditable="true">—</td><td contenteditable="true">—</td><td contenteditable="true">—</td><td contenteditable="true">—</td>';
      $("#rxRows").appendChild(tr);
      tr.querySelector("td").focus();
    });

    $(".file-x").addEventListener("click", function () {
      this.closest(".file-chip").remove();
    });

    function openModal() { visitModal.classList.remove("is-hidden"); }

    $("#visitComplete").addEventListener("click", function () {
      Store.addVisit({
        patient: "Mariam Ahmed", patientId: "P-10261", doctor: "Dr. Sara Ahmed",
        symptoms: $("#nvSymptoms").value, diagnosis: $("#nvDiagnosis").value, plan: $("#nvPlan").value,
        followUp: sw.getAttribute("aria-checked") === "true"
      });
      Store.removeTicket("A-024");
      openModal();
    });

    $("#visitDraft").addEventListener("click", function () {
      Store.addVisit({ patient: "Mariam Ahmed", patientId: "P-10261", draft: true });
      this.textContent = "Draft saved";
    });

    $$("[data-close-modal]").forEach(function (el) { el.addEventListener("click", function () { visitModal.classList.add("is-hidden"); }); });

    if (params.get("done") === "1") openModal();
  }


  /* =====================================================
     الداشبورد — أرقام وقوائم من المخزن
  ===================================================== */
  if ($("#statAppts")) {
    var PILLS = {
      progress: ["pill-progress", "In progress"], checked: ["pill-checked", "Checked-in"],
      confirmed: ["pill-confirmed", "Confirmed"], pending: ["pill-pending", "Pending"],
      done: ["pill-done", "Completed"], noshow: ["pill-noshow", "No-show"],
      cancelled: ["pill-cancelled", "Cancelled"]
    };
    var dashQuery = "";

    /* ---- الطابور ---- */
    function roomTicket() {
      var list = Store.tickets().filter(function (t) { return t.status === "room"; });
      if (!list.length) return null;
      var pick = list[0];
      list.forEach(function (t) { if ((t.calledAt || 0) > (pick.calledAt || 0)) pick = t; });
      return pick;
    }

    function promote(doctor) {
      var t = callCandidate(doctor);
      if (t) Store.updateTicket(t.code, { status: "room", minutes: 0, chip: "", calledAt: Date.now() });
      return t;
    }

    function doctorNamed(name) {
      var found = null;
      Store.doctors().forEach(function (d) { if (d.name === name) found = d; });
      return found;
    }

    /* ---- Now serving ---- */
    function renderNow() {
      var cur = roomTicket();
      var doc = doctorNamed(cur ? cur.doctor : "");
      if (!doc) { var d0 = Store.doctors()[0]; doc = d0 || null; }

      $("#nowCode").textContent = cur ? cur.code : "—";
      $("#nowName").textContent = cur ? cur.patient : "No one in the room";
      $("#nowMeta").textContent = cur
        ? cur.doctor + (doc ? " · " + doc.dept + " · Room " + doc.room : "")
        : "Call the next patient from the waiting queue";
      var corner = $(".now-corner");
      if (corner && doc) corner.textContent = doc.dept + " Wing · Counter 1";
    }

    /* ---- Waiting queue ---- */
    function renderQueue() {
      var waiting = Store.tickets().filter(function (t) { return t.status === "waiting" || t.status === "next"; });
      $("#waitChip").textContent = Store.waitingCount() + " waiting";

      /* نفس كلمة البحث اللي في التوب بار بتفلتر قايمة الانتظار كمان */
      var q = dashQuery.trim().toLowerCase();
      if (q) {
        var digits = q.replace(/\D/g, "");
        waiting = waiting.filter(function (t) {
          var p = t.patientId ? Store.patient(t.patientId) : null;
          var phone = p ? String(p.phone).replace(/\D/g, "") : "";
          return String(t.patient).toLowerCase().indexOf(q) >= 0 ||
            String(t.patientId || "").toLowerCase().indexOf(q) >= 0 ||
            (!!digits && phone.indexOf(digits) >= 0);
        });
      }

      if (!waiting.length) {
        $("#queueList").innerHTML = '<div class="empty-state" style="padding:16px 0">' +
          '<p class="empty-title">' + (q ? "No one in the queue matches that search" : "Nobody is waiting") + '</p>' +
          '<p class="empty-sub">' + (q ? "Clear the search box to see the whole queue" : "Check-ins from the queue page show up here") + '</p></div>';
        return;
      }
      $("#queueList").innerHTML = waiting.slice(0, 3).map(function (t) {
        return '<div class="queue-row" data-ticket="' + esc(t.code) + '"' +
          (t.patientId ? ' data-pt="' + esc(t.patientId) + '"' : "") + ">" +
          '<span class="queue-code">' + esc(t.code) + "</span>" +
          '<div class="queue-body"><div class="queue-name">' + esc(t.patient) + "</div>" +
          '<div class="queue-meta">' + esc(t.doctor) + "</div></div>" +
          '<span class="queue-wait">waiting ' + t.minutes + " min</span>" +
          '<img class="queue-go" src="../assets/img/icons/chevron-right-light.svg" alt="" width="12" height="12"></div>';
      }).join("");
    }

    /* ---- Today's appointments ---- */
    function apptMatches(a, q) {
      var p = a.patientId ? Store.patient(a.patientId) : null;
      var digits = q.replace(/\D/g, "");
      var phone = p ? String(p.phone).replace(/\D/g, "") : "";
      return String(a.patient).toLowerCase().indexOf(q) >= 0 ||
        String(a.patientId || "").toLowerCase().indexOf(q) >= 0 ||
        (!!digits && phone.indexOf(digits) >= 0);
    }

    function todaysAppts() {
      var today = Store.todayISO();
      return Store.appointments().filter(function (a) {
        return (a.date || today) === today && a.status !== "cancelled";
      });
    }

    function renderAppts() {
      var all = todaysAppts();
      var q = dashQuery.trim().toLowerCase();
      var rows = q ? all.filter(function (a) { return apptMatches(a, q); }) : all;
      var extra = Math.max(0, all.length - 7);
      $("#apptSub").textContent = q
        ? "Showing " + rows.length + " of " + (Store.raw.totals.appts + extra) + ' · search "' + dashQuery.trim() + '"'
        : "Showing " + rows.length + " of " + (Store.raw.totals.appts + extra);

      if (!rows.length) {
        $("#apptBody").innerHTML = '<tr><td colspan="6"><div class="empty-state" style="padding:18px 0">' +
          '<p class="empty-title">No appointment matches that search</p>' +
          '<p class="empty-sub">Try the patient name, the patient ID or the phone number</p></div></td></tr>';
        return;
      }
      $("#apptBody").innerHTML = rows.map(function (a) {
        var pill = PILLS[a.status] || PILLS.confirmed;
        return "<tr><td class=\"t-strong\">" + esc(a.time) + "</td>" +
          '<td class="t-strong">' + esc(a.patient) + "</td>" +
          "<td>" + esc(a.doctor) + "</td><td>" + esc(a.dept) + "</td>" +
          '<td><span class="pill ' + pill[0] + '">' + pill[1] + "</span></td>" +
          '<td class="t-right">' + (a.status === "completed" || a.status === "noshow"
            ? '<button class="btn-ghost-sm" type="button" data-open-patient="' + esc(a.patientId || "") + '">Open record</button>'
            : '<button class="btn-ghost-sm btn-ghost-sm-solid" type="button" data-checkin="' +
              esc(a.id) + '">Check-in</button>') + "</td></tr>";
      }).join("");
    }

    /* ---- Pending requests ---- */
    function renderRequests() {
      var box = $("#reqList");
      var list = Store.requests();
      $("#statPending").textContent = list.length;
      if (!box) return;
      if (!list.length) {
        box.innerHTML = '<div class="empty-state" style="padding:16px 0">' +
          '<p class="empty-title">No pending requests</p>' +
          '<p class="empty-sub">Booking requests from the app land here</p></div>';
        return;
      }
      box.innerHTML = list.map(function (r) {
        return '<div class="req">' +
          '<div class="req-name">' + esc(r.patient) + "</div>" +
          '<div class="req-meta">' + esc(r.dept) + " · Today, " + esc(r.time) + "</div>" +
          '<div class="req-actions">' +
          '<button class="req-btn req-btn-ok" type="button" data-confirm="' + esc(r.id) + '">Confirm</button>' +
          '<button class="req-btn req-btn-no" type="button" data-reject="' + esc(r.id) + '">Reject</button>' +
          "</div></div>";
      }).join("");
    }

    /* ---- Counters ---- */
    function renderStats() {
      var totals = Store.raw.totals;
      var appts = todaysAppts();
      var tickets = Store.tickets();
      $("#statAppts").textContent = totals.appts + Math.max(0, appts.length - 7);
      $("#statChecked").textContent = totals.checked + Math.max(0, tickets.length - 16);
      $("#statNoshow").textContent = totals.noshow + Store.appointments().filter(function (a) { return a.noshowNew; }).length;
    }

    /* ---- Registered today ---- */
    function regMeta(p) {
      var bits = [p.source === "app" ? "Registered from the app" : "Registered by reception"];
      if (p.age) bits.push(p.age + " yrs");
      if (p.sex) bits.push(p.sex);
      return bits.join(" · ");
    }

    function renderNewRegs() {
      var fresh = Store.patients().filter(function (p) { return p.isNew; });
      $("#newRegsCard").classList.toggle("is-hidden", !fresh.length);
      $("#newRegsSub").textContent = fresh.length + " new";
      $("#newRegs").innerHTML = fresh.map(function (p) {
        return '<div class="queue-row" data-pt="' + esc(p.id) + '">' +
          '<span class="queue-code" style="font-size:9px">' + esc(p.id) + "</span>" +
          '<div class="queue-body"><div class="queue-name">' + esc(p.name) + "</div>" +
          '<div class="queue-meta">' + esc(regMeta(p)) + "</div></div>" +
          '<span class="queue-wait">just now</span>' +
          '<img class="queue-go" src="../assets/img/icons/chevron-right-light.svg" alt="" width="12" height="12"></div>';
      }).join("");
    }

    function renderAll() {
      syncLanes();
      renderNow(); renderQueue(); renderAppts(); renderRequests(); renderStats(); renderNewRegs();
    }

    /* ---- Actions ---- */
    /* أطول لين فيه حد مستني — عشان زرار الداشبورد يخدم كل الأطباء بالتساوي */
    function busiestLane() {
      var best = null, bestMin = -1;
      Store.doctors().forEach(function (d) {
        var c = callCandidate(d.name);
        if (c && (c.minutes || 0) > bestMin) { bestMin = c.minutes || 0; best = d.name; }
      });
      return best;
    }

    function callNext() {
      var doctor = busiestLane();
      var res = doctor ? callNextInLane(doctor) : null;
      renderAll();
      if (res) toast("Now serving " + res.ticket.code + " · " + res.ticket.patient + " · " + doctor);
      else toast("No one is waiting in any lane");
    }

    function recallNow() {
      var cur = roomTicket();
      if (!cur) { toast("Nobody in the room to call"); return; }
      var doc = doctorNamed(cur.doctor);
      toast("Called again · " + cur.code + " " + cur.patient + (doc ? " · Room " + doc.room : ""));
      var card = $(".now");
      if (card) {
        card.classList.add("is-recalled");
        setTimeout(function () { card.classList.remove("is-recalled"); }, 1400);
      }
    }

    function noShowNow() {
      var cur = roomTicket();
      if (!cur) { toast("Nobody in the room to mark"); return; }
      Store.updateTicket(cur.code, { status: "skipped", minutes: 0, chip: "" });
      var ap = null;
      Store.appointments().forEach(function (a) {
        if (!ap && cur.patientId && a.patientId === cur.patientId) ap = a;
      });
      if (ap) Store.updateAppointment(ap.id, { status: "noshow", noshowNew: true });
      if (cur.patientId && Store.patient(cur.patientId)) Store.updatePatient(cur.patientId, { apptToday: false });
      var nx = promote(cur.doctor);
      toast(cur.code + " " + cur.patient + " marked no-show" + (nx ? " · now serving " + nx.code + " " + nx.patient : ""));
      renderAll();
    }

    function confirmRequest(id) {
      var r = null;
      Store.requests().forEach(function (x) { if (x.id === id) r = x; });
      if (!r) return;
      var p = null;
      Store.patients().forEach(function (x) {
        if (!p && x.name.toLowerCase() === r.patient.toLowerCase()) p = x;
      });
      if (!p) {
        p = Store.addPatient({ name: r.patient, doctor: r.doctor, dept: r.dept, age: "", sex: "" });
        Store.updatePatient(p.id, { source: "app" });
      }
      var doc = doctorNamed(r.doctor);
      Store.addAppointment({
        id: "ap-" + Date.now(),
        patientId: p.id,
        patient: p.name,
        time: r.time,
        day: "",
        doctor: r.doctor,
        dept: r.dept,
        room: doc ? doc.room : "",
        status: "confirmed",
        createdToday: true,
        fromRequest: true
      });
      Store.updatePatient(p.id, { apptToday: true, doctor: r.doctor, dept: r.dept });
      Store.removeRequest(id);
      toast("Confirmed · " + p.name + " · " + r.time + " · " + r.doctor);
      renderAll();
    }

    function rejectRequest(id) {
      var r = null;
      Store.requests().forEach(function (x) { if (x.id === id) r = x; });
      if (!r) return;
      Store.removeRequest(id);
      toast("Request rejected · " + r.patient);
      renderAll();
    }

    function checkIn(id) {
      var ap = null;
      Store.appointments().forEach(function (a) { if (a.id === id) ap = a; });
      if (!ap) return;
      Store.updateAppointment(id, { status: "checked" });
      if (ap.patientId) {
        Store.updatePatient(ap.patientId, { apptToday: true });
        if (!Store.ticketFor(ap.patientId)) {
          var t = Store.addTicket({ patient: ap.patient, patientId: ap.patientId, doctor: ap.doctor, status: "checked", minutes: 0 });
          toast("Checked in · " + ap.patient + " · ticket " + t.code);
        } else {
          toast("Checked in · " + ap.patient);
        }
      } else {
        toast("Checked in · " + ap.patient);
      }
      renderAll();
    }

    $$(".now-actions [data-act]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var act = this.getAttribute("data-act");
        if (act === "next") callNext();
        else if (act === "recall") recallNow();
        else noShowNow();
      });
    });

    $("#reqList").addEventListener("click", function (e) {
      var ok = e.target.closest("[data-confirm]");
      var no = e.target.closest("[data-reject]");
      if (ok) confirmRequest(ok.getAttribute("data-confirm"));
      else if (no) rejectRequest(no.getAttribute("data-reject"));
    });

    $("#apptBody").addEventListener("click", function (e) {
      var open = e.target.closest("[data-open-patient]");
      if (open) {
        var pid0 = open.getAttribute("data-open-patient");
        window.location.href = pid0 ? "patients.html?pid=" + encodeURIComponent(pid0) : "patients.html";
        return;
      }
      var btn = e.target.closest("[data-checkin]");
      if (btn) checkIn(btn.getAttribute("data-checkin"));
    });

    $("#queueList").addEventListener("click", function (e) {
      var row = e.target.closest(".queue-row");
      if (!row) return;
      var pid = row.getAttribute("data-pt");
      window.location.href = pid ? "patients.html?pid=" + encodeURIComponent(pid) : "queue.html";
    });

    $("#newRegs").addEventListener("click", function (e) {
      var row = e.target.closest("[data-pt]");
      if (row) window.location.href = "patients.html?pid=" + encodeURIComponent(row.getAttribute("data-pt"));
    });

    /* ---- Stat tiles ---- */
    var TILE_GO = { statAppts: "appointments.html", statChecked: "queue.html", statNoshow: "appointments.html" };
    Object.keys(TILE_GO).forEach(function (id) {
      var value = document.getElementById(id);
      var tile = value ? value.closest(".stat") : null;
      if (!tile) return;
      tile.setAttribute("role", "link");
      tile.setAttribute("tabindex", "0");
      tile.addEventListener("click", function () { window.location.href = TILE_GO[id]; });
    });
    var pendValue = document.getElementById("statPending");
    var pendTile = pendValue ? pendValue.closest(".stat") : null;
    if (pendTile) {
      pendTile.setAttribute("role", "link");
      pendTile.setAttribute("tabindex", "0");
      pendTile.addEventListener("click", function () {
        var card = $("#reqList");
        if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }

    /* ---- Top bar search ---- */
    var dashSearch = document.getElementById("dashSearch");
    if (dashSearch) {
      dashSearch.addEventListener("input", function () { dashQuery = this.value; renderAppts(); renderQueue(); });
      dashSearch.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        var q = dashQuery.trim().toLowerCase();
        if (!q) return;
        var digits = q.replace(/\D/g, "");
        var hits = Store.patients().filter(function (p) {
          var phone = String(p.phone).replace(/\D/g, "");
          return p.name.toLowerCase().indexOf(q) >= 0 || p.id.toLowerCase().indexOf(q) >= 0 ||
            (!!digits && phone.indexOf(digits) >= 0);
        });
        if (hits.length === 1) window.location.href = "patients.html?pid=" + encodeURIComponent(hits[0].id);
      });
    }

    var bell = document.getElementById("bellBtn");
    if (bell) bell.addEventListener("click", function () { toast("You're all caught up — no new notifications"); });

    renderAll();

    if (Store.onChange) Store.onChange(function () { renderAll(); });
  }

  /* =====================================================
     الموظفين — دليل من المخزن + إضافة
  ===================================================== */
  var empRows = $("#empRows");

  if (empRows) {
    var empRole = "all", empStatus = "all", empQ = "";

    function badgeCard(e) {
      var initials = Store.initials(e.name);
      var roleLine = e.role + (e.dept ? " · " + e.dept : "");
      var off = e.status === "inactive";
      var photo = e.name === "Mona Ali"
        ? '<div class="badge-photo"><img src="../assets/img/staff-photo.jpg" alt=""></div>'
        : '<div class="badge-photo">' + esc(initials) + "</div>";
      return '<div class="badge-cell">' +
        '<article class="badge-card' + (off ? " is-off" : "") + '">' +
          '<div class="badge-top"><img class="ecg" src="../assets/img/icons/ecg-page.svg" alt=""><span class="badge-role">' + esc(e.role) + "</span></div>" +
          '<button class="badge-more" type="button" aria-label="Actions for ' + esc(e.name) + '"><img src="../assets/img/icons/more.svg" alt="" width="11" height="11"></button>' +
          (off ? '<span class="stamp">DEACTIVATED</span>' : "") +
          photo +
          '<div class="badge-name">' + esc(e.name) + "</div>" +
          '<div class="badge-role-line">' + esc(roleLine) + "</div>" +
          '<span class="badge-emp">' + esc(e.id) + "</span>" +
          '<div class="badge-state' + (off ? " badge-state-off" : "") + '"><i></i> ' + (off ? "Inactive" : "Active") + "</div>" +
          '<img class="badge-bar" src="../assets/img/barcode.svg" alt="">' +
        "</article>" +
        '<div class="card-menu">' +
          '<button type="button" data-emp-act="edit">Edit</button>' +
          '<button type="button" data-emp-act="role">Change role</button>' +
          '<button type="button" data-emp-act="reset">Reset password</button>' +
          '<button class="menu-danger" type="button" data-emp-act="toggle">' + (off ? "Reactivate" : "Deactivate") + "</button>" +
        "</div></div>";
    }

    function renderEmp() {
      var rows = Store.employees().filter(function (e) {
        if (empRole !== "all" && e.role.toLowerCase() !== empRole) return false;
        if (empStatus !== "all" && e.status !== empStatus) return false;
        if (empQ) {
          var q = empQ.toLowerCase();
          if (e.name.toLowerCase().indexOf(q) < 0 && e.id.toLowerCase().indexOf(q) < 0) return false;
        }
        return true;
      });
      var chunks = [];
      for (var i = 0; i < rows.length; i += 4) chunks.push(rows.slice(i, i + 4));
      empRows.innerHTML = chunks.map(function (group) {
        return '<div class="staff-row">' + group.map(badgeCard).join("") + "</div>";
      }).join("");
      var total = Store.totalEmployees();
      $("#empCount").textContent = total + " employees";
      $("#empSub").textContent = "Showing " + rows.length + " of " + total + " employees";
    }

    $$("[data-role]").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("[data-role]").forEach(function (x) { x.classList.remove("is-active"); });
        this.classList.add("is-active");
        empRole = this.getAttribute("data-role");
        renderEmp();
      });
    });

    $$("[data-status]").forEach(function (b) {
      b.addEventListener("click", function () {
        var was = this.classList.contains("is-active");
        $$("[data-status]").forEach(function (x) { x.classList.remove("is-active"); });
        if (was) { empStatus = "all"; } else { this.classList.add("is-active"); empStatus = this.getAttribute("data-status"); }
        renderEmp();
      });
    });

    $$("[data-view]").forEach(function (b) {
      b.addEventListener("click", function () {
        $$("[data-view]").forEach(function (x) { x.classList.remove("is-active"); });
        this.classList.add("is-active");
        empRows.classList.toggle("is-list", this.getAttribute("data-view") === "list");
      });
    });

    $("#empSearch").addEventListener("input", function () { empQ = this.value.trim(); renderEmp(); });

    empRows.addEventListener("click", function (e) {
      var act = e.target.closest("[data-emp-act]");
      if (!act) return;
      var cell = act.closest(".badge-cell");
      var id = $(".badge-emp", cell).textContent.trim();
      var emp = null;
      Store.employees().forEach(function (x) { if (x.id === id) emp = x; });
      if (!emp) return;

      var kind = act.getAttribute("data-emp-act");
      if (kind === "toggle") Store.updateEmployee(id, { status: emp.status === "active" ? "inactive" : "active" });
      if (kind === "role") {
        var order = ["Doctor", "Receptionist", "Admin"];
        var next = order[(order.indexOf(emp.role) + 1) % order.length];
        Store.updateEmployee(id, { role: next, dept: next === "Doctor" ? (emp.dept || "Cardiology") : "" });
      }
      renderEmp();
    });

    if (params.get("view") === "list") {
      empRows.classList.add("is-list");
      $$("[data-view]").forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-view") === "list"); });
    }

    if (params.get("demoAdd") === "1") {
      Store.addEmployee({ name: "Dr. Youssef Kamal", role: "Doctor", dept: "Cardiology" });
    }

    renderEmp();

    if (Store.onChange) Store.onChange(function () { renderEmp(); });

    /* إضافة موظف */
    var empCreate = $("#empCreate");
    if (empCreate) {
      empCreate.addEventListener("click", function () {
        var sheet = empCreate.closest(".sheet");
        var name = $("[data-emp-name]", sheet).value.trim() || "New Employee";
        var roleBtn = $(".role-btn.is-active", sheet);
        var role = roleBtn ? roleBtn.getAttribute("data-role-name") : "Receptionist";
        var deptSel = $("[data-emp-dept]", sheet);
        var dept = role === "Doctor" ? (deptSel ? deptSel.value : "Cardiology") : "";
        var email = $('input[type="email"]', sheet);
        var emp = Store.addEmployee({ name: name, role: role, dept: dept });
        try { sessionStorage.setItem("balshafa.lastEmail", email ? email.value : ""); } catch (err) {}
        window.location.href = "employees.html?panel=created&new=" + encodeURIComponent(emp.id);
      });
    }

    /* تعبئة ليل "تم إنشاء الحساب" بالموظف الجديد */
    var newId = params.get("new");
    if (newId) {
      var created = null;
      Store.employees().forEach(function (x) { if (x.id === newId) created = x; });
      if (created) {
        $("#createdName").textContent = created.name;
        $("#createdRole").textContent = created.role;
        $("#createdLine").textContent = created.role + (created.dept ? " · " + created.dept : "");
        $("#createdId").textContent = created.id;
        $("#createdSub").textContent = created.name + "'s account is active.";
        var mail = "";
        try { mail = sessionStorage.getItem("balshafa.lastEmail") || ""; } catch (err) {}
        if (mail) $("#createdEmail").textContent = mail;
      }
    }
  }

  /* =====================================================
     الأقسام — إضافة قسم وتعيين طبيب
  ===================================================== */
  var deptList = $(".dept-list");

  if (deptList) {
    var addDeptSheet = document.querySelector('.sheet[data-panel="add-dept"]');
    if (addDeptSheet) {
      var createDept = addDeptSheet.querySelector(".sheet-foot .btn-pill:not(.btn-ghost)");
      if (createDept) {
        createDept.addEventListener("click", function (e) {
          e.preventDefault();
          var input = addDeptSheet.querySelector('input[type="text"]');
          var name = input && input.value.trim() ? input.value.trim() : "New Department";
          Store.addDepartment({ name: name, head: "Unassigned", doctors: 0, rooms: 0, slot: 30 });
          var first = deptList.querySelector(".dept-card");
          if (first) {
            var clone = first.cloneNode(true);
            var oldName = first.querySelector(".dept-name") ? first.querySelector(".dept-name").textContent.trim() : "";
            Array.prototype.forEach.call(clone.querySelectorAll("*"), function (el) {
              if (el.children.length === 0 && el.textContent.trim() === oldName) el.textContent = name;
            });
            deptList.appendChild(clone);
          }
          window.location.href = "departments.html";
        });
      }
    }

    var assignSheet = document.querySelector('.sheet[data-panel="assign"]');
    if (assignSheet) {
      var assignBtn = assignSheet.querySelector(".sheet-foot .btn-pill:not(.btn-ghost)");
      if (assignBtn) {
        assignBtn.addEventListener("click", function (e) {
          e.preventDefault();
          var nameInput = assignSheet.querySelector('input[type="text"]');
          var name = nameInput && nameInput.value.trim() ? nameInput.value.trim() : "Dr. New Doctor";
          if (name.indexOf("Dr.") !== 0) name = "Dr. " + name;
          var prefix = String.fromCharCode(65 + Store.doctors().length);
          Store.raw.doctors.push({ name: name, dept: "Cardiology", room: "2" + (10 + Store.doctors().length), status: "in-session", prefix: prefix });
          Store.save();
          window.location.href = "departments.html";
        });
      }
    }
  }

  /* =====================================================
     نظرة عامة الأدمن — عدد الموظفين
  ===================================================== */
  var staffStat = null;
  $$(".stat").forEach(function (card) {
    var label = card.querySelector(".stat-label");
    if (label && /employees|staff/i.test(label.textContent)) staffStat = card.querySelector(".stat-value");
  });
  if (staffStat) staffStat.textContent = Store.totalEmployees();

  if (Store.onChange) {
    Store.onChange(function () {
      if (staffStat) staffStat.textContent = Store.totalEmployees();
    });
  }

  /* =====================================================
     البحث في التوب بار — الصفحات التانية بتودّي لدليل المرضى
  ===================================================== */
  (function () {
    var box = $(".topbar-search");
    if (!box || box.querySelector("input")) return;
    if (!$('.sidebar a[href="patients.html"]')) return;
    box.innerHTML = '<img src="../assets/img/icons/search.svg" alt="" width="13" height="13">' +
      '<input type="text" autocomplete="off" placeholder="Search patient by name, ID or phone" aria-label="Search patient">';
    var input = box.querySelector("input");
    input.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      var q = this.value.trim();
      if (q) window.location.href = "patients.html?q=" + encodeURIComponent(q);
    });
  })();

})();

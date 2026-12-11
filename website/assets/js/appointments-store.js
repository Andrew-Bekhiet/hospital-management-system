/* ================================================================
   Balshafa — صفحة المواعيد مربوطة بالمخزن
   الصفحة: appointments.html
   شريط الأيام والفلاتر والجدول وأزرار الصف كلهم على المخزن،
   وConfirm / Reschedule / Cancel بتتغير في المخزن وبتتحفظ بعد الـreload.
   ================================================================ */
(function () {
  "use strict";

  var Store = window.Balshafa;
  var weekbar = document.querySelector(".weekbar");
  if (!Store || !weekbar) return;

  var DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var PILLS = {
    progress: ["pill-progress", "In progress"], checked: ["pill-checked", "Checked-in"],
    confirmed: ["pill-confirmed", "Confirmed"], pending: ["pill-pending", "Pending"],
    done: ["pill-done", "Completed"], noshow: ["pill-noshow", "No-show"],
    cancelled: ["pill-cancelled", "Cancelled"]
  };
  var STATUS_LABEL = {
    pending: "Pending", confirmed: "Confirmed", checked: "Checked-in",
    progress: "In progress", done: "Completed", noshow: "No-show", cancelled: "Cancelled"
  };
  var SLOTS = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
    "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00"];

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }
  function pad2(n) { return ("0" + n).slice(-2); }
  function isoOf(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function parseISO(v) { return new Date(v + "T00:00:00"); }
  function sundayOf(d) {
    var x = new Date(d.getTime());
    x.setDate(x.getDate() - x.getDay());
    x.setHours(0, 0, 0, 0);
    return x;
  }
  function addDays(d, n) {
    var x = new Date(d.getTime());
    x.setDate(x.getDate() + n);
    return x;
  }
  function dayLabel(iso) {
    var d = parseISO(iso);
    return DAY[d.getDay()] + ", " + d.getDate() + " " + MON[d.getMonth()];
  }
  function toMinutes(t) {
    var m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(String(t || "").trim());
    if (!m) return 0;
    var h = parseInt(m[1], 10);
    var ap = (m[3] || "").toUpperCase();
    if (ap === "PM" && h < 12) h += 12;
    if (ap === "AM" && h === 12) h = 0;
    return h * 60 + parseInt(m[2], 10);
  }
  function toPretty(t) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(t || "").trim());
    if (!m) return t;
    var h = parseInt(m[1], 10);
    var ap = h >= 12 ? "PM" : "AM";
    var hh = h % 12 || 12;
    return pad2(hh) + ":" + m[2] + " " + ap;
  }

  var today = new Date();
  today.setHours(0, 0, 0, 0);
  var weekStart = sundayOf(today);
  var selected = isoOf(today);
  var view = "day";
  var fDept = "all";
  var fDoctor = "all";
  var fStatus = "all";
  var query = "";

  var tbody = $(".table tbody");
  var daysWrap = $(".weekdays");
  var searchInput = $("#apptSearch");

  /* ---- رسالة قصيرة ---- */
  function toast(text) {
    var box = document.getElementById("apptToast");
    if (!box) {
      box = document.createElement("div");
      box.id = "apptToast";
      box.className = "toast";
      document.body.appendChild(box);
    }
    box.textContent = text;
    box.classList.add("is-on");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { box.classList.remove("is-on"); }, 2800);
  }

  /* ---- شريط الأيام ---- */
  function renderWeek() {
    if (!daysWrap) return;
    var html = "";
    for (var i = 0; i < 7; i++) {
      var d = addDays(weekStart, i);
      var iso = isoOf(d);
      html += '<button class="day' + (iso === selected ? " is-active" : "") + '" type="button" data-date="' + iso + '"' +
        (iso === isoOf(today) ? ' aria-current="date"' : "") + ">" +
        "<span>" + DAY[d.getDay()] + "</span><b>" + d.getDate() + "</b></button>";
    }
    daysWrap.innerHTML = html;
  }

  /* ---- الفلاتر ---- */
  function optionsFor(kind) {
    if (kind === "dept") {
      return [{ v: "all", t: "Department: All" }].concat(Store.departments().map(function (d) {
        return { v: d.name, t: "Department: " + d.name };
      }));
    }
    if (kind === "doctor") {
      return [{ v: "all", t: "Doctor: All" }].concat(Store.doctors().map(function (d) {
        return { v: d.name, t: "Doctor: " + d.name };
      }));
    }
    return [{ v: "all", t: "Status: All" }].concat(Object.keys(STATUS_LABEL).map(function (s) {
      return { v: s, t: "Status: " + STATUS_LABEL[s] };
    }));
  }

  function currentValue(kind) {
    return kind === "dept" ? fDept : (kind === "doctor" ? fDoctor : fStatus);
  }

  function setLabel(kind) {
    var wrap = $('.select-wrap[data-kind="' + kind + '"]');
    if (!wrap) return;
    var btn = wrap.querySelector(".select");
    var opts = optionsFor(kind);
    var pick = null;
    opts.forEach(function (o) { if (o.v === currentValue(kind)) pick = o; });
    var text = pick ? pick.t : opts[0].t;
    var img = btn.querySelector("img");
    btn.innerHTML = (img ? img.outerHTML : "") + esc(text) +
      '<img src="../assets/img/icons/chevron-down.svg" alt="" width="11" height="11">';
  }

  function closeMenus() {
    $$(".select-menu").forEach(function (m) { m.classList.remove("is-open"); m.innerHTML = ""; });
  }

  function openMenu(kind) {
    var wrap = $('.select-wrap[data-kind="' + kind + '"]');
    if (!wrap) return;
    var menu = wrap.querySelector(".select-menu");
    var open = menu.classList.contains("is-open");
    closeMenus();
    if (open) return;
    menu.innerHTML = optionsFor(kind).map(function (o) {
      return '<button type="button" data-pick="' + esc(o.v) + '" class="' + (o.v === currentValue(kind) ? "is-picked" : "") + '">' + esc(o.t) + "</button>";
    }).join("");
    menu.classList.add("is-open");
  }

  $$(".select-wrap").forEach(function (wrap) {
    var kind = wrap.getAttribute("data-kind");
    wrap.querySelector(".select").addEventListener("click", function (e) {
      e.stopPropagation();
      openMenu(kind);
    });
    wrap.querySelector(".select-menu").addEventListener("click", function (e) {
      var pick = e.target.closest("[data-pick]");
      if (!pick) return;
      var v = pick.getAttribute("data-pick");
      if (kind === "dept") fDept = v;
      else if (kind === "doctor") fDoctor = v;
      else fStatus = v;
      closeMenus();
      setLabel(kind);
      renderRows();
    });
  });

  document.addEventListener("click", function () { closeMenus(); });

  if (searchInput) {
    searchInput.addEventListener("input", function () { query = this.value; renderRows(); });
  }

  /* ---- التصفية ---- */
  function inView(a) {
    if (view === "day") return (a.date || isoOf(today)) === selected;
    var from = isoOf(weekStart);
    var to = isoOf(addDays(weekStart, 6));
    var d = a.date || isoOf(today);
    return d >= from && d <= to;
  }

  function matches(a) {
    if (!inView(a)) return false;
    if (fDept !== "all" && a.dept !== fDept) return false;
    if (fDoctor !== "all" && a.doctor !== fDoctor) return false;
    if (fStatus !== "all") {
      if (a.status !== fStatus) return false;
    } else if (a.status === "cancelled") {
      /* الملغي بيطلع من القايمة الافتراضية، وبيبان بس لما تختاري Cancelled من الفلتر */
      return false;
    }
    var q = query.trim().toLowerCase();
    if (!q) return true;
    var p = a.patientId ? Store.patient(a.patientId) : null;
    var digits = q.replace(/\D/g, "");
    var phone = p ? String(p.phone).replace(/\D/g, "") : "";
    return String(a.patient).toLowerCase().indexOf(q) >= 0 ||
      String(a.patientId || "").toLowerCase().indexOf(q) >= 0 ||
      (!!digits && phone.indexOf(digits) >= 0);
  }

  function sourceOf(a) {
    if (a.fromRequest) return { icon: "id.svg", label: "Mobile App" };
    var p = a.patientId ? Store.patient(a.patientId) : null;
    if (p && p.source === "app") return { icon: "id.svg", label: "Mobile App" };
    return { icon: "phone.svg", label: "Reception" };
  }

  function actionsHTML(a) {
    var canConfirm = a.status === "pending";
    var canChange = a.status === "pending" || a.status === "confirmed" || a.status === "checked" || a.status === "progress";
    var out = "";
    if (canConfirm) {
      out += '<button class="btn-ghost-sm btn-ghost-sm-solid" type="button" data-act="confirm" data-id="' + esc(a.id) + '">Confirm</button>';
    }
    if (canChange) {
      out += '<button class="btn-ghost-sm" type="button" data-act="resched" data-id="' + esc(a.id) + '">Reschedule</button>';
      out += '<button class="btn-ghost-sm btn-ghost-sm-danger" type="button" data-act="cancel" data-id="' + esc(a.id) + '">Cancel</button>';
    }
    if (!out) {
      out = '<button class="icon-btn" type="button" data-act="open" data-id="' + esc(a.id) + '" aria-label="Open patient record">' +
        '<img src="../assets/img/icons/more.svg" alt="" width="13" height="13"></button>';
    }
    return '<div class="row-actions">' + out + "</div>";
  }

  function rowHTML(a) {
    var p = a.patientId ? Store.patient(a.patientId) : null;
    var pill = PILLS[a.status] || PILLS.confirmed;
    var src = sourceOf(a);
    var when = "";
    if (view === "week") {
      var isoA = a.date || isoOf(today);
      when = '<div class="t-sub">' + esc(isoA === isoOf(today) ? "Today" : dayLabel(isoA)) + "</div>";
    }
    return '<tr data-row="' + esc(a.id) + '" data-pt="' + esc(a.patientId || "") + '">' +
      '<td class="t-strong">' + esc(a.time) + when + "</td>" +
      "<td><div class=\"cell-user\"><span class=\"ava ava-1\">" + esc(Store.initials(a.patient)) + "</span>" +
      '<div><div class="t-strong">' + esc(a.patient) + '</div><div class="t-sub">' + esc(a.patientId || "—") + "</div></div></div></td>" +
      "<td>" + esc(a.doctor) + "</td><td>" + esc(a.dept) + "</td>" +
      '<td><div class="cell-user"><img src="../assets/img/icons/' + src.icon + '" alt="" width="11" height="11">' +
      '<span class="t-sub t-sub-lg">' + esc(src.label) + "</span></div></td>" +
      '<td><span class="pill ' + pill[0] + '">' + pill[1] + "</span></td>" +
      '<td class="t-right">' + actionsHTML(a) + "</td></tr>";
  }

  function renderRows() {
    if (!tbody) return;
    var rows = Store.appointments().filter(matches).sort(function (a, b) {
      var da = a.date || isoOf(today), db = b.date || isoOf(today);
      if (da !== db) return da < db ? -1 : 1;
      return toMinutes(a.time) - toMinutes(b.time);
    });
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state" style="padding:22px 0">' +
        '<div class="empty-icon"><img src="../assets/img/icons/search.svg" alt="" width="18" height="18"></div>' +
        '<p class="empty-title">No appointments match this view</p>' +
        '<p class="empty-sub">Try another day, another filter, or clear the search</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(rowHTML).join("");
  }

  function renderAll() { renderWeek(); renderRows(); }

  /* ---- التنقّل بين الأيام والأسابيع ---- */
  weekbar.addEventListener("click", function (e) {
    var day = e.target.closest("[data-date]");
    if (day) {
      selected = day.getAttribute("data-date");
      if (view !== "day") { view = "day"; syncView(); }
      renderAll();
      return;
    }
    var seg = e.target.closest(".seg-btn");
    if (seg) {
      view = seg.textContent.trim().toLowerCase() === "week" ? "week" : "day";
      syncView();
      renderAll();
      return;
    }
    var arrow = e.target.closest(".weekbar-arrow");
    if (arrow) {
      var back = /previous/i.test(arrow.getAttribute("aria-label") || "");
      weekStart = addDays(weekStart, back ? -7 : 7);
      selected = isoOf(addDays(parseISO(selected), back ? -7 : 7));
      renderAll();
    }
  });

  function syncView() {
    $$(".seg-btn").forEach(function (b) {
      b.classList.toggle("is-active", b.textContent.trim().toLowerCase() === view);
    });
  }

  /* ---- أزرار الصف ---- */
  function apptById(id) {
    var found = null;
    Store.appointments().forEach(function (a) { if (a.id === id) found = a; });
    return found;
  }

  function cancelTicketFor(patientId) {
    if (!patientId) return;
    var t = Store.ticketFor(patientId);
    if (t) Store.removeTicket(t.code);
  }

  function stillBookedToday(patientId) {
    var todayISO = isoOf(today);
    return Store.appointments().some(function (a) {
      return a.patientId === patientId && (a.date || todayISO) === todayISO &&
        a.status !== "cancelled" && a.status !== "noshow";
    });
  }

  if (tbody) {
    tbody.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-act]");
      var row = e.target.closest("[data-row]");
      if (btn) {
        var a = apptById(btn.getAttribute("data-id"));
        if (!a) return;
        var act = btn.getAttribute("data-act");
        if (act === "confirm") {
          Store.updateAppointment(a.id, { status: "confirmed" });
          if (a.patientId) Store.updatePatient(a.patientId, { apptToday: true });
          toast("Confirmed · " + a.patient + " · " + a.time + " · " + a.doctor);
          renderRows();
        } else if (act === "cancel") {
          Store.updateAppointment(a.id, { status: "cancelled" });
          cancelTicketFor(a.patientId);
          if (a.patientId && !stillBookedToday(a.patientId)) Store.updatePatient(a.patientId, { apptToday: false });
          toast("Cancelled · " + a.patient + " · " + a.time);
          renderRows();
        } else if (act === "resched") {
          openReschedule(a);
        } else if (act === "open" && a.patientId) {
          window.location.href = "patients.html?pid=" + encodeURIComponent(a.patientId);
        }
        return;
      }
      if (row) {
        var pid = row.getAttribute("data-pt");
        if (pid) window.location.href = "patients.html?pid=" + encodeURIComponent(pid);
      }
    });
  }

  /* ---- نافذة تغيير الميعاد ---- */
  var modal = $("#reschedModal");
  var editing = null;

  function openReschedule(a) {
    if (!modal) return;
    editing = a;
    $("#reschedWho").textContent = a.patient + " · " + a.patientId + " · " + a.doctor + " · " + a.dept;
    $("#reschedDate").value = a.date || isoOf(today);
    var sel = $("#reschedTime");
    sel.innerHTML = SLOTS.map(function (t) {
      var label = toPretty(t);
      return '<option value="' + label + '"' + (label === a.time ? " selected" : "") + ">" + label + "</option>";
    }).join("");
    if (!SLOTS.some(function (t) { return toPretty(t) === a.time; })) {
      sel.insertAdjacentHTML("afterbegin", '<option value="' + esc(a.time) + '" selected>' + esc(a.time) + "</option>");
    }
    modal.classList.remove("is-hidden");
  }

  function closeReschedule() {
    if (modal) modal.classList.add("is-hidden");
    editing = null;
  }

  if (modal) {
    $$("[data-resched-close]", modal).forEach(function (b) { b.addEventListener("click", closeReschedule); });
    var save = $("#reschedSave");
    if (save) {
      save.addEventListener("click", function () {
        if (!editing) return;
        var date = $("#reschedDate").value || isoOf(today);
        var time = $("#reschedTime").value || editing.time;
        Store.updateAppointment(editing.id, { date: date, time: time, day: dayLabel(date) });
        var name = editing.patient;
        var label = dayLabel(date);
        closeReschedule();
        toast("Rescheduled · " + name + " · " + label + " · " + time);
        renderRows();
      });
    }
  }

  renderAll();

  /* تاب تاني عدّل مواعيد؟ نرسم الجدول من جديد */
  if (Store.onChange) Store.onChange(renderAll);
})();

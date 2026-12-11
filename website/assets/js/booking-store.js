/* ================================================================
   Balshafa — ربط شيت حجز الموعد بالمخزن المشترك
   صفحة: book-appointment.html
   الخطوات الأربعة (المريض / القسم / الدكتور / الميعاد) بتتقرأ من
   Store، والحجز بيتحفظ في المخزن فيظهر في الداشبورد وسجل المريض والطابور.
   ================================================================ */
(function () {
  "use strict";

  var sheet = document.querySelector(".sheet[data-step]");
  if (!sheet || !window.Store) return;

  var pane1 = sheet.querySelector('[data-pane="1"]');
  if (!pane1) return;

  var groupPatient = pane1.querySelector('[data-group="patient"]');
  var searchBox = pane1.querySelector(".sheet-search");
  var groupDept = sheet.querySelector('[data-group="dept"]');
  var groupDoctor = sheet.querySelector('[data-group="doctor"]');
  var nextButton = sheet.querySelector("[data-next]");
  var params = new URLSearchParams(window.location.search);
  var booked = false;

  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function avaClass(name) {
    var n = 0;
    String(name).split("").forEach(function (c) { n += c.charCodeAt(0); });
    return "ava-" + ((n % 3) + 1);
  }

  /* ---------- بحث حقيقي في خانة البحث ---------- */
  if (searchBox && !searchBox.querySelector("input")) {
    searchBox.innerHTML =
      '<img src="../assets/img/icons/search-mini.svg" alt="" width="11" height="11">' +
      '<input type="text" autocomplete="off" placeholder="Search by name, ID or phone" aria-label="Search patients">';
  }
  var searchInput = searchBox ? searchBox.querySelector("input") : null;

  /* ---------- الخطوة 1: المرضى من المخزن ---------- */
  var patientQuery = "";
  var selectedId = params.get("pid") || "";

  function patientOptions() {
    var list = Store.patients().slice();
    list.sort(function (a, b) {
      if (!!b.isNew !== !!a.isNew) return b.isNew ? 1 : -1;
      return String(a.name).localeCompare(String(b.name));
    });
    var q = patientQuery.trim().toLowerCase();
    var digits = q.replace(/\D/g, "");
    if (q) {
      list = list.filter(function (p) {
        var phone = String(p.phone || "").replace(/\D/g, "");
        return String(p.name).toLowerCase().indexOf(q) >= 0 ||
          String(p.id).toLowerCase().indexOf(q) >= 0 ||
          (digits && phone.indexOf(digits) >= 0);
      });
    }
    return list;
  }

  function renderPatients() {
    var list = patientOptions();
    if (!list.length) {
      groupPatient.innerHTML = '<div class="empty-state" style="padding:18px 0">' +
        '<p class="empty-title">No patient matches that search</p>' +
        '<p class="empty-sub">Try the patient ID or the phone number</p></div>';
      return;
    }
    if (!selectedId || !list.some(function (p) { return p.id === selectedId; })) {
      selectedId = list[0].id;
    }
    groupPatient.innerHTML = list.map(function (p) {
      var meta = [p.id, Store.formatPhone(p.phone), p.age ? p.age + " yrs" : ""].filter(Boolean).join(" · ");
      return '<button class="opt' + (p.id === selectedId ? " is-selected" : "") + '" type="button" data-pid="' + esc(p.id) + '" data-value="' + esc(p.name + " · " + p.id) + '">' +
        '<span class="ava ' + avaClass(p.name) + ' ava-lg">' + esc(Store.initials(p.name)) + "</span>" +
        '<span class="opt-body"><span class="opt-name">' + esc(p.name) + "</span>" +
        '<span class="opt-meta">' + esc(meta) + "</span></span>" +
        '<span class="opt-right"><span class="opt-check"><img src="../assets/img/icons/check.svg" alt="" width="9" height="9"></span></span>' +
        "</button>";
    }).join("");
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      patientQuery = this.value;
      renderPatients();
    });
  }

  groupPatient.addEventListener("click", function (e) {
    var opt = e.target.closest("[data-pid]");
    if (opt) selectedId = opt.getAttribute("data-pid");
  });

  /* ---------- الخطوة 2: الأقسام من المخزن ---------- */
  var DEPT_ICON = {
    "Cardiology": "pin-brand",
    "Dermatology": "dept-dermatology",
    "Pediatrics": "dept-pediatrics",
    "Orthopedics": "dept-orthopedics",
    "Neurology": "dept-neurology",
    "Internal Medicine": "dept-internal-medicine",
    "Reception": "nav-employees-light"
  };

  function doctorCount(deptName) {
    return Store.doctors().filter(function (d) { return d.dept === deptName; }).length;
  }

  function renderDepartments() {
    if (!groupDept) return;
    var list = Store.departments();
    groupDept.innerHTML = list.map(function (d, i) {
      var n = doctorCount(d.name) || d.doctors || 0;
      return '<button class="opt' + (i === 0 ? " is-selected" : "") + '" type="button" data-value="' + esc(d.name) + '">' +
        '<span class="opt-icon"><img src="../assets/img/icons/' + (DEPT_ICON[d.name] || "pin-brand") + '.svg" alt="" width="16" height="16"></span>' +
        '<span class="opt-body"><span class="opt-name">' + esc(d.name) + "</span>" +
        '<span class="opt-meta">' + n + (n === 1 ? " doctor today" : " doctors today") + "</span></span>" +
        '<span class="opt-right"><span class="opt-check"><img src="../assets/img/icons/check.svg" alt="" width="9" height="9"></span></span>' +
        "</button>";
    }).join("");
  }

  /* ---------- الخطوة 3: دكاترة القسم المختار ---------- */
  function selectedDept() {
    var el = groupDept ? groupDept.querySelector(".is-selected") : null;
    return el ? el.getAttribute("data-value") : "";
  }

  function renderDoctors() {
    if (!groupDoctor) return;
    var dept = selectedDept();
    var list = Store.doctors().filter(function (d) { return !dept || d.dept === dept; });
    if (!list.length && dept) {
      var head = null;
      Store.departments().forEach(function (d) { if (d.name === dept) head = d.head; });
      if (head) list = [{ name: head, dept: dept, room: "—" }];
    }
    if (!list.length) list = Store.doctors();

    groupDoctor.innerHTML = list.map(function (d, i) {
      return '<button class="opt' + (i === 0 ? " is-selected" : "") + '" type="button" data-value="' + esc(d.name) + '">' +
        '<span class="ava ' + avaClass(d.name) + ' ava-lg">' + esc(Store.initials(d.name)) + "</span>" +
        '<span class="opt-body"><span class="opt-name">' + esc(d.name) + "</span>" +
        '<span class="opt-meta opt-meta-inline"><span class="opt-avail">Available today</span>' +
        "<span>· Room " + esc(d.room || "—") + "</span></span></span>" +
        '<span class="opt-right"><span class="opt-check"><img src="../assets/img/icons/check.svg" alt="" width="9" height="9"></span></span>' +
        "</button>";
    }).join("");
  }

  if (groupDept) {
    groupDept.addEventListener("click", function () { renderDoctors(); syncSummary(); });
  }

  sheet.addEventListener("click", function (e) {
    if (e.target.closest("[data-group='slotday'] .slot-day, [data-group='slot'] .slot, [data-pid]")) syncSummary();
  });

  /* ---------- تأكيد الحجز ---------- */
  function selectedDoctor() {
    var el = groupDoctor ? groupDoctor.querySelector(".is-selected") : null;
    return el ? el.getAttribute("data-value") : "";
  }

  function selectedDayISO() {
    var el = sheet.querySelector('[data-group="slotday"] .is-selected');
    var iso = el ? el.getAttribute("data-iso") : "";
    return iso || Store.todayISO();
  }

  function selectedDay() {
    var el = sheet.querySelector('[data-group="slotday"] .is-selected');
    return el ? el.getAttribute("data-value") : "";
  }

  function selectedTime() {
    var el = sheet.querySelector('[data-group="slot"] .is-selected');
    return el ? el.textContent.trim() : "10:00";
  }

  /* ---------- أيام الشيت من تاريخ النهاردة ---------- */
  var DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function dayLabel(d) {
    return DAY_SHORT[d.getDay()] + ", " + d.getDate() + " " + MONTH_SHORT[d.getMonth()];
  }

  function renderDays() {
    var wrap = sheet.querySelector('[data-group="slotday"]');
    if (!wrap) return;
    var today = new Date();
    var html = "";
    for (var i = 0; i < 5; i++) {
      var d = new Date(today.getTime());
      d.setDate(today.getDate() + i);
      html += '<button class="slot-day' + (i === 0 ? " is-selected" : "") + '" type="button" data-value="' + esc(dayLabel(d)) +
        '" data-iso="' + esc(Store.isoOf(d)) + '">' +
        DAY_SHORT[d.getDay()] + "<b>" + d.getDate() + "</b></button>";
    }
    wrap.innerHTML = html;
  }

  function renderTopChip() {
    var chip = document.querySelector(".app-main .topbar .chip");
    if (!chip) return;
    var now = new Date();
    var h = now.getHours();
    var time = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }).replace(/^0/, "");
    chip.innerHTML = '<i class="chip-dot"></i> ' + esc(dayLabel(now)) + " · " + esc(time) +
      " · " + (h >= 6 && h < 18 ? "Morning shift" : "Evening shift");
  }

  /* ---------- شريط الملخص والشرائح يتابع الاختيار ---------- */
  function setChips(name, text) {
    Array.prototype.forEach.call(sheet.querySelectorAll('[data-chip-text="' + name + '"]'), function (el) {
      el.textContent = text;
    });
  }

  function syncSummary() {
    var p = Store.patient(selectedId);
    var dept = selectedDept();
    var doctor = selectedDoctor();
    var day = selectedDay();
    if (p) setChips("patient", p.name + " · " + p.id);
    if (dept) setChips("dept", dept);
    if (doctor) setChips("doctor", doctor);
    var slotEl = sheet.querySelector('[data-summary="slot"]');
    if (slotEl) slotEl.textContent = (day ? day + " · " : "") + selectedTime();
  }

  function saveBooking() {
    if (booked) return;
    var p = Store.patient(selectedId);
    if (!p) return;
    var dept = selectedDept();
    var doctor = selectedDoctor();
    var time = selectedTime();
    var room = "";
    Store.doctors().forEach(function (d) { if (d.name === doctor) room = d.room || ""; });

    Store.addAppointment({
      id: "ap-" + Date.now(),
      patientId: p.id,
      patient: p.name,
      time: time,
      day: selectedDay(),
      date: selectedDayISO(),
      doctor: doctor,
      dept: dept,
      room: room,
      status: "confirmed",
      createdToday: true
    });
    Store.updatePatient(p.id, { apptToday: true, doctor: doctor, dept: dept });

    booked = true;

    var doneText = sheet.querySelector(".pane-done .done-text");
    if (doneText) {
      doneText.innerHTML = "<b>" + esc(p.name) + " · " + esc(p.id) + "</b> is booked with " +
        esc(doctor) + " · " + esc(dept) + " at " + esc(time) + ".<br>" +
        "Saved to the clinic store — it now shows on the dashboard, in the patient's record and in the queue check-in.";
    }
  }

  if (nextButton) {
    nextButton.addEventListener("click", function () {
      if (sheet.getAttribute("data-step") === "4") saveBooking();
    });
  }

  /* ---------- أول تحميل ---------- */
  renderPatients();
  renderDepartments();
  renderDoctors();
  renderDays();
  renderTopChip();

  /* ?pid=P-10262 يفتح الشيت والمريض مختار */
  if (params.get("pid")) {
    var chosen = Store.patient(params.get("pid"));
    if (chosen) {
      setChips("patient", chosen.name + " · " + chosen.id);
    }
  }
  syncSummary();

  /* ?autobook=1 يمشي بالشيت لحد شاشة التأكيد (للسكرين شوتس) */
  if (params.get("autobook") === "1") {
    var deptOpt = groupDept ? groupDept.querySelector(".opt:nth-child(1)") : null;
    if (deptOpt) deptOpt.click();
    if (nextButton) {
      for (var i = 0; i < 4; i++) { nextButton.click(); syncSummary(); }
    }
  }
})();

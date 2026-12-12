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

  /* Only departments that have doctors can be booked. */
  function renderDepartments() {
    if (!groupDept) return;
    var current = selectedDept();
    var list = Store.departments().filter(function (d) { return doctorCount(d.name) > 0; });
    if (!list.some(function (d) { return d.name === current; })) current = list.length ? list[0].name : "";
    groupDept.innerHTML = list.map(function (d) {
      var n = doctorCount(d.name);
      return '<button class="opt' + (d.name === current ? " is-selected" : "") + '" type="button" data-value="' + esc(d.name) + '">' +
        '<span class="opt-icon"><img src="../assets/img/icons/' + (DEPT_ICON[d.name] || "pin-brand") + '.svg" alt="" width="16" height="16"></span>' +
        '<span class="opt-body"><span class="opt-name">' + esc(d.name) + "</span>" +
        '<span class="opt-meta">' + n + (n === 1 ? " doctor" : " doctors") + "</span></span>" +
        '<span class="opt-right"><span class="opt-check"><img src="../assets/img/icons/check.svg" alt="" width="9" height="9"></span></span>' +
        "</button>";
    }).join("");
  }

  /* ---------- الخطوة 3: دكاترة القسم المختار ---------- */
  function selectedDept() {
    var el = groupDept ? groupDept.querySelector(".is-selected") : null;
    return el ? el.getAttribute("data-value") : "";
  }

  var DAY_NAME = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  function renderDoctors() {
    if (!groupDoctor) return;
    var dept = selectedDept();
    var current = selectedDoctor();
    var list = Store.doctors().filter(function (d) { return !dept || d.dept === dept; });
    if (!list.some(function (d) { return d.name === current; })) current = list.length ? list[0].name : "";

    groupDoctor.innerHTML = list.length ? list.map(function (d) {
      var days = (d.workingDays || []).map(function (n) { return DAY_NAME[n]; }).join(", ");
      return '<button class="opt' + (d.name === current ? " is-selected" : "") + '" type="button" data-value="' + esc(d.name) + '">' +
        '<span class="ava ' + avaClass(d.name) + ' ava-lg">' + esc(Store.initials(d.name)) + "</span>" +
        '<span class="opt-body"><span class="opt-name">' + esc(d.name) + "</span>" +
        '<span class="opt-meta opt-meta-inline"><span class="opt-avail">' + esc(d.specialty || d.dept) + "</span>" +
        "<span>· " + esc(days || "No schedule") + "</span></span></span>" +
        '<span class="opt-right"><span class="opt-check"><img src="../assets/img/icons/check.svg" alt="" width="9" height="9"></span></span>' +
        "</button>";
    }).join("") : '<div class="empty-state" style="padding:18px 0"><p class="empty-title">No doctors in this department</p></div>';
    renderDays();
  }

  if (groupDept) {
    groupDept.addEventListener("click", function () { renderDoctors(); syncSummary(); });
  }
  if (groupDoctor) {
    groupDoctor.addEventListener("click", function () { renderDays(); syncSummary(); });
  }

  sheet.addEventListener("click", function (e) {
    if (e.target.closest("[data-group='slotday'] .slot-day")) { renderSlots(); return; }
    if (e.target.closest("[data-group='slot'] .slot, [data-pid]")) syncSummary();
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
    return el ? el.textContent.trim() : "";
  }

  function selectedStartsAt() {
    var el = sheet.querySelector('[data-group="slot"] .is-selected');
    return el ? el.getAttribute("data-starts") : "";
  }

  /* ---------- أيام الشيت من تاريخ النهاردة ---------- */
  var DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function dayLabel(d) {
    return DAY_SHORT[d.getDay()] + ", " + d.getDate() + " " + MONTH_SHORT[d.getMonth()];
  }

  /* The day strip: the next days the doctor works (working_days, 1 = Monday). */
  function renderDays() {
    var wrap = sheet.querySelector('[data-group="slotday"]');
    if (!wrap) return;
    var doc = Store.doctor(selectedDoctor());
    var working = doc ? doc.workingDays || [] : [];
    var keepEl = wrap.querySelector(".is-selected");
    var keep = keepEl ? keepEl.getAttribute("data-iso") : "";
    var html = "", shown = 0;
    var todayIso = Store.todayISO();
    for (var i = 0; i < 28 && shown < 5; i++) {
      var iso = Store.addDaysISO(todayIso, i);
      var d = new Date(iso + "T12:00:00");
      var dow = d.getDay() === 0 ? 7 : d.getDay();
      if (working.indexOf(dow) < 0) continue;
      shown++;
      html += '<button class="slot-day" type="button" data-value="' + esc(dayLabel(d)) +
        '" data-iso="' + esc(iso) + '">' + DAY_SHORT[d.getDay()] + "<b>" + d.getDate() + "</b></button>";
    }
    wrap.innerHTML = html || '<p class="empty-sub">This doctor has no working days in the next four weeks</p>';
    var pick = (keep && wrap.querySelector('[data-iso="' + keep + '"]')) || wrap.querySelector(".slot-day");
    if (pick) pick.classList.add("is-selected");
    renderSlots();
  }

  /* Bookable slots from GET /doctors/{id}/slots: booked and past ones are left out. */
  var slotsToken = 0;
  function renderSlots() {
    var grid = sheet.querySelector('[data-group="slot"]');
    if (!grid) return;
    var doc = Store.doctor(selectedDoctor());
    var dayEl = sheet.querySelector('[data-group="slotday"] .is-selected');
    if (!doc || !dayEl) { grid.innerHTML = ""; syncSummary(); return; }
    var token = ++slotsToken;
    grid.innerHTML = '<p class="empty-sub">Loading free slots…</p>';
    Store.slots(doc.name, dayEl.getAttribute("data-iso")).then(function (list) {
      if (token !== slotsToken) return;
      grid.innerHTML = list.length ? list.map(function (s, i) {
        return '<button class="slot' + (i === 0 ? " is-selected" : "") + '" type="button" data-starts="' + esc(s.startsAt) + '">' + esc(s.time) + "</button>";
      }).join("") : '<p class="empty-sub">No free slots on this day</p>';
      syncSummary();
    }, function (err) {
      if (token !== slotsToken) return;
      grid.innerHTML = '<p class="empty-sub">' + esc((err && err.message) || "Could not load the slots") + "</p>";
    });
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

  /* Called by booking.js on "Confirm booking": POST /appointments, then finish(). */
  function saveBooking(finish) {
    if (booked) return;
    var p = Store.patient(selectedId);
    var doctor = selectedDoctor();
    var startsAt = selectedStartsAt();
    if (!p || !doctor || !startsAt) {
      Store.toast("Pick a patient, a doctor and a free slot first.", "error");
      return;
    }
    var dept = selectedDept();
    if (nextButton) nextButton.disabled = true;

    Store.addAppointment({
      patientId: p.id,
      patient: p.name,
      doctor: doctor,
      dept: dept,
      startsAt: startsAt,
      reason: "Booked at reception"
    }).saved.then(function (a) {
      booked = true;
      if (nextButton) nextButton.disabled = false;
      var doneText = sheet.querySelector(".pane-done .done-text");
      if (doneText) {
        doneText.innerHTML = "<b>" + esc(p.name) + " · " + esc(p.id) + "</b> is booked with " +
          esc(doctor) + " · " + esc(dept) + " on " + esc(selectedDay()) + " at " + esc(a.time) + ".<br>" +
          "It now shows on the dashboard, in the patient's record and in queue check-in.";
      }
      finish();
    }, function (err) {
      if (nextButton) nextButton.disabled = false;
      /* 409: the slot was just taken. Reload the free slots so it disappears. */
      if (err && (err.status === 409 || err.status === 422)) renderSlots();
    });
  }

  window.BalshafaBooking = { confirm: saveBooking };

  /* ---------- أول تحميل ---------- */
  function renderAll() {
    renderPatients();
    renderDepartments();
    renderDoctors();
    syncSummary();
  }
  renderAll();
  renderTopChip();
  /* The lists arrive from the API after the first paint; redraw once they do. */
  var drawnOnce = Store.loaded;
  Store.onChange(function () {
    if (drawnOnce || booked) { renderPatients(); return; }
    drawnOnce = true;
    renderAll();
  });

  /* ?pid=P-10262 يفتح الشيت والمريض مختار */
  if (params.get("pid")) {
    var chosen = Store.patient(params.get("pid"));
    if (chosen) {
      setChips("patient", chosen.name + " · " + chosen.id);
    }
  }
  syncSummary();

})();

/* ================================================================
   Admin app — Hospital Overview + Departments & Doctors
   Everything on these two pages is read from the store; nothing is
   typed into the HTML. Registering Store.onChange keeps the open
   admin tab in step with reception and doctor.
   ================================================================ */
(function () {
  "use strict";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var ICONS = {
    "Cardiology": "heart.svg",
    "Dermatology": "droplet.svg",
    "Orthopedics": "syringe.svg",
    "Pediatrics": "child.svg",
    "Internal Medicine": "internal-medicine.svg",
    "Neurology": "neurology.svg",
    "Reception": "badge-id.svg"
  };

  function iconFor(dept) { return "../assets/img/icons/" + (ICONS[dept] || "pulse.svg"); }

  /* ---------- shared numbers ---------- */

  function todayISO() { return Store.todayISO(); }

  /* Sunday to Saturday of this week, in Cairo dates. */
  function weekDates() {
    var today = todayISO();
    var dow = new Date(today + "T12:00:00").getDay();
    var out = [];
    for (var i = 0; i < 7; i++) out.push(Store.addDaysISO(today, i - dow));
    return out;
  }

  /* The admin has no queue permission, so department load comes from
     GET /admin/statistics (appointments per department in the range). */
  function statsFor(dept) {
    var st = Store.stats;
    var docs = Store.doctors().filter(function (d) { return d.dept === dept; });
    var count = 0;
    if (st) (st.appointments_per_department || []).forEach(function (r) { if (r.department_name === dept) count = r.count; });
    var max = 1;
    if (st) (st.appointments_per_department || []).forEach(function (r) { max = Math.max(max, r.count); });
    return {
      onDuty: docs.length,
      appts: count,
      level: count && count >= max * 0.66 ? "very" : (count && count >= max * 0.33 ? "busy" : "calm"),
      width: Math.round(count / max * 96)
    };
  }

  var LEVEL_TEXT = { very: "Busiest", busy: "Busy", calm: "Quiet" };
  var LEVEL_CLASS = { very: "is-very", busy: "is-busy", calm: "" };
  var LEVEL_PILL = { very: "lvl-very", busy: "lvl-busy", calm: "lvl-calm" };

  /* ================================================================
     Hospital Overview
     ================================================================ */

  var weekStats = null;
  var weekLoading = false;

  /* The bars use this week's range; the tiles use the default 30 days. */
  function loadWeekStats() {
    if (weekLoading || weekStats) return;
    weekLoading = true;
    var week = weekDates();
    Store.request("GET", "/admin/statistics?from=" + week[0] + "&to=" + week[6]).then(function (r) {
      weekStats = r;
      renderOverview();
    }, Store.fail);
  }

  function hideCard(el) {
    var card = el ? el.closest(".card") : null;
    if (card) card.classList.add("is-hidden");
  }

  function renderOverview() {
    if (!$("#ovAppts")) return;
    loadWeekStats();

    var today = todayISO();
    var st = Store.stats;
    var perDay = st ? st.appointments_per_day || [] : [];
    var inRange = perDay.reduce(function (s, r) { return s + r.count; }, 0);
    var todayRow = perDay.filter(function (r) { return r.date === today; })[0];

    /* Tiles: only numbers the API returned. Checked-in has no field and
       the admin can't read the queue, so that tile is hidden. */
    $("#ovAppts").textContent = st ? (todayRow ? todayRow.count : 0) : "–";
    hideCard($("#ovChecked"));
    $("#ovDuty").textContent = Store.loaded ? Store.doctors().length : "–";
    $("#ovNoshow").textContent = st ? (inRange ? Math.round(st.no_shows / inRange * 100) : 0) + "%" : "–";
    if ($("#ovApptsFoot")) {
      $("#ovApptsFoot").textContent = st ? inRange + " in the last 30 days · " + st.patient_count + " patients" : "";
    }
    var dutyLabel = $("#ovDuty") ? $("#ovDuty").closest(".card").querySelector(".stat-label") : null;
    if (dutyLabel) dutyLabel.textContent = "Active doctors";

    var week = weekDates();
    var counts = week.map(function (day) {
      var row = weekStats ? (weekStats.appointments_per_day || []).filter(function (r) { return r.date === day; })[0] : null;
      return row ? row.count : 0;
    });

    var sparks = { sparkAppts: perDay.map(function (r) { return r.count; }) };
    Object.keys(sparks).forEach(function (id) {
      var node = $("#" + id);
      if (node && sparks[id].length > 1) node.setAttribute("points", sparkPoints(sparks[id]));
    });

    /* department cards: appointments per department in the last 30 days */
    var cards = $("#deptCards");
    if (cards) {
      var depts = Store.departments().filter(function (d) { return d.isActive; });
      cards.innerHTML = depts.map(function (d) {
        var s = statsFor(d.name);
        return '' +
          '<article class="dept-card ' + LEVEL_CLASS[s.level] + '">' +
            '<div class="dept-card-head">' +
              '<span class="dept-icon"><img src="' + iconFor(d.name) + '" alt="" width="15" height="15"></span>' +
              '<span class="dept-name">' + esc(d.name) + '</span>' +
            '</div>' +
            '<div class="dept-meta"><img src="../assets/img/icons/doctor.svg" alt="">' +
              s.onDuty + (s.onDuty === 1 ? " doctor" : " doctors") + '</div>' +
            '<div class="dept-meta"><img src="../assets/img/icons/nav-appointments.svg" alt="">' +
              s.appts + (s.appts === 1 ? " appointment" : " appointments") + '</div>' +
            '<div class="dept-level"><span class="' + LEVEL_PILL[s.level] + '">' + LEVEL_TEXT[s.level] + '</span></div>' +
            '<div class="meter"><i style="width:' + s.width + '%"></i></div>' +
            '<div class="dept-avg">Last 30 days</div>' +
          '</article>';
      }).join("");
    }

    /* the strip under the cards names the busiest department */
    var strip = $("#ovStrip");
    if (strip) {
      var busiest = null;
      Store.departments().forEach(function (d) {
        var s = statsFor(d.name);
        if (!busiest || s.appts > busiest.appts) busiest = { name: d.name, appts: s.appts, onDuty: s.onDuty };
      });
      if (busiest && busiest.appts > 0) {
        strip.innerHTML = '<img src="' + iconFor(busiest.name) + '" alt="">' +
          '<b>' + esc(busiest.name) + '</b> · ' + busiest.onDuty + (busiest.onDuty === 1 ? " doctor" : " doctors") +
          ' · ' + busiest.appts + ' appointments in the last 30 days';
      } else {
        strip.innerHTML = '<img src="../assets/img/icons/check-circle.svg" alt="">' +
          '<b>No appointments</b> · nothing booked in the last 30 days';
      }
    }

    /* appointments by day, this week */
    var bars = $("#ovBars");
    if (bars) {
      var top = Math.max(4, Math.ceil(Math.max.apply(null, counts) / 4) * 4);
      var axis = [1, 0.75, 0.5, 0.25, 0].map(function (f) { return Math.round(top * f); });
      var html = '<div class="bars-axis">' + axis.map(function (v) {
        return "<span>" + v + "</span>";
      }).join("") + '</div>';
      counts.forEach(function (v, i) {
        var h = Math.max(v ? 4 : 0, Math.round(v / top * 100));
        html += '<div class="bar-col">' +
          '<span class="bar-value">' + v + '</span>' +
          '<div class="bar' + (week[i] === today ? " is-now" : "") + '" style="height:' + h + '%"></div>' +
          '<span class="bar-day">' + DAYS[i] + '</span>' +
        '</div>';
      });
      bars.innerHTML = html;
    }

    var chip = $("#ovTodayChip");
    if (chip) chip.textContent = "Today · " + DAYS[new Date(today + "T12:00:00").getDay()];

    /* Booking source is not in the contract: the donut is hidden, not faked. */
    hideCard($("#donutArc"));
  }

  function sparkPoints(vals) {
    var max = Math.max.apply(null, vals.concat([1]));
    var step = 74 / (vals.length - 1);
    return vals.map(function (v, i) {
      return Math.round(i * step) + "," + Math.round(24 - (v / max) * 20);
    }).join(" ");
  }

  /* ================================================================
     Departments & Doctors
     ================================================================ */

  var selectedDept = null;

  function deptByName(name) {
    var list = Store.departments();
    for (var i = 0; i < list.length; i++) {
      if (list[i].name === name) return list[i];
    }
    return list[0] || null;
  }

  function doctorsIn(deptName) {
    return Store.doctors().filter(function (d) { return d.dept === deptName; });
  }

  /* ---------- weekly schedule from GET /doctors/{id}/schedule ---------- */
  var selectedDoctor = null;
  var scheduleCache = {};

  function minutesOf(hhmm) {
    var p = String(hhmm).split(":");
    return Number(p[0]) * 60 + Number(p[1]);
  }

  /* Axis 08:00-17:00; day_of_week is 1 (Mon) to 7 (Sun), the grid is Sun..Sat. */
  function renderWeek(doc) {
    var cols = document.querySelectorAll(".week-cols .week-col");
    var heads = document.querySelectorAll(".week-head .week-day-name");
    var todayIdx = new Date(todayISO() + "T12:00:00").getDay();
    Array.prototype.forEach.call(heads, function (h, i) { h.classList.toggle("is-now", i === todayIdx); });
    if (!cols.length) return;
    var sched = doc ? scheduleCache[doc._id] : null;
    var list = sched ? sched.schedules || [] : (doc ? doc.schedules : []);
    Array.prototype.forEach.call(cols, function (col, i) {
      var dow = i === 0 ? 7 : i;
      var blocks = list.filter(function (s) { return s.day_of_week === dow && s.is_active !== false; });
      col.innerHTML = blocks.length ? blocks.map(function (s) {
        var top = Math.max(0, (minutesOf(s.start_time) - 480) / 540 * 100);
        var height = Math.max(4, (minutesOf(s.end_time) - minutesOf(s.start_time)) / 540 * 100);
        return '<div class="week-block' + (i === todayIdx ? " is-now" : "") + '" style="top:' + top.toFixed(1) + '%;height:' + height.toFixed(1) + '%;">' +
          esc(s.start_time + "-" + s.end_time) + "</div>";
      }).join("") : '<span class="week-off">Off</span>';
    });
  }

  function loadSchedule(doc) {
    if (!doc || scheduleCache[doc._id]) return;
    scheduleCache[doc._id] = { schedules: doc.schedules };
    Store.schedule(doc.name).then(function (r) {
      scheduleCache[doc._id] = r;
      if (selectedDoctor === doc.name) renderDepartments();
    }, Store.fail);
  }

  function slotTimes(sched) {
    if (!sched) return [];
    var out = [];
    for (var m = minutesOf(sched.start_time); m + sched.slot_minutes <= minutesOf(sched.end_time); m += sched.slot_minutes) {
      out.push(("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2));
    }
    return out;
  }

  function renderDepartments() {
    if (!$("#deptList")) return;

    var depts = Store.departments().filter(function (d) { return d.isActive; });
    if (!selectedDept || !deptByName(selectedDept) || deptByName(selectedDept).name !== selectedDept) {
      var withDoctors = depts.filter(function (d) { return d.doctors > 0; })[0];
      selectedDept = withDoctors ? withDoctors.name : (depts.length ? depts[0].name : null);
    }

    var sub = $("#dpSub");
    if (sub) {
      var docs = depts.reduce(function (s, d) { return s + (d.doctors || 0); }, 0);
      sub.textContent = depts.length + (depts.length === 1 ? " department · " : " departments · ") +
        docs + (docs === 1 ? " doctor" : " doctors");
    }

    var list = $("#deptList");
    list.innerHTML = depts.map(function (d) {
      var s = statsFor(d.name);
      return '<button class="dept-item' + (d.name === selectedDept ? " is-active" : "") +
        '" type="button" data-dept="' + esc(d.name) + '">' +
          '<span class="dept-icon"><img src="' + iconFor(d.name) + '" alt="" width="15" height="15"></span>' +
          '<span class="dept-item-body">' +
            '<span class="dept-item-name">' + esc(d.name) + '</span>' +
            '<span class="dept-item-meta">' + (d.doctors || 0) +
              (d.doctors === 1 ? " doctor" : " doctors") + " · " + s.appts + " appts / 30 days" + '</span>' +
            '<span class="meter"><i style="width:' + s.width + '%"></i></span>' +
          '</span>' +
          '<span class="dept-item-level ' + LEVEL_PILL[s.level] + '">' + LEVEL_TEXT[s.level] + '</span>' +
          '<img class="dept-item-go" src="../assets/img/icons/chevron-right.svg" alt="">' +
        '</button>';
    }).join("");

    Array.prototype.forEach.call(list.querySelectorAll("[data-dept]"), function (btn) {
      btn.addEventListener("click", function () {
        selectedDept = btn.getAttribute("data-dept");
        renderDepartments();
      });
    });

    var dept = deptByName(selectedDept);
    if (!dept) return;

    var heroIcon = $("#dpHeroIcon");
    if (heroIcon) heroIcon.setAttribute("src", iconFor(dept.name));
    var heroName = $("#dpHeroName");
    if (heroName) heroName.textContent = dept.name;

    var docsTitle = $("#dpDocsTitle");
    if (docsTitle) docsTitle.textContent = "Doctors in " + dept.name;

    var people = doctorsIn(dept.name);
    if (!people.some(function (p) { return p.name === selectedDoctor; })) selectedDoctor = people.length ? people[0].name : null;
    var doc = selectedDoctor ? Store.doctor(selectedDoctor) : null;
    loadSchedule(doc);

    /* Click a doctor to see their weekly schedule. */
    var chips = $("#dpDocChips");
    if (chips) {
      chips.innerHTML = people.length ? people.map(function (p) {
        return '<button class="doc-chip' + (p.name === selectedDoctor ? " is-active" : "") + '" type="button" data-doc="' + esc(p.name) + '">' +
          '<span class="doc-chip-ava">' + esc(Store.initials(p.name)) + '</span>' +
          '<span>' +
            '<span class="doc-chip-name">' + esc(p.name) + '</span>' +
            '<span class="doc-chip-room">' + esc(p.specialty || "") + '</span>' +
          '</span>' +
          '<i></i>' +
        '</button>';
      }).join("") : '<p class="card-sub" style="margin:0;">No doctors in this department yet.</p>';
      Array.prototype.forEach.call(chips.querySelectorAll("[data-doc]"), function (b) {
        b.addEventListener("click", function () { selectedDoctor = b.getAttribute("data-doc"); renderDepartments(); });
      });
    }

    var schedule = $("#dpScheduleTitle");
    if (schedule) schedule.textContent = "Weekly Schedule · " + (doc ? doc.name : dept.name);
    renderWeek(doc);

    var assignTitle = $("#assignTitle");
    if (assignTitle) assignTitle.textContent = "Assign Doctor to " + dept.name;

    /* Slot length is per schedule in the contract (slot_minutes). */
    var sched = doc ? (scheduleCache[doc._id] || {}).schedules || doc.schedules : [];
    var first = (sched || []).filter(function (x) { return x.is_active !== false; })[0] || null;
    var slot = first ? first.slot_minutes : null;
    var times = slotTimes(first);
    var durChips = $("#dpDurChips");
    if (durChips) {
      durChips.innerHTML = slot ? '<button class="dur is-active" type="button" disabled>' + slot + " min</button>" : "";
    }
    var durNote = $("#dpDurNote");
    if (durNote) {
      durNote.textContent = first ? times.length + " slots on " + first.day_name + " · " + times.slice(0, 3).join(", ") + " …" : "No schedule yet";
    }
    var slots = $("#dpSlots");
    if (slots) {
      slots.innerHTML = times.slice(0, 4).map(function (t) {
        return '<button class="slot-mini" type="button">' + t + '</button>';
      }).join("") + (times.length > 4 ? '<button class="slot-mini is-more" type="button">…</button>' : "");
    }
  }

  /* ================================================================
     Boot
     ================================================================ */

  function render() {
    renderOverview();
    renderDepartments();
  }

  render();
  Store.onChange(render);
})();

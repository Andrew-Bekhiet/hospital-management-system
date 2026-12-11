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
  var SOURCE_LABEL = { app: "Mobile app", reception: "Reception", web: "Website" };
  var DOTS = ["dot-very", "dot-calm", "dot-busy"];

  function iconFor(dept) { return "../assets/img/icons/" + (ICONS[dept] || "pulse.svg"); }

  /* ---------- shared numbers ---------- */

  function todayISO() { return Store.todayISO(); }

  function weekDates() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - d.getDay());
    var out = [];
    for (var i = 0; i < 7; i++) {
      var day = new Date(d);
      day.setDate(d.getDate() + i);
      out.push(Store.isoOf(day));
    }
    return out;
  }

  function deptOf(doctorName) {
    var list = Store.doctors();
    for (var i = 0; i < list.length; i++) {
      if (list[i].name === doctorName) return list[i].dept;
    }
    return "";
  }

  function statsFor(dept) {
    var docs = Store.doctors().filter(function (d) { return d.dept === dept; });
    var names = docs.map(function (d) { return d.name; });
    var onDuty = docs.filter(function (d) { return d.status !== "off" && d.status !== "off-duty"; }).length;
    var queue = Store.tickets().filter(function (t) {
      return names.indexOf(t.doctor) !== -1 &&
        (t.status === "waiting" || t.status === "next" || t.status === "checked");
    });
    var waiting = queue.length;
    var avg = waiting
      ? Math.round(queue.reduce(function (s, t) { return s + (t.minutes || 0); }, 0) / waiting)
      : 0;
    return {
      onDuty: onDuty,
      waiting: waiting,
      avg: avg,
      level: waiting >= 6 ? "very" : (waiting >= 3 ? "busy" : "calm"),
      width: waiting ? Math.min(96, Math.round(waiting / 6 * 96)) : 0
    };
  }

  var LEVEL_TEXT = { very: "Very busy", busy: "Busy", calm: "Calm" };
  var LEVEL_CLASS = { very: "is-very", busy: "is-busy", calm: "" };
  var LEVEL_PILL = { very: "lvl-very", busy: "lvl-busy", calm: "lvl-calm" };

  /* ================================================================
     Hospital Overview
     ================================================================ */

  function renderOverview() {
    if (!$("#ovAppts")) return;

    var today = todayISO();
    var appts = Store.appointments();
    var tickets = Store.tickets();
    var totals = (Store.raw && Store.raw.totals) || {};
    var todays = appts.filter(function (a) { return a.date === today; });

    var hasTotals = !!(totals && totals.appts);
    var noshowRows = todays.filter(function (a) { return a.status === "noshow" || a.noshowNew; }).length;
    var arrived = tickets.filter(function (t) { return t.status === "checked" || t.status === "room"; }).length;

    /* The demo seed's own today rows are already inside totals, so only rows
       added after the seed count on top of it. Once the API answers there are
       no totals and the rows themselves are the whole number. */
    var apptCount = hasTotals ? totals.appts + Math.max(0, todays.length - 7) : todays.length;
    var checkedCount = hasTotals ? totals.checked + Math.max(0, arrived - 5) : arrived;
    var noshowCount = hasTotals ? totals.noshow + Math.max(0, noshowRows - 1) : noshowRows;
    var noShowRate = apptCount ? Math.round(noshowCount / apptCount * 100) : 0;

    var doctors = Store.doctors();
    var onDuty = doctors.filter(function (d) { return d.status !== "off" && d.status !== "off-duty"; }).length;
    var staffDoctors = Store.employees().filter(function (e) { return e.role === "Doctor"; }).length;
    var totalDoctors = Math.max(staffDoctors, doctors.length);

    var week = weekDates();
    var counts = week.map(function (day) {
      return appts.filter(function (a) { return a.date === day; }).length;
    });
    counts[week.indexOf(today)] = apptCount;

    /* four tiles */
    $("#ovAppts").textContent = apptCount;
    $("#ovChecked").textContent = checkedCount;
    $("#ovDuty").textContent = onDuty + " / " + totalDoctors;
    $("#ovNoshow").textContent = noShowRate + "%";

    var confirmed = appts.filter(function (a) { return a.status === "confirmed"; }).length;
    if ($("#ovApptsFoot")) {
      $("#ovApptsFoot").textContent = confirmed + " confirmed ahead";
    }

    var sparks = { sparkAppts: counts, sparkChecked: counts, sparkDuty: counts, sparkNoShow: counts };
    Object.keys(sparks).forEach(function (id) {
      var node = $("#" + id);
      if (node) node.setAttribute("points", sparkPoints(sparks[id]));
    });

    /* department cards */
    var cards = $("#deptCards");
    if (cards) {
      var depts = Store.departments();
      cards.innerHTML = depts.map(function (d) {
        var s = statsFor(d.name);
        return '' +
          '<article class="dept-card ' + LEVEL_CLASS[s.level] + '">' +
            '<div class="dept-card-head">' +
              '<span class="dept-icon"><img src="' + iconFor(d.name) + '" alt="" width="15" height="15"></span>' +
              '<span class="dept-name">' + esc(d.name) + '</span>' +
            '</div>' +
            '<div class="dept-meta"><img src="../assets/img/icons/doctor.svg" alt="">' +
              s.onDuty + (s.onDuty === 1 ? " doctor on duty" : " doctors on duty") + '</div>' +
            '<div class="dept-meta"><img src="../assets/img/icons/nav-queue.svg" alt="">' +
              s.waiting + ' waiting</div>' +
            '<div class="dept-level"><span class="' + LEVEL_PILL[s.level] + '">' + LEVEL_TEXT[s.level] + '</span></div>' +
            '<div class="meter"><i style="width:' + s.width + '%"></i></div>' +
            '<div class="dept-avg">Avg wait ' + s.avg + ' min</div>' +
          '</article>';
      }).join("");
    }

    /* the strip under the cards names the busiest department */
    var strip = $("#ovStrip");
    if (strip) {
      var busiest = null;
      Store.departments().forEach(function (d) {
        var s = statsFor(d.name);
        if (!busiest || s.waiting > busiest.waiting) {
          busiest = { name: d.name, onDuty: s.onDuty, waiting: s.waiting, avg: s.avg };
        }
      });
      if (busiest && busiest.waiting > 0) {
        strip.innerHTML = '<img src="' + iconFor(busiest.name) + '" alt="">' +
          '<b>' + esc(busiest.name) + '</b> · ' + busiest.onDuty +
          (busiest.onDuty === 1 ? " doctor on duty" : " doctors on duty") + ' · ' +
          busiest.waiting + ' waiting · avg wait ' + busiest.avg + ' min';
      } else {
        strip.innerHTML = '<img src="../assets/img/icons/check-circle.svg" alt="">' +
          '<b>No queues</b> · nobody waiting in any department';
      }
    }

    /* appointments by day */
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
    if (chip) {
      var now = new Date();
      chip.textContent = "Today · " + DAYS[now.getDay()];
    }

    /* booking sources */
    var groups = {};
    todays.forEach(function (a) {
      var p = a.patientId ? Store.patient(a.patientId) : null;
      var raw = a.source || (p && p.source) || "reception";
      var label = SOURCE_LABEL[raw] || raw;
      groups[label] = (groups[label] || 0) + 1;
    });
    var rows = Object.keys(groups).map(function (k) { return { label: k, n: groups[k] }; })
      .sort(function (a, b) { return b.n - a.n; });
    var total = rows.reduce(function (s, r) { return s + r.n; }, 0);

    var arc = $("#donutArc");
    var centerValue = $("#donutValue");
    var centerLabel = $("#donutLabel");
    var legend = $("#donutLegend");
    var C = 2 * Math.PI * 38;
    if (arc) {
      var pct = total ? Math.round(rows[0].n / total * 100) : 0;
      arc.setAttribute("stroke-dasharray", (pct / 100 * C).toFixed(1) + " " + C.toFixed(1));
      if (centerValue) centerValue.textContent = pct + "%";
      if (centerLabel) centerLabel.textContent = total ? rows[0].label : "No bookings";
    }
    if (legend) {
      legend.innerHTML = rows.map(function (r, i) {
        var pct = Math.round(r.n / total * 100);
        return '<div class="donut-row"><i class="' + DOTS[i % DOTS.length] + '"></i> ' +
          esc(r.label) + ' <b>' + pct + '%</b></div>';
      }).join("");
    }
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
    var out = Store.doctors().filter(function (d) { return d.dept === deptName; })
      .map(function (d) { return { name: d.name, room: d.room }; });
    var seen = out.map(function (d) { return d.name; });
    Store.employees().forEach(function (e) {
      if (e.role === "Doctor" && e.dept === deptName && seen.indexOf(e.name) === -1) {
        out.push({ name: e.name, room: "" });
      }
    });
    return out;
  }

  function slotTimes(slot) {
    var step = slot || 30;
    var out = [];
    for (var m = 9 * 60; m + step <= 15 * 60; m += step) {
      out.push(("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2));
    }
    return out;
  }

  function renderDepartments() {
    if (!$("#deptList")) return;

    var depts = Store.departments();
    if (!selectedDept || !deptByName(selectedDept) || deptByName(selectedDept).name !== selectedDept) {
      selectedDept = depts.length ? depts[0].name : null;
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
              (d.doctors === 1 ? " doctor" : " doctors") + '</span>' +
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

    var chips = $("#dpDocChips");
    if (chips) {
      var people = doctorsIn(dept.name);
      chips.innerHTML = people.length ? people.map(function (p) {
        return '<div class="doc-chip">' +
          '<span class="doc-chip-ava">' + esc(Store.initials(p.name)) + '</span>' +
          '<span>' +
            '<span class="doc-chip-name">' + esc(p.name) + '</span>' +
            '<span class="doc-chip-room">' + (p.room ? "Room " + esc(p.room) : "No room assigned") + '</span>' +
          '</span>' +
          '<i></i>' +
        '</div>';
      }).join("") : '<p class="card-sub" style="margin:0;">No doctors assigned yet.</p>';
    }

    var schedule = $("#dpScheduleTitle");
    if (schedule) schedule.textContent = "Weekly Schedule · " + (dept.head || dept.name);

    var assignTitle = $("#assignTitle");
    if (assignTitle) assignTitle.textContent = "Assign Doctor to " + dept.name;

    var durChips = $("#dpDurChips");
    var slot = dept.slot || 30;
    var times = slotTimes(slot);
    if (durChips) {
      durChips.innerHTML = [15, 20, 30].map(function (v) {
        return '<button class="dur' + (v === slot ? " is-active" : "") + '" type="button">' + v + ' min</button>';
      }).join("");
    }
    var durNote = $("#dpDurNote");
    if (durNote) {
      durNote.textContent = times.length + " slots per day · " +
        times.slice(0, 3).join(", ") + " …";
    }
    var slots = $("#dpSlots");
    if (slots) {
      slots.innerHTML = times.slice(0, 4).map(function (t) {
        return '<button class="slot-mini" type="button">' + t + '</button>';
      }).join("") + '<button class="slot-mini is-more" type="button">…</button>';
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

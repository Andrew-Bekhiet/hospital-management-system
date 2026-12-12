/* ================================================================
   Balshafa — the one data module for all three apps
   (reception/, doctor/, admin/ and login.html load this file)

   THIS FILE IS THE API SEAM. It is the only file that talks to the
   network: no page calls fetch. It follows the integration guide
   written against documentation/api-contract.md (v1.1, /api/v1).

   How it works
   - Auth: POST /auth/login returns { access_token, user }. The token is
     kept once, in `session`, mirrored to sessionStorage so a reload keeps
     the session, and sent as `Authorization: Bearer` by `request()`.
     A 401 clears it and goes back to login.html.
   - Cache: the pages call the Store functions synchronously, so the data
     is loaded once at start-up (`Store.ready`), kept in memory in the
     shapes the pages already render, and refreshed by polling. Every
     add/update functions write through to the API, then reloads what changed
     and calls the listeners registered with Store.onChange(fn).
   - Ids: the API uses integer ids. Records keep the integer in `_id` and
     keep the human number (patient_number, staff_number, queue_number) as
     the key the pages already use. `patient("P-1001")` and `patient(1)`
     both work.
   - Status words: mapped in one place (APPT_STATUS, below), not per page.
   ================================================================ */
(function () {
  "use strict";

  var SESSION_KEY = "balshafa.session";
  var CACHE_KEY = "balshafa.cache.v4";
  var TZ = "Africa/Cairo";
  var POLL_MS = 20000;

  /* Where the API lives. Override with window.BALSHAFA_API_BASE or
     localStorage "balshafa.apiBase"; otherwise the same origin when the
     site is served by the API (port 8000), else http://localhost:8000. */
  function apiBase() {
    var fromWindow = window.BALSHAFA_API_BASE;
    var fromStorage = null;
    try { fromStorage = localStorage.getItem("balshafa.apiBase"); } catch (e) {}
    var base = fromWindow || fromStorage;
    if (!base) {
      var sameOrigin = /^https?:$/.test(location.protocol) && location.port === "8000";
      base = sameOrigin ? location.origin + "/api/v1" : "http://localhost:8000/api/v1";
    }
    return String(base).replace(/\/+$/, "");
  }

  /* The site root, worked out from this script's own URL, so links to
     login.html work from the root pages and from reception/, doctor/, admin/. */
  var ROOT = (function () {
    var src = document.currentScript ? document.currentScript.src : "";
    var i = src.indexOf("assets/js/store.js");
    return i >= 0 ? src.slice(0, i) : "";
  })();

  /* ---------------------------------------------------------------
     Roles: contract words -> app folders
     --------------------------------------------------------------- */
  var ROUTES = {
    receptionist: "reception/dashboard.html",
    doctor: "doctor/dashboard.html",
    administrator: "admin/dashboard.html"
  };
  var FOLDER_ROLE = { reception: "receptionist", doctor: "doctor", admin: "administrator" };
  var ROLE_LABEL = {
    doctor: "Doctor", receptionist: "Receptionist", administrator: "Admin",
    lab_technician: "Lab Technician", patient: "Patient"
  };
  var LABEL_ROLE = { doctor: "doctor", receptionist: "receptionist", admin: "administrator", administrator: "administrator", "lab technician": "lab_technician" };

  function pageFolder() {
    var m = /\/(reception|doctor|admin)\/[^/]*$/.exec(location.pathname);
    return m ? m[1] : "";
  }

  /* ---------------------------------------------------------------
     Session
     --------------------------------------------------------------- */
  var session = null;
  try { session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch (e) { session = null; }

  function saveSession(s) {
    session = s;
    try {
      if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  function clearSession() {
    saveSession(null);
    try { sessionStorage.removeItem(CACHE_KEY); } catch (e) {}
  }

  function goLogin(reason) {
    var url = ROOT + "login.html" + (reason ? "?reason=" + encodeURIComponent(reason) : "");
    if (location.href.indexOf("login.html") < 0) location.replace(url);
  }

  function can(permission) {
    var list = session && session.user && session.user.permissions;
    return !!list && list.indexOf(permission) >= 0;
  }

  function canAny() {
    for (var i = 0; i < arguments.length; i++) if (can(arguments[i])) return true;
    return false;
  }

  /* ---------------------------------------------------------------
     The one request wrapper
     --------------------------------------------------------------- */
  function ApiError(status, body) {
    var err = new Error((body && body.message) || (status ? "Request failed (" + status + ")." : "Can't reach the server. Check the connection and try again."));
    err.status = status;
    err.errors = (body && body.errors) || null;
    return err;
  }

  function request(method, path, body, opts) {
    opts = opts || {};
    var headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (session && session.token && !opts.anonymous) headers.Authorization = "Bearer " + session.token;

    return fetch(apiBase() + path, {
      method: method,
      headers: headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    }).then(function (res) {
      if (res.status === 204) return null;
      return res.text().then(function (text) {
        var data = null;
        if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
        if (res.ok) return data;
        if (res.status === 401 && !opts.anonymous) {
          clearSession();
          goLogin("expired");
        }
        throw ApiError(res.status, data);
      });
    }, function () {
      throw ApiError(0, null);
    });
  }

  /* ---------------------------------------------------------------
     Cairo time
     --------------------------------------------------------------- */
  function pad2(n) { return ("0" + n).slice(-2); }

  var cairoFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  });

  function cairoParts(value) {
    var d = value instanceof Date ? value : new Date(value);
    var out = {};
    cairoFmt.formatToParts(d).forEach(function (p) { out[p.type] = p.value; });
    return {
      date: out.year + "-" + out.month + "-" + out.day,
      hour: Number(out.hour), minute: Number(out.minute),
      hhmm: out.hour + ":" + out.minute
    };
  }

  function time12(h, m) {
    var ap = h >= 12 ? "PM" : "AM";
    var h12 = h % 12 || 12;
    return pad2(h12) + ":" + pad2(m) + " " + ap;
  }

  /* "2026-12-14" + "09:30" in Cairo -> "2026-12-14T09:30:00+02:00" */
  function cairoISO(dateISO, hhmm) {
    var guess = new Date(dateISO + "T" + hhmm + ":00Z");
    var p = cairoParts(guess);
    var shown = Date.UTC(Number(p.date.slice(0, 4)), Number(p.date.slice(5, 7)) - 1, Number(p.date.slice(8, 10)), p.hour, p.minute);
    var offsetMin = Math.round((shown - guess.getTime()) / 60000);
    var sign = offsetMin >= 0 ? "+" : "-";
    var abs = Math.abs(offsetMin);
    return dateISO + "T" + hhmm + ":00" + sign + pad2(Math.floor(abs / 60)) + ":" + pad2(abs % 60);
  }

  /* "10:30 AM" / "10:30" -> "10:30" (24 h) */
  function to24(t) {
    var m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(String(t || "").trim());
    if (!m) return "";
    var h = Number(m[1]);
    if (m[3]) {
      var pm = m[3].toUpperCase() === "PM";
      if (pm && h < 12) h += 12;
      if (!pm && h === 12) h = 0;
    }
    return pad2(h) + ":" + m[2];
  }

  function isoOf(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function todayISO() { return cairoParts(new Date()).date; }

  function addDaysISO(iso, n) {
    var d = new Date(iso + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function displayDate(iso) {
    if (!iso) return "";
    var parts = String(iso).slice(0, 10).split("-");
    return pad2(Number(parts[2])) + " " + MONTHS[Number(parts[1]) - 1] + " " + parts[0];
  }

  function ageFrom(iso) {
    if (!iso) return "";
    var b = String(iso).slice(0, 10).split("-").map(Number);
    var t = todayISO().split("-").map(Number);
    var age = t[0] - b[0];
    if (t[1] < b[1] || (t[1] === b[1] && t[2] < b[2])) age--;
    return age >= 0 && age < 130 ? age : "";
  }

  function minutesSince(iso) {
    if (!iso) return 0;
    return Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  }

  /* ---------------------------------------------------------------
     Status words: contract <-> frontend, in one place
     --------------------------------------------------------------- */
  var APPT_STATUS = {
    scheduled: "confirmed",
    confirmed: "confirmed",
    checked_in: "checked",
    in_progress: "progress",
    completed: "done",
    no_show: "noshow",
    cancelled: "cancelled"
  };
  var APPT_STATUS_OUT = { progress: "in_progress", done: "completed", completed: "completed", noshow: "no_show", cancelled: "cancelled" };

  var GENDER_OUT = { male: "male", female: "female", other: "other", unknown: "unknown" };

  function sexLabel(g) {
    if (!g) return "";
    return g.charAt(0).toUpperCase() + g.slice(1);
  }

  /* ---------------------------------------------------------------
     Adapters: contract objects -> the shapes the pages render
     --------------------------------------------------------------- */
  function patientFromApi(p) {
    var em = p.emergency_contact;
    return {
      id: p.patient_number,
      _id: p.id,
      patientNumber: p.patient_number,
      name: p.name,
      email: p.email || "",
      phone: p.phone || "",
      sex: sexLabel(p.gender),
      gender: p.gender || "",
      dateOfBirth: p.date_of_birth || "",
      birth: displayDate(p.date_of_birth),
      age: ageFrom(p.date_of_birth),
      address: p.address || "",
      emergency: em ? { name: em.name, relation: em.relationship, phone: em.phone } : null,
      /* filled from the appointments by derive() */
      apptToday: false, doctor: "", dept: "", lastVisit: ""
    };
  }

  function apptFromApi(a) {
    var start = cairoParts(a.starts_at);
    return {
      id: String(a.id),
      _id: a.id,
      date: start.date,
      time: time12(start.hour, start.minute),
      startsAt: a.starts_at,
      endsAt: a.ends_at,
      patientId: a.patient ? a.patient.patient_number : "",
      _patientId: a.patient_id,
      patient: a.patient ? a.patient.name : "",
      doctor: a.doctor ? a.doctor.name : "",
      _doctorId: a.doctor ? a.doctor.id : null,
      dept: a.doctor ? a.doctor.department || "" : "",
      room: "",
      status: APPT_STATUS[a.status] || a.status,
      apiStatus: a.status,
      reason: a.reason || "",
      queueNumber: a.queue_number,
      queueStatus: a.queue_status
    };
  }

  function doctorFromApi(d, i) {
    var slot = 30;
    (d.schedules || []).forEach(function (s) { if (s.is_active !== false && s.slot_minutes) slot = s.slot_minutes; });
    return {
      name: d.name,
      _id: d.id,
      dept: d.department ? d.department.name : "",
      _deptId: d.department ? d.department.id : null,
      specialty: d.specialty || "",
      licenseNumber: d.license_number || "",
      gender: d.gender || "",
      email: d.email || "",
      phone: d.phone || "",
      room: "",
      status: "in-session",
      prefix: String.fromCharCode(65 + (i % 26)),
      slot: slot,
      workingDays: d.working_days || [],
      schedules: d.schedules || []
    };
  }

  function employeeFromApi(e) {
    var staff = e.staff || {};
    return {
      id: staff.staff_number || "EMP-" + e.id,
      _id: e.id,
      name: e.name,
      email: e.email || "",
      phone: e.phone || "",
      role: ROLE_LABEL[e.role] || e.role,
      roleCode: e.role,
      dept: staff.department ? staff.department.name : "",
      jobTitle: staff.job_title || "",
      hiredOn: staff.hired_on || "",
      specialty: e.doctor ? e.doctor.specialty : "",
      status: e.is_active ? "active" : "inactive"
    };
  }

  function departmentFromApi(d) {
    return {
      name: d.name,
      _id: d.id,
      code: d.code,
      description: d.description || "",
      phone: d.phone || "",
      isActive: d.is_active !== false,
      head: "",
      doctors: 0,
      slot: 30
    };
  }

  function doctorPrefix(doctorId) {
    var prefix = "Q";
    db.doctors.forEach(function (d) { if (d._id === doctorId) prefix = d.prefix; });
    return prefix;
  }

  /* Queue entry -> lane ticket. position 0 = in room, 1 = next. */
  function ticketFromApi(q) {
    var status;
    if (q.status === "called") status = "room";
    else if (q.status === "waiting") status = q.position === 1 ? "next" : (minutesSince(q.checked_in_at) <= 2 ? "checked" : "waiting");
    else if (q.status === "skipped") status = "skipped";
    else if (q.status === "completed") status = "done";
    else status = "cancelled";
    var minutes = status === "room" ? minutesSince(q.called_at)
      : (status === "done" || status === "skipped" ? 0 : (q.estimated_wait_minutes || 0));
    return {
      code: doctorPrefix(q.doctor ? q.doctor.id : null) + "-" + ("00" + q.queue_number).slice(-3),
      _id: q.id,
      queueNumber: q.queue_number,
      appointmentId: q.appointment_id == null ? null : String(q.appointment_id),
      patient: q.patient ? q.patient.name : "",
      patientId: q.patient ? q.patient.patient_number : "",
      doctor: q.doctor ? q.doctor.name : "",
      _doctorId: q.doctor ? q.doctor.id : null,
      status: status,
      apiStatus: q.status,
      position: q.position,
      aheadCount: q.ahead_count,
      minutes: minutes,
      waitMinutes: q.estimated_wait_minutes || 0,
      calledAt: q.called_at ? new Date(q.called_at).getTime() : 0,
      checkedInAt: q.checked_in_at
    };
  }

  /* ---------------------------------------------------------------
     The cache
     --------------------------------------------------------------- */
  function emptyDb() {
    return {
      version: 4,
      patients: [], appointments: [], doctors: [], tickets: [],
      employees: [], departments: [], visits: [], requests: [],
      stats: null, medical: {}, schedules: {}, slots: {},
      weeks: {}, loaded: false
    };
  }

  var db = emptyDb();
  try {
    var cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (cached && cached.version === 4 && session) db = cached;
  } catch (e) {}

  var createdHere = {};
  try { createdHere = JSON.parse(sessionStorage.getItem("balshafa.created") || "{}"); } catch (e) { createdHere = {}; }

  function persist() {
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(db)); } catch (e) {}
    try { sessionStorage.setItem("balshafa.created", JSON.stringify(createdHere)); } catch (e) {}
  }

  /* Fields the pages read that come from other lists. */
  function derive() {
    var today = todayISO();
    var byPatient = {};
    db.appointments.forEach(function (a) {
      (byPatient[a.patientId] = byPatient[a.patientId] || []).push(a);
    });
    db.patients.forEach(function (p) {
      var list = (byPatient[p.id] || []).slice().sort(function (a, b) { return a.startsAt < b.startsAt ? 1 : -1; });
      p.apptToday = list.some(function (a) { return a.date === today && a.status !== "cancelled"; });
      var latest = list[0];
      p.doctor = latest ? latest.doctor : "";
      p.dept = latest ? latest.dept : "";
      var past = list.filter(function (a) { return a.status === "done"; })[0];
      p.lastVisit = past ? (past.date === today ? "Today" : displayDate(past.date)) : "";
      p.isNew = !!createdHere[p.id];
      p.inRoom = db.tickets.some(function (t) { return t.patientId === p.id && t.status === "room"; });
    });
    db.departments.forEach(function (d) {
      var docs = db.doctors.filter(function (x) { return x._deptId === d._id; });
      d.doctors = docs.length;
      if (docs.length) d.slot = docs[0].slot;
    });
  }

  var listeners = [];

  function notify() {
    derive();
    persist();
    listeners.slice().forEach(function (fn) {
      try { fn(); } catch (err) { if (window.console) console.error(err); }
    });
  }

  /* ---------------------------------------------------------------
     A small message at the bottom of the screen, for API errors
     --------------------------------------------------------------- */
  function toast(text, kind) {
    if (!document.body) return;
    var box = document.getElementById("dashToast");
    if (!box) {
      box = document.createElement("div");
      box.id = "dashToast";
      box.className = "toast";
      box.setAttribute("role", "status");
      document.body.appendChild(box);
    }
    box.textContent = text;
    box.classList.toggle("is-error", kind === "error");
    box.classList.add("is-on");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { box.classList.remove("is-on"); }, kind === "error" ? 5000 : 2800);
  }

  function fail(err) {
    if (err && err.status === 403) toast("Your account is signed in but not allowed to do that.", "error");
    else toast((err && err.message) || "Something went wrong.", "error");
    if (window.console) console.warn("[Balshafa API]", err);
  }

  /* ---------------------------------------------------------------
     Loaders: one per list, each only when the role may read it
     --------------------------------------------------------------- */
  function weekStart(iso) {
    var d = new Date(iso + "T12:00:00Z");
    var dow = d.getUTCDay(); /* 0 = Sunday */
    var mondayOffset = dow === 0 ? -6 : 1 - dow;
    return addDaysISO(iso, mondayOffset);
  }

  function loadDepartments() {
    if (!canAny("doctors.read", "departments.manage", "patients.read")) return Promise.resolve();
    return request("GET", "/departments" + (can("departments.manage") ? "?include_inactive=true" : "")).then(function (r) {
      db.departments = (r.departments || []).map(departmentFromApi);
    });
  }

  function loadDoctors() {
    if (!can("doctors.read")) return Promise.resolve();
    return request("GET", "/doctors").then(function (r) {
      db.doctors = (r.doctors || []).slice().sort(function (a, b) { return a.id - b.id; }).map(doctorFromApi);
    });
  }

  function loadPatients() {
    if (!can("patients.read")) return Promise.resolve();
    return request("GET", "/patients").then(function (r) {
      db.patients = (r.patients || []).map(patientFromApi).sort(function (a, b) { return b._id - a._id; });
    });
  }

  /* Appointments come a week at a time. */
  function loadWeek(iso) {
    if (!canAny("appointments.read_all", "appointments.read_own")) return Promise.resolve();
    var start = weekStart(iso);
    return request("GET", "/appointments?view=weekly&date=" + start).then(function (r) {
      var from = r.start_date || start, to = r.end_date || addDaysISO(start, 6);
      db.appointments = db.appointments.filter(function (a) { return a.date < from || a.date > to; })
        .concat((r.appointments || []).map(apptFromApi));
      db.appointments.sort(function (a, b) { return a.startsAt < b.startsAt ? -1 : 1; });
      db.weeks[start] = Date.now();
    });
  }

  function loadAppointments() {
    var today = todayISO();
    var weeks = [weekStart(addDaysISO(today, -7)), weekStart(today), weekStart(addDaysISO(today, 7))];
    Object.keys(db.weeks).forEach(function (w) { if (weeks.indexOf(w) < 0) weeks.push(w); });
    return Promise.all(weeks.map(loadWeek));
  }

  function loadQueue() {
    if (!canAny("queue.manage", "queue.read_own")) return Promise.resolve();
    return request("GET", "/queue").then(function (r) {
      db.queueDate = r.queue_date;
      db.tickets = (r.entries || []).map(ticketFromApi).filter(function (t) { return t.status !== "cancelled"; });
    });
  }

  function loadEmployees() {
    if (!can("users.manage")) return Promise.resolve();
    return request("GET", "/admin/employees").then(function (r) {
      db.employees = (r.employees || []).map(employeeFromApi);
    });
  }

  function loadStats(range) {
    if (!can("statistics.read")) return Promise.resolve();
    var q = range && range.from ? "?from=" + range.from + "&to=" + range.to : "";
    return request("GET", "/admin/statistics" + q).then(function (r) { db.stats = r; });
  }

  function settle(promises) {
    return Promise.all(promises.map(function (p) {
      return p.then(function () { return null; }, function (err) { return err; });
    })).then(function (errors) {
      var first = errors.filter(Boolean)[0];
      if (first && first.status !== 401) fail(first);
    });
  }

  function loadAll() {
    return settle([loadDepartments(), loadDoctors(), loadPatients(), loadEmployees(), loadStats()])
      .then(function () { return settle([loadAppointments(), loadQueue()]); })
      .then(function () { db.loaded = true; notify(); });
  }

  /* Polling replaces the old cross-tab storage event. */
  var pollTimer = null;
  function poll() {
    if (document.hidden || !session) return;
    settle([loadQueue(), loadWeek(todayISO())]).then(notify);
  }

  /* ---------------------------------------------------------------
     Writes. Each returns the record the page expects; `saved` on the
     returned object is a Promise for the server's answer.
     --------------------------------------------------------------- */
  function withSaved(obj, promise) {
    var p = promise.then(function (v) { notify(); return v; }, function (err) {
      fail(err);
      notify();
      throw err;
    });
    p.catch(function () {});
    try { Object.defineProperty(obj, "saved", { value: p, enumerable: false, configurable: true }); } catch (e) { obj.saved = p; }
    return obj;
  }

  function findPatient(id) {
    if (id == null || id === "") return null;
    var found = null;
    db.patients.forEach(function (p) {
      if (p.id === id || p._id === id || String(p._id) === String(id)) found = p;
    });
    return found;
  }

  function findAppointment(id) {
    var found = null;
    db.appointments.forEach(function (a) { if (a.id === String(id)) found = a; });
    return found;
  }

  function findDoctor(nameOrId) {
    var found = null;
    db.doctors.forEach(function (d) { if (d.name === nameOrId || d._id === nameOrId) found = d; });
    return found;
  }

  function findTicket(code) {
    var found = null;
    db.tickets.forEach(function (t) { if (t.code === code || t._id === code) found = t; });
    return found;
  }

  function replaceAppointment(api) {
    var a = apptFromApi(api);
    var i = -1;
    db.appointments.forEach(function (x, k) { if (x.id === a.id) i = k; });
    if (i >= 0) db.appointments[i] = a; else db.appointments.push(a);
    db.appointments.sort(function (x, y) { return x.startsAt < y.startsAt ? -1 : 1; });
    return a;
  }

  function patientBody(data) {
    var em = data.emergency;
    var gender = String(data.sex || data.gender || "").toLowerCase();
    return {
      name: data.name,
      email: data.email,
      phone: data.phone ? formatPhone(data.phone) : null,
      gender: GENDER_OUT[gender] || "unknown",
      date_of_birth: data.dateOfBirth || null,
      address: data.address || [data.street, data.city, data.gov].filter(Boolean).join(", ") || null,
      emergency_contact: em && em.name ? { name: em.name, relationship: em.relation || "", phone: em.phone ? formatPhone(em.phone) : "" } : null
    };
  }

  function addPatient(data) {
    var body = patientBody(data);
    var p = { id: "", name: body.name, phone: body.phone || "", sex: sexLabel(body.gender), age: data.age || "", isNew: true, pending: true };
    return withSaved(p, request("POST", "/patients", body).then(function (api) {
      var fresh = patientFromApi(api);
      createdHere[fresh.id] = Date.now();
      for (var k in fresh) if (Object.prototype.hasOwnProperty.call(fresh, k)) p[k] = fresh[k];
      p.isNew = true;
      delete p.pending;
      db.patients.unshift(p);
      return p;
    }));
  }

  /* The contract has no PATCH /patients/{id} for staff (guide section 9). */
  function updatePatient(id, patch) {
    var p = findPatient(id);
    var keys = Object.keys(patch || {});
    var localOnly = keys.every(function (k) { return k === "apptToday" || k === "doctor" || k === "dept" || k === "inRoom"; });
    if (!localOnly) {
      fail({ message: "Patient details can't be edited yet: the API has no endpoint for staff to update a patient." });
    }
    return p;
  }

  function addAppointment(a) {
    var p = findPatient(a.patientId);
    var d = findDoctor(a._doctorId || a.doctor);
    var startsAt = a.startsAt || (a.date && a.time ? cairoISO(a.date, to24(a.time)) : "");
    var row = {
      id: "", date: a.date || todayISO(), time: a.time, patientId: a.patientId, patient: a.patient,
      doctor: a.doctor, dept: a.dept, room: "", status: "confirmed", pending: true
    };
    if (!p || !d || !startsAt) {
      return withSaved(row, Promise.reject({ message: "Pick a patient, a doctor and a time slot first." }));
    }
    var body = { doctor_id: d._id, patient_id: p._id, starts_at: startsAt, reason: a.reason || "Booked at reception" };
    return withSaved(row, request("POST", "/appointments", body).then(function (api) {
      var fresh = replaceAppointment(api);
      for (var k in fresh) if (Object.prototype.hasOwnProperty.call(fresh, k)) row[k] = fresh[k];
      delete row.pending;
      delete db.slots[d._id + "|" + fresh.date];
      return row;
    }));
  }

  /* Status changes, reschedules and check-ins all start here. */
  function updateAppointment(id, patch) {
    var a = findAppointment(id);
    if (!a) return withSaved({}, Promise.reject({ message: "That appointment is no longer on the list." }));
    patch = patch || {};
    var work;

    if (patch.date || patch.time || patch.startsAt) {
      var startsAt = patch.startsAt || cairoISO(patch.date || a.date, to24(patch.time || a.time));
      work = request("PATCH", "/appointments/" + a._id + "/reschedule", { starts_at: startsAt }).then(replaceAppointment);
    } else if (patch.status === "checked") {
      work = request("POST", "/appointments/" + a._id + "/check-in").then(function (entry) {
        var t = ticketFromApi(entry);
        db.tickets.push(t);
        a.status = "checked";
        return loadQueue().then(function () { return findTicket(t._id) || t; });
      });
    } else if (patch.status === "cancelled") {
      work = request("DELETE", "/appointments/" + a._id).then(function () {
        a.status = "cancelled";
        return Promise.all([loadQueue(), loadWeek(a.date)]);
      });
    } else if (APPT_STATUS_OUT[patch.status]) {
      work = request("PATCH", "/appointments/" + a._id + "/status", { status: APPT_STATUS_OUT[patch.status] })
        .then(function (api) { replaceAppointment(api); return loadQueue(); });
    } else {
      /* confirmed, pending, patient name ... nothing to send */
      return withSaved(a, Promise.resolve(a));
    }
    return withSaved(a, work);
  }

  /* Reception check-in. With an appointment it is POST /appointments/{id}/check-in,
     without one it is a walk-in POST /queue/check-in. */
  function addTicket(data) {
    var t = { code: "", patient: data.patient, patientId: data.patientId, doctor: data.doctor, status: "checked", minutes: 0, pending: true };
    var appt = data.appointmentId ? findAppointment(data.appointmentId) : (data.patientId ? appointmentFor(data.patientId) : null);
    var body;
    if (appt) body = { appointment_id: appt._id };
    else {
      var p = findPatient(data.patientId), d = findDoctor(data.doctor);
      if (!p || !d) return withSaved(t, Promise.reject({ message: "Pick a patient and a doctor to check in." }));
      body = { patient_id: p._id, doctor_id: d._id };
    }
    return withSaved(t, request("POST", "/queue/check-in", body).then(function (entry) {
      return Promise.all([loadQueue(), appt ? loadWeek(appt.date) : null]).then(function () {
        var fresh = findTicket(entry.id) || ticketFromApi(entry);
        for (var k in fresh) if (Object.prototype.hasOwnProperty.call(fresh, k)) t[k] = fresh[k];
        delete t.pending;
        return t;
      });
    }));
  }

  var TICKET_STATUS_OUT = { room: "called", done: "completed", skipped: "skipped", waiting: "waiting", cancelled: "cancelled" };

  function updateTicket(code, patch) {
    var t = findTicket(code);
    if (!t) return withSaved({}, Promise.reject({ message: "That ticket is no longer in the queue." }));
    var target = TICKET_STATUS_OUT[patch && patch.status];
    if (!target || target === t.apiStatus) return withSaved(t, Promise.resolve(t));

    var work;
    if (can("queue.manage")) {
      work = request("PATCH", "/queue/" + t._id + "/status", { status: target });
    } else if (t.appointmentId && can("appointments.update_status_own")) {
      /* A doctor moves their own appointment; the server moves the queue entry. */
      var map = { called: "in_progress", completed: "completed", skipped: "no_show" };
      if (!map[target]) return withSaved(t, Promise.reject({ message: "Only reception can change that ticket." }));
      work = request("PATCH", "/appointments/" + Number(t.appointmentId) + "/status", { status: map[target] }).then(replaceAppointment);
    } else {
      work = Promise.reject({ message: "Only reception can change that ticket." });
    }
    return withSaved(t, work.then(function () {
      return Promise.all([loadQueue(), loadWeek(todayISO())]);
    }).then(function () { return findTicket(t._id) || t; }));
  }

  function removeTicket(code) { return updateTicket(code, { status: "cancelled" }); }

  /* Call next: complete whoever is in the room (position 0), then call
     position 1. The server decides both, so two screens never disagree. */
  function callNext(doctor) {
    var lane = ticketsFor(doctor);
    var room = lane.filter(function (t) { return t.status === "room"; })[0];
    var next = lane.filter(function (t) { return t.position === 1 && t.apiStatus === "waiting"; })[0] ||
      lane.filter(function (t) { return t.apiStatus === "waiting"; }).sort(function (a, b) { return (a.position || 99) - (b.position || 99); })[0];
    var steps = Promise.resolve();
    if (room) steps = steps.then(function () { return updateTicket(room.code, { status: "done" }).saved; });
    if (next) steps = steps.then(function () { return updateTicket(next.code, { status: "room" }).saved; });
    return steps.then(function () {
      return { ticket: next ? findTicket(next._id) || next : null, closed: room ? 1 : 0 };
    });
  }

  function appointmentFor(patientId, dateISO) {
    var target = dateISO || todayISO();
    var p = findPatient(patientId);
    var key = p ? p.id : patientId;
    var found = null;
    db.appointments.forEach(function (a) {
      if (a.patientId === key && a.date === target && a.status !== "cancelled" && a.status !== "done" && a.status !== "noshow") found = found || a;
    });
    return found;
  }

  function ticketsFor(doctor) {
    var list = db.tickets.filter(function (t) { return t.doctor === doctor || t._doctorId === doctor; });
    return list.sort(function (a, b) {
      var pa = a.position == null ? 999 : a.position, pb = b.position == null ? 999 : b.position;
      return pa - pb || a.queueNumber - b.queueNumber;
    });
  }

  function addEmployee(data) {
    var roleCode = data.roleCode || LABEL_ROLE[String(data.role || "").toLowerCase()] || "receptionist";
    var dept = null;
    db.departments.forEach(function (d) { if (d.name === data.dept || d._id === data.departmentId) dept = d; });
    var body = {
      name: data.name,
      email: data.email,
      phone: data.phone ? formatPhone(data.phone) : null,
      password: data.password,
      role_code: roleCode,
      gender: data.gender || "unknown",
      department_id: dept ? dept._id : null,
      job_title: data.jobTitle || ROLE_LABEL[roleCode] || null,
      hired_on: data.hiredOn || todayISO()
    };
    if (roleCode === "doctor") {
      body.specialty = data.specialty || (dept ? dept.name : "");
      body.license_number = data.licenseNumber || null;
    }
    var e = { id: "", name: data.name, role: ROLE_LABEL[roleCode], dept: dept ? dept.name : "", status: "active", pending: true };
    return withSaved(e, request("POST", "/admin/employees", body).then(function (api) {
      var fresh = employeeFromApi(api);
      for (var k in fresh) if (Object.prototype.hasOwnProperty.call(fresh, k)) e[k] = fresh[k];
      delete e.pending;
      db.employees.unshift(e);
      return roleCode === "doctor" ? loadDoctors().then(function () { return e; }) : e;
    }));
  }

  function updateEmployee(id, patch) {
    var e = null;
    db.employees.forEach(function (x) { if (x.id === id || x._id === id) e = x; });
    if (!e) return withSaved({}, Promise.reject({ message: "That employee is no longer on the list." }));
    var body = {};
    if (patch.status) body.is_active = patch.status === "active";
    if (patch.role) body.role_code = LABEL_ROLE[String(patch.role).toLowerCase()] || patch.role;
    if (!Object.keys(body).length) return withSaved(e, Promise.resolve(e));
    return withSaved(e, request("PATCH", "/admin/employees/" + e._id, body).then(function (api) {
      var fresh = employeeFromApi(api);
      for (var k in fresh) if (Object.prototype.hasOwnProperty.call(fresh, k)) e[k] = fresh[k];
      return e;
    }));
  }

  function addDepartment(d) {
    var code = String(d.code || d.name || "").replace(/[^A-Za-z]/g, "").slice(0, 5).toUpperCase();
    var row = { name: d.name, code: code, head: "", doctors: 0, slot: 30, pending: true };
    return withSaved(row, request("POST", "/departments", {
      code: code, name: d.name, description: d.description || null, phone: d.phone || null
    }).then(function (api) {
      var fresh = departmentFromApi(api);
      for (var k in fresh) if (Object.prototype.hasOwnProperty.call(fresh, k)) row[k] = fresh[k];
      delete row.pending;
      db.departments.push(row);
      return row;
    }));
  }

  /* ---------------------------------------------------------------
     Async reads for the screens that used to be mock data
     --------------------------------------------------------------- */

  /* GET /patients/{id}/medical: doctors (encounters.read) only. */
  function medical(id) {
    var p = findPatient(id);
    if (!p) return Promise.reject({ message: "Patient not found." });
    if (!canAny("encounters.read", "encounters.read_own")) return Promise.reject({ status: 403, message: "Medical records are visible to doctors only." });
    return request("GET", "/patients/" + p._id + "/medical").then(function (r) {
      db.medical[p.id] = r;
      return r;
    });
  }

  function medicalCached(id) {
    var p = findPatient(id);
    return p ? db.medical[p.id] || null : null;
  }

  function schedule(doctor) {
    var d = findDoctor(doctor);
    if (!d) return Promise.reject({ message: "Doctor not found." });
    return request("GET", "/doctors/" + d._id + "/schedule").then(function (r) {
      db.schedules[d._id] = r;
      return r;
    });
  }

  /* Admin: add or retire a weekly schedule window (schedules.manage). */
  function addSchedule(doctor, body) {
    var d = findDoctor(doctor);
    if (!d) return Promise.reject({ message: "Doctor not found." });
    return request("POST", "/doctors/" + d._id + "/schedules", body);
  }

  function removeSchedule(doctor, scheduleId) {
    var d = findDoctor(doctor);
    if (!d) return Promise.reject({ message: "Doctor not found." });
    return request("DELETE", "/doctors/" + d._id + "/schedules/" + scheduleId);
  }

  function reloadDoctors() {
    db.slots = {};
    return loadDoctors().then(notify);
  }

  /* Bookable slots for one doctor and day; booked and past slots are omitted. */
  function slots(doctor, dateISO) {
    var d = findDoctor(doctor);
    if (!d) return Promise.reject({ message: "Doctor not found." });
    return request("GET", "/doctors/" + d._id + "/slots?date=" + dateISO).then(function (r) {
      var list = (r.slots || []).map(function (s) {
        var c = cairoParts(s.starts_at);
        return { startsAt: s.starts_at, endsAt: s.ends_at, time: c.hhmm, label: time12(c.hour, c.minute), minutes: s.slot_minutes };
      });
      db.slots[d._id + "|" + dateISO] = list;
      return list;
    });
  }

  function statistics(range) {
    return loadStats(range).then(function () { notify(); return db.stats; });
  }

  function ensureWeek(dateISO) {
    var start = weekStart(dateISO);
    if (db.weeks[start]) return Promise.resolve();
    db.weeks[start] = -1;
    return loadWeek(start).then(notify, fail);
  }

  /* ---------------------------------------------------------------
     Auth
     --------------------------------------------------------------- */
  function sessionFrom(res) {
    var ttl = Number(res.expires_in) || 0;
    return {
      token: res.access_token,
      user: res.user,
      expiresAt: ttl ? Date.now() + ttl * 1000 : 0
    };
  }

  function login(email, password) {
    return request("POST", "/auth/login", { email: email, password: password }, { anonymous: true }).then(function (res) {
      clearSession();
      saveSession(sessionFrom(res));
      return res.user;
    });
  }

  function logout() {
    var done = function () { clearSession(); location.href = ROOT + "login.html"; };
    if (!session) { done(); return Promise.resolve(); }
    return request("POST", "/auth/logout").then(done, done);
  }

  function passwordReset(email) {
    return request("POST", "/auth/password-reset", { email: email }, { anonymous: true });
  }

  function routeFor(role) {
    return ROUTES[String(role || "").toLowerCase()] || null;
  }

  /* expires_in is one hour and the contract has no refresh route: warn
     five minutes before, then sign out cleanly at the hour. */
  function watchExpiry() {
    if (!session || !session.expiresAt) return;
    var left = session.expiresAt - Date.now();
    if (left <= 0) { clearSession(); goLogin("expired"); return; }
    if (left > 5 * 60000) setTimeout(function () { toast("Your session ends in 5 minutes. Save your work; you will need to sign in again."); }, left - 5 * 60000);
    setTimeout(function () { clearSession(); goLogin("expired"); }, left);
  }

  /* ---------------------------------------------------------------
     Helpers the pages already use
     --------------------------------------------------------------- */
  function initials(name) {
    return String(name || "").replace(/^Dr\.\s*/, "").split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join("").toUpperCase();
  }

  /* Egyptian mobile numbers as "+20 10 0000 0000"; anything else unchanged. */
  function formatPhone(raw) {
    var d = String(raw || "").replace(/\D/g, "");
    if (!d) return "";
    var local = "";
    if (d.length === 12 && d.indexOf("20") === 0) local = d.slice(2);
    else if (d.length === 11 && d.charAt(0) === "0") local = d.slice(1);
    else if (d.length === 10) local = d;
    if (local.length !== 10) return String(raw);
    return "+20 " + local.slice(0, 2) + " " + local.slice(2, 6) + " " + local.slice(6);
  }

  /* Governorates are not in the contract (guide section 9): a fixed list
     here; the registration form joins the choice into `address`. */
  var GOVERNORATES = [
    { name: "Cairo", cities: ["Cairo", "Nasr City", "Heliopolis", "Maadi", "Zamalek", "Shubra", "New Cairo", "Downtown", "Helwan", "Abbassia", "Ain Shams", "El Marg", "Badr City", "15th of May City"] },
    { name: "Giza", cities: ["Giza", "Dokki", "Mohandessin", "Agouza", "Imbaba", "Haram", "Faisal", "Sheikh Zayed", "6th of October", "Abu El Nomros", "Awsim", "Badrashin", "Hawamdeya", "Kerdasa", "El Saff", "Atfih"] },
    { name: "Alexandria", cities: ["Alexandria", "Sidi Gaber", "Smouha", "Miami", "Agami", "Amreya", "Borg El Arab", "Abu Qir", "Montazah", "Karmouz", "El Labban", "Bahariya"] },
    { name: "Dakahlia", cities: ["Mansoura", "Mit Ghamr", "Talkha", "Belqas", "Dekernes", "Sherbin", "Aga", "Minyat El Nasr", "Temay El Amdeed", "Gamasa", "Nabaroh", "El Kurdi", "Bani Ebeid"] },
    { name: "Red Sea", cities: ["Hurghada", "Safaga", "El Quseir", "Marsa Alam", "Ras Gharib", "Shalateen", "Halayeb"] },
    { name: "Beheira", cities: ["Damanhour", "Kafr El Dawwar", "Rashid", "Edku", "Abu El Matamir", "Hosh Isa", "Itay El Barud", "Kom Hamada", "Mahmoudiyah", "Shubrakhit", "Delengat", "Wadi El Natrun", "Badr", "El Nubariya"] },
    { name: "Fayoum", cities: ["Fayoum", "Sinnuris", "Ibshway", "Tamiya", "Itsa", "Yousef El Sedeek", "Seila", "Manshiyat El Gamal"] },
    { name: "Gharbia", cities: ["Tanta", "El Mahalla El Kubra", "Kafr El Zayat", "Zefta", "Samannoud", "Basyoun", "Qutour", "Santa", "El Mahalla"] },
    { name: "Ismailia", cities: ["Ismailia", "Fayed", "Qantara East", "Qantara West", "Abu Suwir", "Tell El Kebir", "El Tal El Kebir"] },
    { name: "Menofia", cities: ["Shebin El Kom", "Menouf", "Ashmoun", "Quesna", "Tala", "Shohada", "Bagour", "Berket El Sabaa", "Sadat City"] },
    { name: "Minya", cities: ["Minya", "Mallawi", "Samalout", "Beni Mazar", "Maghagha", "Abu Qurqas", "Deir Mawas", "Mattai", "Edwa", "Bani Khalid"] },
    { name: "Qalyubia", cities: ["Banha", "Shubra El Kheima", "Qalyub", "Khanka", "Qaha", "Toukh", "Kafr Shukr", "Shebin El Qanater", "Obour City", "El Khosous"] },
    { name: "New Valley", cities: ["Kharga", "Dakhla", "Mut", "Farafra", "Baris", "Balat", "El Gedida"] },
    { name: "Suez", cities: ["Suez", "Ain Sokhna", "Attaka", "Faisal", "Arbaeen", "Ganayen"] },
    { name: "Aswan", cities: ["Aswan", "Kom Ombo", "Edfu", "Daraw", "Abu Simbel", "Nasr El Nuba", "Kalabsha"] },
    { name: "Assiut", cities: ["Assiut", "Abnoub", "Abutig", "Dairut", "Manfalut", "Qusiya", "Sahel Selim", "Sedfa", "Badari", "El Ghanaim"] },
    { name: "Beni Suef", cities: ["Beni Suef", "Wasta", "Nasser", "Ihnasia", "Biba", "Fashn", "Sumusta", "El Fashn"] },
    { name: "Port Said", cities: ["Port Said", "Port Fouad", "El Manakh", "El Sharq", "El Zohour", "El Dawahi"] },
    { name: "Damietta", cities: ["Damietta", "New Damietta", "Faraskur", "Kafr Saad", "Zarqa", "Ras El Bar", "Kafr El Battikh"] },
    { name: "Sharkia", cities: ["Zagazig", "10th of Ramadan", "Bilbeis", "Abu Hammad", "Faqous", "Kafr Saqr", "Minya El Qamh", "Hehia", "Deyarb Negm", "Awlad Saqr", "Abu Kebir", "Husseineya"] },
    { name: "South Sinai", cities: ["El Tor", "Sharm El Sheikh", "Dahab", "Nuweiba", "Saint Catherine", "Ras Sidr", "Abu Zenima", "Abu Redis"] },
    { name: "Kafr El Sheikh", cities: ["Kafr El Sheikh", "Desouk", "Fuwwah", "Baltim", "Metoubes", "Sidi Salem", "Riyadh", "Qallin", "Hamoul", "Sidi Ghazi"] },
    { name: "Matrouh", cities: ["Marsa Matrouh", "El Alamein", "Siwa", "Dabaa", "Sallum", "El Hammam", "Negaila"] },
    { name: "Luxor", cities: ["Luxor", "Esna", "Armant", "Toud", "Qurna", "Bayadiya"] },
    { name: "Qena", cities: ["Qena", "Nag Hammadi", "Qus", "Dishna", "Abu Tesht", "Farshout", "Naqada", "Waqf"] },
    { name: "North Sinai", cities: ["Arish", "Bir El Abd", "Sheikh Zuweid", "Rafah", "Hasana", "Nakhl", "Qatiya"] },
    { name: "Sohag", cities: ["Sohag", "Akhmim", "Girga", "Tahta", "Tima", "Balyana", "Maragha", "Dar El Salam", "Juhayna", "Sakulta"] }
  ];

  /* ---------------------------------------------------------------
     The Store object: same names, arguments and return shapes as before
     --------------------------------------------------------------- */
  var Store = {
    get raw() { return db; },
    get session() { return session; },
    get user() { return session ? session.user : null; },
    get loaded() { return db.loaded; },
    seed: function () { return emptyDb(); },
    save: function () { persist(); },
    /* The demo reset is gone; reset() now just reloads from the API. */
    reset: function () { return loadAll(); },

    patients: function () { return db.patients.slice(); },
    patient: findPatient,
    totalPatients: function () { return db.patients.length; },
    /* No "my patients" route: a doctor's patients come from their appointments. */
    doctorPatients: function () {
      var seen = {};
      var me = session && session.user;
      var mine = db.appointments.filter(function (a) { return !me || !me.doctor_id || a._doctorId === me.doctor_id; });
      mine.forEach(function (a) { seen[a.patientId] = true; });
      db.tickets.forEach(function (t) { if (t.patientId) seen[t.patientId] = true; });
      return db.patients.filter(function (p) { return seen[p.id]; })
        .sort(function (a, b) { return (b.inRoom ? 1 : 0) - (a.inRoom ? 1 : 0) || (b.apptToday ? 1 : 0) - (a.apptToday ? 1 : 0) || a.name.localeCompare(b.name); });
    },
    totalDoctorPatients: function () { return Store.doctorPatients().length; },

    addPatient: addPatient,
    updatePatient: updatePatient,
    canEditPatients: function () { return false; },

    appointments: function () { return db.appointments.slice(); },
    appointmentFor: appointmentFor,
    addAppointment: addAppointment,
    updateAppointment: updateAppointment,
    ensureWeek: ensureWeek,

    /* Booking requests are not in the contract (guide section 9). */
    requests: function () { return []; },
    removeRequest: function () {},

    governorates: function () { return GOVERNORATES.slice(); },
    citiesFor: function (gov) {
      var found = null;
      GOVERNORATES.forEach(function (g) { if (g.name === gov) found = g; });
      return found ? found.cities.slice() : [];
    },

    doctors: function () { return db.doctors.slice(); },
    doctor: findDoctor,
    tickets: function () { return db.tickets.slice(); },
    ticketsFor: ticketsFor,
    ticketFor: function (patientId) {
      var p = findPatient(patientId);
      var key = p ? p.id : patientId;
      var found = null;
      db.tickets.forEach(function (t) {
        if (t.patientId === key && t.status !== "skipped" && t.status !== "done") found = t;
      });
      return found;
    },
    addTicket: addTicket,
    removeTicket: removeTicket,
    updateTicket: updateTicket,
    callNext: callNext,
    waitingCount: function () {
      return db.tickets.filter(function (t) { return t.apiStatus === "waiting"; }).length;
    },
    laneSummary: function (doctor) {
      var waiting = ticketsFor(doctor).filter(function (t) { return t.apiStatus === "waiting"; });
      var approx = 0;
      waiting.forEach(function (t) { approx = Math.max(approx, t.waitMinutes || 0); });
      var d = findDoctor(doctor);
      if (waiting.length && d) approx += d.slot;
      return { waiting: waiting.length, approx: approx };
    },

    employees: function () { return db.employees.slice(); },
    totalEmployees: function () { return db.employees.length; },
    addEmployee: addEmployee,
    updateEmployee: updateEmployee,

    departments: function () { return db.departments.slice(); },
    addDepartment: addDepartment,

    /* New visits can't be saved: the contract has no encounter-create route. */
    visits: function () { return []; },
    addVisit: function () {
      fail({ message: "Visits can't be saved yet: the API has no endpoint to create an encounter." });
      return null;
    },
    canSaveVisits: function () { return false; },

    medical: medical,
    medicalCached: medicalCached,
    schedule: schedule,
    addSchedule: addSchedule,
    removeSchedule: removeSchedule,
    reloadDoctors: reloadDoctors,
    slots: slots,
    statistics: statistics,
    get stats() { return db.stats; },

    onChange: function (fn) { if (typeof fn === "function") listeners.push(fn); return fn; },
    reload: function () { return loadAll(); },
    ready: null,

    login: login,
    logout: logout,
    clearSession: clearSession,
    passwordReset: passwordReset,
    routeFor: routeFor,
    can: can,
    request: request,
    toast: toast,
    fail: fail,

    initials: initials,
    formatPhone: formatPhone,
    todayISO: todayISO,
    isoOf: isoOf,
    addDaysISO: addDaysISO,
    cairoISO: cairoISO,
    cairoParts: cairoParts,
    displayDate: displayDate,
    to24: to24,
    time12: time12,
    APPT_STATUS: APPT_STATUS
  };

  window.Balshafa = Store;
  window.Store = Store;

  /* ---------------------------------------------------------------
     Start-up: guard the app folders, then load the cache once
     --------------------------------------------------------------- */
  var folder = pageFolder();
  if (folder) {
    var role = session && session.user ? session.user.role : "";
    if (!session || !session.token) {
      goLogin();
      Store.ready = new Promise(function () {});
      return;
    }
    if (FOLDER_ROLE[folder] !== role) {
      /* The page is a static file; the API refuses the data anyway (403). */
      var own = routeFor(role);
      if (own) location.replace(ROOT + own); else { clearSession(); goLogin("role"); }
      Store.ready = new Promise(function () {});
      return;
    }
    watchExpiry();
    Store.ready = loadAll();
    pollTimer = setInterval(poll, POLL_MS);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) poll(); });

    /* Every logout control in the sidebar signs out through the API. */
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest('a[href$="login.html"], [data-logout]') : null;
      if (!a) return;
      e.preventDefault();
      logout();
    });

    /* The signed-in name in the top bar and sidebar. */
    var paintUser = function () {
      var u = session.user;
      Array.prototype.forEach.call(document.querySelectorAll(".mini-name, [data-user-name]"), function (el) { el.textContent = u.name; });
      Array.prototype.forEach.call(document.querySelectorAll(".mini-ava-initials"), function (el) { el.textContent = initials(u.name); });
      var first = String(u.name || "").split(/\s+/);
      var short = first[0] === "Dr." ? "Dr. " + (first[1] || "") : first[0];
      Array.prototype.forEach.call(document.querySelectorAll(".topbar-hello"), function (el) {
        Array.prototype.forEach.call(el.childNodes, function (n) {
          if (n.nodeType === 3 && /,/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/,\s*[^,]+$/, ", " + short + "\n");
        });
      });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paintUser);
    else paintUser();
  } else {
    Store.ready = Promise.resolve();
  }
})();

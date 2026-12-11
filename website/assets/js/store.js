/* ================================================================
   Balshafa — the one data module for all three apps
   (reception/, doctor/, admin/ — every page loads this file)

   THIS FILE IS THE API SEAM.
   Every screen reads and writes data through the functions on the
   `Store` object below and never talks to storage directly, so the
   backend replaces this file and nothing else.

   Today the data lives in localStorage (one key, shared by the three
   apps on the same origin) and is seeded once from `seed()`.

   To connect the real API: keep every function name, argument and
   return shape exactly as it is, and replace the body with a fetch,
   for example

       patients: function () {
         return fetch("/api/patients").then(function (r) { return r.json(); });
       }

   The pages call these functions synchronously today, so the simplest
   step is to keep an in-memory cache: load it once on start-up
   (`Store.load()`), return from the cache, and write through to the
   API in the add/update functions. The README lists every function
   with the shape it returns.
   ================================================================ */
(function () {
  "use strict";

  var KEY = "balshafa.store.v2";
  var TOTALS = { patients: 1248, doctorPatients: 86, employees: 64 };

  function pad2(n) { return ("0" + n).slice(-2); }

  function isoOf(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function todayISO() { return isoOf(new Date()); }

  function plusDaysISO(n) {
    var d = new Date();
    d.setDate(d.getDate() + n);
    return isoOf(d);
  }

  /* ---- المحافظات والمدن: بيانات المخزن (بتتبدل بالـ API بعدين) ---- */
  function seedGovernorates() {
    return [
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
  }

  function seed() {
    return {
      version: 3,
      governorates: seedGovernorates(),
      totals: { patients: TOTALS.patients, doctorPatients: TOTALS.doctorPatients, employees: TOTALS.employees, appts: 32, checked: 12, pending: 5, noshow: 2 },
      patients: [
        { id: "P-10234", name: "Ahmed Hassan", age: 34, sex: "Male", phone: "+20 10 0000 0134", birth: "18 May 1992", email: "ahmed.hassan@example.com", nid: "•••• •• 4721", address: "Nasr City, Cairo", allergy: "", apptToday: true, source: "app", doctor: "Dr. Sara Ahmed", dept: "Cardiology", docRank: 20, lastVisit: "Today", emergency: { name: "Omar Hassan", relation: "Brother", phone: "+20 10 0000 0190" } },
        { id: "P-10235", name: "Nadia Mansour", age: 42, sex: "Female", phone: "+20 10 0000 0135", birth: "02 Feb 1984", email: "nadia.mansour@example.com", nid: "•••• •• 3180", address: "Maadi, Cairo", allergy: "Penicillin", apptToday: false, source: "reception", doctor: "Dr. Sara Ahmed", dept: "Cardiology", docRank: 30, lastVisit: "12 Nov 2026" },
        { id: "P-10236", name: "Tariq Al-Sayed", age: 51, sex: "Male", phone: "+20 10 0000 0136", birth: "21 Sep 1975", email: "tariq.alsayed@example.com", nid: "•••• •• 9044", address: "Zamalek, Cairo", allergy: "", apptToday: false, source: "reception", doctor: "Dr. Khaled Nour", dept: "Orthopedics", docRank: 40, lastVisit: "03 Nov 2026" },
        { id: "P-10237", name: "Maha Ibrahim", age: 29, sex: "Female", phone: "+20 10 0000 0137", birth: "07 Jul 1997", email: "maha.ibrahim@example.com", nid: "•••• •• 6621", address: "Dokki, Giza", allergy: "", apptToday: true, source: "app", doctor: "Dr. Hana Zaki", dept: "Pediatrics", docRank: 50, lastVisit: "20 Nov 2026" },
        { id: "P-10238", name: "Youssef Adel", age: 37, sex: "Male", phone: "+20 10 0000 0138", birth: "14 Jan 1989", email: "youssef.adel@example.com", nid: "•••• •• 2275", address: "Mohandessin, Giza", allergy: "", apptToday: false, source: "reception", doctor: "Dr. Karim Sami", dept: "Dermatology", docRank: 60, lastVisit: "09 Dec 2026" },
        { id: "P-10239", name: "Rania Fouad", age: 46, sex: "Female", phone: "+20 10 0000 0139", birth: "30 Apr 1980", email: "rania.fouad@example.com", nid: "•••• •• 7410", address: "Heliopolis, Cairo", allergy: "Aspirin", apptToday: false, source: "app", doctor: "Dr. Sara Ahmed", dept: "Cardiology", docRank: 70, lastVisit: "02 Dec 2026" },
        { id: "P-10240", name: "Hossam Nabil", age: 44, sex: "Male", phone: "+20 10 0000 0140", birth: "11 Nov 1982", email: "hossam.nabil@example.com", nid: "•••• •• 1188", address: "Shubra, Cairo", allergy: "", apptToday: false, source: "reception", doctor: "Dr. Omar Taha", dept: "Neurology", docRank: 80, docList: false, lastVisit: "18 Nov 2026" },
        { id: "P-10261", name: "Mariam Ahmed", age: 32, sex: "Female", phone: "+20 10 0000 0261", birth: "12 Mar 1993", email: "mariam.ahmed@example.com", nid: "•••• •• 5512", address: "Heliopolis, Cairo", allergy: "Penicillin", chronic: "Hypertension", apptToday: true, source: "app", doctor: "Dr. Sara Ahmed", dept: "Cardiology", docRank: 10, inRoom: true, lastVisit: "25 Nov 2026",
          emergency: { name: "Hassan Ahmed", relation: "Father", phone: "+20 10 0000 0262" } }
      ],
      appointments: [
        { date: todayISO(), id: "ap1", patientId: "P-10234", patient: "Ahmed Hassan", time: "10:30 AM", doctor: "Dr. Sara Ahmed", dept: "Cardiology", room: "204", status: "progress" },
        { date: todayISO(), id: "ap2", patientId: "P-10235", patient: "Nadia Mansour", time: "09:45 AM", doctor: "Dr. Sara Ahmed", dept: "Cardiology", room: "204", status: "checked" },
        { date: todayISO(), id: "ap3", patientId: "P-10236", patient: "Tariq Al-Sayed", time: "10:00 AM", doctor: "Dr. Khaled Nour", dept: "Orthopedics", room: "108", status: "confirmed" },
        { date: todayISO(), id: "ap4", patientId: "P-10237", patient: "Maha Ibrahim", time: "10:15 AM", doctor: "Dr. Hana Zaki", dept: "Pediatrics", room: "112", status: "pending" },
        { date: todayISO(), id: "ap5", patientId: "P-10238", patient: "Youssef Adel", time: "09:00 AM", doctor: "Dr. Karim Sami", dept: "Dermatology", room: "209", status: "done" },
        { date: todayISO(), id: "ap6", patientId: "P-10239", patient: "Rania Fouad", time: "09:15 AM", doctor: "Dr. Sara Ahmed", dept: "Cardiology", room: "204", status: "noshow" },
        { date: todayISO(), id: "ap7", patientId: "P-10261", patient: "Mariam Ahmed", time: "10:20 AM", doctor: "Dr. Sara Ahmed", dept: "Cardiology", room: "204", status: "checked" },
        { date: plusDaysISO(1), id: "ap8", patientId: "P-10236", patient: "Tariq Al-Sayed", time: "11:00 AM", doctor: "Dr. Khaled Nour", dept: "Orthopedics", room: "108", status: "confirmed" },
        { date: plusDaysISO(1), id: "ap9", patientId: "P-10240", patient: "Hossam Nabil", time: "12:30 PM", doctor: "Dr. Omar Taha", dept: "Neurology", room: "110", status: "pending" },
        { date: plusDaysISO(2), id: "ap10", patientId: "P-10237", patient: "Maha Ibrahim", time: "10:00 AM", doctor: "Dr. Hana Zaki", dept: "Pediatrics", room: "112", status: "confirmed" }
      ],
      doctors: [
        { name: "Dr. Sara Ahmed", dept: "Cardiology", room: "204", status: "in-session", prefix: "A", waitBase: 5, approxBase: 25 },
        { name: "Dr. Khaled Nour", dept: "Orthopedics", room: "108", status: "in-session", prefix: "B", waitBase: 4, approxBase: 20 },
        { name: "Dr. Hana Zaki", dept: "Pediatrics", room: "112", status: "on-break", prefix: "C", waitBase: 5, approxBase: 30 },
        { name: "Dr. Karim Sami", dept: "Dermatology", room: "209", status: "in-session", prefix: "D", waitBase: 4, approxBase: 18 }
      ],
      tickets: [
        { code: "A-024", patient: "Mariam Ahmed", patientId: "P-10261", doctor: "Dr. Sara Ahmed", status: "room", minutes: 12 },
        { code: "A-025", patient: "Nadia Mansour", patientId: "P-10235", doctor: "Dr. Sara Ahmed", status: "next", minutes: 8 },
        { code: "A-028", patient: "Youssef Adel", patientId: "P-10238", doctor: "Dr. Sara Ahmed", status: "waiting", minutes: 14 },
        { code: "A-031", patient: "Ahmed Hassan", patientId: "P-10234", doctor: "Dr. Sara Ahmed", status: "checked", minutes: 19 },
        { code: "B-014", patient: "Tariq Al-Sayed", patientId: "P-10236", doctor: "Dr. Khaled Nour", status: "room", minutes: 9 },
        { code: "B-015", patient: "Omar Farouk", doctor: "Dr. Khaled Nour", status: "next", minutes: 11 },
        { code: "B-016", patient: "Hossam Nabil", patientId: "P-10240", doctor: "Dr. Khaled Nour", status: "waiting", minutes: 16 },
        { code: "B-013", patient: "Rania Fouad", patientId: "P-10239", doctor: "Dr. Khaled Nour", status: "skipped", minutes: 0 },
        { code: "C-009", patient: "Dina Samir", doctor: "Dr. Hana Zaki", status: "room", chip: "Waiting", minutes: 5 },
        { code: "C-010", patient: "Salma Youssef", doctor: "Dr. Hana Zaki", status: "next", minutes: 15 },
        { code: "C-011", patient: "Maha Ibrahim", patientId: "P-10237", doctor: "Dr. Hana Zaki", status: "waiting", minutes: 21 },
        { code: "C-012", patient: "Ziad Tarek", doctor: "Dr. Hana Zaki", status: "waiting", minutes: 24 },
        { code: "D-006", patient: "Laila Mostafa", doctor: "Dr. Karim Sami", status: "room", minutes: 7 },
        { code: "D-007", patient: "Nourhan Ali", doctor: "Dr. Karim Sami", status: "next", minutes: 6 },
        { code: "D-008", patient: "Tamer Magdy", doctor: "Dr. Karim Sami", status: "waiting", minutes: 13 },
        { code: "D-009", patient: "Farida Sherif", doctor: "Dr. Karim Sami", status: "waiting", minutes: 17 }
      ],
      requests: [
        { id: "rq1", patient: "Laila Mostafa", dept: "Dermatology", doctor: "Dr. Karim Sami", time: "11:30 AM" },
        { id: "rq2", patient: "Kareem El-Masry", dept: "Cardiology", doctor: "Dr. Sara Ahmed", time: "12:15 PM" },
        { id: "rq3", patient: "Dina Samir", dept: "Pediatrics", doctor: "Dr. Hana Zaki", time: "01:00 PM" }
      ],
      employees: [
        { id: "EMP-1024", name: "Dr. Sara Ahmed", role: "Doctor", dept: "Cardiology", status: "active" },
        { id: "EMP-1032", name: "Dr. Khaled Nour", role: "Doctor", dept: "Orthopedics", status: "active" },
        { id: "EMP-1037", name: "Dr. Hana Zaki", role: "Doctor", dept: "Pediatrics", status: "active" },
        { id: "EMP-1041", name: "Dr. Karim Sami", role: "Doctor", dept: "Dermatology", status: "active" },
        { id: "EMP-1008", name: "Mona Ali", role: "Receptionist", dept: "", status: "active" },
        { id: "EMP-1001", name: "Omar Fathy", role: "Admin", dept: "", status: "active" },
        { id: "EMP-1052", name: "Dr. Omar Taha", role: "Doctor", dept: "Neurology", status: "active" },
        { id: "EMP-1048", name: "Hassan Samir", role: "Receptionist", dept: "", status: "inactive" }
      ],
      departments: [
        { name: "Cardiology", head: "Dr. Sara Ahmed", doctors: 6, rooms: 4, slot: 20 },
        { name: "Orthopedics", head: "Dr. Khaled Nour", doctors: 4, rooms: 3, slot: 30 },
        { name: "Pediatrics", head: "Dr. Hana Zaki", doctors: 5, rooms: 3, slot: 20 },
        { name: "Dermatology", head: "Dr. Karim Sami", doctors: 3, rooms: 2, slot: 15 },
        { name: "Neurology", head: "Dr. Omar Taha", doctors: 2, rooms: 2, slot: 30 }
      ],
      visits: []
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && data.version === 3) {
          if (!data.requests) { data.requests = seed().requests; save(data); }
          if (!data.governorates || !data.governorates.length) { data.governorates = seedGovernorates(); save(data); }
          var missing = false;
          (data.appointments || []).forEach(function (a) { if (!a.date) { a.date = todayISO(); missing = true; } });
          if (missing) save(data);
          return data;
        }
      }
    } catch (e) {}
    var fresh = seed();
    save(fresh);
    return fresh;
  }

  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }

  var db = load();

  /* ---- المزامنة بين التابات: تاب تاني عدّل البيانات، نقراها ونرسم من جديد ---- */
  var listeners = [];

  function reloadFromStorage() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (data && data.version === 3) db = data;
    } catch (e) {}
  }

  window.addEventListener("storage", function (e) {
    if (e.key && e.key !== KEY) return;
    reloadFromStorage();
    listeners.forEach(function (fn) { try { fn(); } catch (err) {} });
  });

  function initials(name) {
    return name.replace(/^Dr\.\s*/, "").split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join("").toUpperCase();
  }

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

  function nextPatientId() {
    var max = 10260;
    db.patients.forEach(function (p) {
      var n = parseInt(String(p.id).replace(/\D/g, ""), 10);
      if (n > max) max = n;
    });
    return "P-" + (max + 1);
  }

  function nextEmployeeId() {
    var max = 1051;
    db.employees.forEach(function (e) {
      var n = parseInt(String(e.id).replace(/\D/g, ""), 10);
      if (n > max) max = n;
    });
    return "EMP-" + (max + 1);
  }

  function nextTicketCode(doctor) {
    var prefix = "A";
    db.doctors.forEach(function (d) { if (d.name === doctor) prefix = d.prefix; });
    var max = 0;
    db.tickets.forEach(function (t) {
      if (t.doctor === doctor && t.code.charAt(0) === prefix) {
        var n = parseInt(t.code.slice(2), 10);
        if (n > max) max = n;
      }
    });
    return prefix + "-" + ("00" + (max + 1)).slice(-3);
  }

  var Store = {
    get raw() { return db; },
    seed: seed,
    save: function () { save(db); },
    reset: function () { db = seed(); save(db); return db; },

    patients: function () { return db.patients.filter(function (p) { return !p.docOnly; }); },
    patient: function (id) {
      var found = null;
      db.patients.forEach(function (p) { if (p.id === id) found = p; });
      return found;
    },
    totalPatients: function () { return db.totals.patients + db.patients.filter(function (p) { return p.isNew; }).length; },
    doctorPatients: function () {
      return db.patients.filter(function (p) { return p.docList !== false; }).sort(function (a, b) { return (a.docRank || 90) - (b.docRank || 90); });
    },
    totalDoctorPatients: function () { return db.totals.doctorPatients + db.patients.filter(function (p) { return p.isNew; }).length; },

    addPatient: function (data) {
      var p = {
        id: data.id || nextPatientId(),
        name: data.name || "New Patient",
        age: data.age || "",
        sex: data.sex || "",
        phone: data.phone || "",
        birth: data.birth || "",
        email: data.email || "",
        nid: data.nid || "•••• •• 0000",
        address: [data.street, data.city, data.gov].filter(Boolean).join(", "),
        allergy: data.allergy || "",
        apptToday: false,
        source: "reception",
        doctor: data.doctor || "",
        dept: data.dept || "",
        docRank: 15,
        lastVisit: "New",
        emergency: data.emergency || null,
        isNew: true
      };
      db.patients.unshift(p);
      save(db);
      return p;
    },
    updatePatient: function (id, patch) {
      var p = Store.patient(id);
      if (p) { for (var k in patch) if (patch.hasOwnProperty(k)) p[k] = patch[k]; save(db); }
      return p;
    },

    appointments: function () { return db.appointments.slice(); },
    appointmentFor: function (patientId, dateISO) {
      var target = dateISO || todayISO();
      var found = null;
      db.appointments.forEach(function (a) {
        if (a.patientId === patientId && (a.date || target) === target) found = a;
      });
      return found;
    },
    addAppointment: function (a) { db.appointments.unshift(a); save(db); return a; },
    updateAppointment: function (id, patch) {
      db.appointments.forEach(function (a) {
        if (a.id === id) { for (var k in patch) if (patch.hasOwnProperty(k)) a[k] = patch[k]; }
      });
      save(db);
    },
    requests: function () { return db.requests.slice(); },
    removeRequest: function (id) {
      db.requests = db.requests.filter(function (r) { return r.id !== id; });
      save(db);
    },

    governorates: function () { return (db.governorates || []).slice(); },
    citiesFor: function (gov) {
      var found = null;
      (db.governorates || []).forEach(function (g) { if (g.name === gov) found = g; });
      return found ? found.cities.slice() : [];
    },

    doctors: function () { return db.doctors.slice(); },
    tickets: function () { return db.tickets.slice(); },
    ticketsFor: function (doctor) {
      return db.tickets.filter(function (t) { return t.doctor === doctor; });
    },
    ticketFor: function (patientId) {
      var found = null;
      db.tickets.forEach(function (t) { if (t.patientId === patientId && t.status !== "skipped") found = t; });
      return found;
    },
    addTicket: function (data) {
      var t = {
        code: data.code || nextTicketCode(data.doctor),
        patient: data.patient,
        patientId: data.patientId || "",
        doctor: data.doctor,
        status: data.status || "checked",
        minutes: data.minutes || 0
      };
      db.tickets.push(t);
      save(db);
      return t;
    },
    removeTicket: function (code) {
      db.tickets = db.tickets.filter(function (t) { return t.code !== code; });
      save(db);
    },
    updateTicket: function (code, patch) {
      db.tickets.forEach(function (t) {
        if (t.code === code) { for (var k in patch) if (patch.hasOwnProperty(k)) t[k] = patch[k]; }
      });
      save(db);
    },
    waitingCount: function () {
      return db.tickets.filter(function (t) { return t.status === "waiting" || t.status === "next" || t.status === "checked"; }).length;
    },
    laneSummary: function (doctor) {
      var list = Store.ticketsFor(doctor);
      var d = null;
      db.doctors.forEach(function (x) { if (x.name === doctor) d = x; });
      var base = d && typeof d.waitBase === "number" ? d.waitBase : list.length;
      var approxBase = d && typeof d.approxBase === "number" ? d.approxBase : 20;
      var extra = Math.max(0, list.length - 4);
      return { waiting: base + extra, approx: approxBase + extra * 5 };
    },

    employees: function () { return db.employees.slice(); },
    totalEmployees: function () { return db.totals.employees + db.employees.filter(function (e) { return e.isNew; }).length; },
    addEmployee: function (data) {
      var e = {
        id: data.id || nextEmployeeId(),
        name: data.name || "New Employee",
        role: data.role || "Receptionist",
        dept: data.dept || "",
        status: "active",
        isNew: true
      };
      db.employees.unshift(e);
      save(db);
      return e;
    },
    updateEmployee: function (id, patch) {
      db.employees.forEach(function (e) {
        if (e.id === id) { for (var k in patch) if (patch.hasOwnProperty(k)) e[k] = patch[k]; }
      });
      save(db);
    },

    departments: function () { return db.departments.slice(); },
    addDepartment: function (d) { db.departments.push(d); save(db); return d; },

    visits: function () { return db.visits.slice(); },
    addVisit: function (v) {
      v.id = "V-" + (db.visits.length + 1);
      db.visits.unshift(v);
      save(db);
      return v;
    },

    /* بيتنادى لما تاب تاني يعدّل البيانات — الصفحات بتسجل فيه إعادة الرسم */
    onChange: function (fn) { if (typeof fn === "function") listeners.push(fn); return fn; },
    reload: reloadFromStorage,

    initials: initials,
    formatPhone: formatPhone,
    todayISO: todayISO,
    isoOf: isoOf
  };

  window.Balshafa = Store;
  window.Store = Store;
})();

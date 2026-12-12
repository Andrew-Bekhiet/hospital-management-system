
/* =========================================
   1. Show / Hide Password
========================================= */

var toggles = document.querySelectorAll("[data-toggle-password]");

for (var i = 0; i < toggles.length; i++) {
  toggles[i].addEventListener("click", function () {
    var button = this;
    var input = document.getElementById(
      button.getAttribute("aria-controls")
    );

    if (!input) return;

    var showing = input.type === "password";

    input.type = showing ? "text" : "password";

    button.setAttribute(
      "aria-label",
      showing ? "Hide password" : "Show password"
    );

    button.classList.toggle("is-revealed", showing);
    button.setAttribute("aria-pressed", String(showing));

    input.focus();
  });
}


/* =========================================
   2. Switch Between Login and Forgot Password
========================================= */

var loginScreen = document.getElementById("login-screen");
var forgotScreen = document.getElementById("forgot-screen");

var forgotLink = document.getElementById("forgot-link");
var backLogin = document.getElementById("back-login");

// Open Forgot Password
if (forgotLink && forgotScreen && loginScreen) {
  forgotLink.addEventListener("click", function (event) {
    event.preventDefault();

    loginScreen.hidden = true;
    forgotScreen.hidden = false;
  });
}

// Back to Login
if (backLogin && forgotScreen && loginScreen) {
  backLogin.addEventListener("click", function (event) {
    event.preventDefault();

    forgotScreen.hidden = true;
    loginScreen.hidden = false;
  });
}


/* =========================================
   3. Login Form
========================================= */

var loginForm = document.getElementById("login-form");
var loginNote = document.getElementById("login-note");

function showLoginNote(text, isError) {
  if (!loginNote) return;
  loginNote.textContent = text;
  loginNote.hidden = !text;
  loginNote.classList.toggle("is-error", !!isError);
}

/* Why the user is back on the login page (set by store.js). */
(function () {
  var reason = new URLSearchParams(window.location.search).get("reason");
  if (reason === "expired") showLoginNote("Your session ended. Please sign in again.", true);
  if (reason === "role") showLoginNote("This account has no app on the staff website.", true);
})();

if (loginForm) {
  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    /* The role comes from the login response (user.role), never from
       what was typed. The routes use the contract's role words. */
    var Store = window.Store;
    var emailEl = loginForm.querySelector('[name="identity"]');
    var passwordEl = loginForm.querySelector('[name="password"]');
    var email = String(emailEl ? emailEl.value : "").trim();
    var password = String(passwordEl ? passwordEl.value : "");
    var submit = loginForm.querySelector('[type="submit"]');

    if (!email || !password) {
      showLoginNote("Enter your email and password.", true);
      return;
    }
    if (!Store) {
      showLoginNote("The app did not load. Refresh the page and try again.", true);
      return;
    }

    showLoginNote("", false);
    if (submit) { submit.disabled = true; submit.textContent = "Signing in…"; }

    Store.login(email, password).then(function (user) {
      var route = Store.routeFor(user.role);
      if (!route) {
        /* patient and lab_technician have no app on this website */
        Store.clearSession();
        showLoginNote("Signed in as " + String(user.role).replace("_", " ") +
          ". That role has no app on the staff website; patients use the mobile app.", true);
        if (submit) { submit.disabled = false; submit.textContent = "Login"; }
        return;
      }
      window.location.href = route;
    }, function (err) {
      var msg = err && err.message ? err.message : "Sign-in failed.";
      if (err && err.status === 429) msg = "Too many attempts. Wait a minute and try again.";
      if (err && err.status === 403) msg = msg || "This account is deactivated.";
      showLoginNote(msg, true);
      if (submit) { submit.disabled = false; submit.textContent = "Login"; }
    });
  });
}


/* =========================================
   4. Reset Password Form
========================================= */

var resetForm = document.getElementById("reset-form");
var resetNote = document.getElementById("reset-note");

if (resetForm && resetNote) {
  resetForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var emailEl = resetForm.querySelector('[name="email"]');
    var email = String(emailEl ? emailEl.value : "").trim();
    if (!email) {
      resetNote.textContent = "Enter your hospital email.";
      resetNote.hidden = false;
      return;
    }
    resetNote.textContent = "Sending…";
    resetNote.hidden = false;
    window.Store.passwordReset(email).then(function (res) {
      resetNote.textContent = res && res.message ? res.message : "If an account exists for that email, we have sent a reset link.";
    }, function (err) {
      resetNote.textContent = err && err.message ? err.message : "Could not send the reset link.";
    });
  });
}


/* =========================================
   5. Automatically Switch Day / Evening Theme
========================================= */

var SUN_ICON = "../assets/img/icons/sun.svg";
var MOON_ICON = "../assets/img/icons/moon.svg";

/* ?theme=day / ?theme=evening يثبّت الثيم، مفيد للعرض والسكرين شوتس */
(function () {
  var m = /[?&]theme=(day|evening)/.exec(window.location.search);
  if (m) window.__themeLock = m[1];
})();

function updateLoginTheme() {
  var hour = new Date().getHours();

  var isEvening = hour >= 18 || hour < 6;

  /* ?theme=day / ?theme=evening locks the theme for demos and screenshots. */
  if (window.__themeLock === "evening") isEvening = true;
  if (window.__themeLock === "day") isEvening = false;

  // Switch page theme
  document.documentElement.classList.toggle("theme-evening", isEvening);
  document.body.classList.toggle("theme-evening", isEvening);

  // Update greeting messages
  var greetingTitle = document.querySelector(".greeting-title");
  var greetingSub = document.querySelector(".greeting-sub");

  
  var topbarHello = document.querySelector(".topbar-hello");

  if (topbarHello) {
    var helloText = null;
    for (var i = 0; i < topbarHello.childNodes.length; i++) {
      if (topbarHello.childNodes[i].nodeType === 3) {
        helloText = topbarHello.childNodes[i];
        break;
      }
    }

    if (helloText) {
      var txt = helloText.nodeValue;
      if (isEvening && /Good morning/i.test(txt)) {
        helloText.nodeValue = txt.replace(/Good morning/i, "Good evening");
      } else if (!isEvening && /Good evening/i.test(txt)) {
        helloText.nodeValue = txt.replace(/Good evening/i, "Good morning");
      }
    }

    var helloIcon = topbarHello.querySelector("img");
    if (helloIcon) {
      var wantedIcon = isEvening ? MOON_ICON : SUN_ICON;
      if (helloIcon.getAttribute("src") !== wantedIcon) {
        helloIcon.setAttribute("src", wantedIcon);
      }
    }
  }

  if (greetingTitle && greetingSub) {
    if (isEvening) {
      greetingTitle.textContent = "Good evening";
      greetingSub.textContent =
        "Wishing you a calm and pleasant evening";
    } else {
      greetingTitle.textContent = "Good morning";
      greetingSub.textContent =
        "Hope you have a great day";
    }
  }
}

// Run when the page loads
updateLoginTheme();

// Check every minute (60000 milliseconds)
setInterval(updateLoginTheme, 1000);


/* =========================================
   Week strip: the real dates, today selected
========================================= */
var weekdays = document.querySelector(".weekdays");

if (weekdays) {
  var DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                     "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var today = new Date();
  var weekOffset = 0;

  function startOfWeek(date) {
    var d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - d.getDay());
    return d;
  }

  function drawWeek() {
    var start = startOfWeek(today);
    start.setDate(start.getDate() + weekOffset * 7);

    weekdays.innerHTML = "";

    for (var i = 0; i < 7; i++) {
      var day = new Date(start);
      day.setDate(start.getDate() + i);

      var isToday = day.toDateString() === today.toDateString();
      var button = document.createElement("button");

      button.type = "button";
      button.className = isToday ? "day is-active" : "day";
      button.setAttribute("data-date", day.toISOString().slice(0, 10));
      if (isToday) button.setAttribute("aria-current", "date");

      var name = document.createElement("span");
      name.textContent = DAY_NAMES[i];

      var number = document.createElement("b");
      number.textContent = String(day.getDate());

      button.appendChild(name);
      button.appendChild(number);
      weekdays.appendChild(button);
    }
  }

  /* Clicking a day selects it. */
  weekdays.addEventListener("click", function (event) {
    var button = event.target.closest(".day");
    if (!button) return;

    var days = weekdays.querySelectorAll(".day");
    for (var i = 0; i < days.length; i++) {
      days[i].classList.remove("is-active");
      days[i].removeAttribute("aria-current");
    }

    button.classList.add("is-active");
    button.setAttribute("aria-current", "date");
  });

  /* The two arrows move one week back or forward. */
  var prevArrow = document.querySelector('.weekbar-arrow[aria-label="Previous week"]');
  var nextArrow = document.querySelector('.weekbar-arrow[aria-label="Next week"]');

  if (prevArrow) {
    prevArrow.addEventListener("click", function () {
      weekOffset = weekOffset - 1;
      drawWeek();
    });
  }

  if (nextArrow) {
    nextArrow.addEventListener("click", function () {
      weekOffset = weekOffset + 1;
      drawWeek();
    });
  }

  drawWeek();
}


/* =========================================
   Top chip: the real date, time and shift
========================================= */
var topChip = document.querySelector(".topbar .chip");

if (topChip) {
  var CHIP_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var CHIP_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                     "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var chipDot = topChip.querySelector(".chip-dot");

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function updateChip() {
    var now = new Date();
    var h = now.getHours();
    var shift =
      h >= 6 && h < 14 ? "Morning shift" :
      h >= 14 && h < 22 ? "Evening shift" : "Night shift";

    var h12 = h % 12;
    if (h12 === 0) h12 = 12;

    var text =
      CHIP_DAYS[now.getDay()] + ", " +
      now.getDate() + " " + CHIP_MONTHS[now.getMonth()] +
      " \u00b7 " + h12 + ":" + pad2(now.getMinutes()) +
      " " + (h < 12 ? "AM" : "PM") +
      " \u00b7 " + shift;

    topChip.textContent = "";
    if (chipDot) topChip.appendChild(chipDot);
    topChip.appendChild(document.createTextNode(" " + text));
  }

  updateChip();
  setInterval(updateChip, 30000);
}

/* =========================================
   الصفحات الإضافية:
   تسجيل مريض / الموظفين / الأقسام
========================================= */

(function () {
  "use strict";

  var params = new URLSearchParams(window.location.search);

  /* -----------------------------------------
     1. مجموعات الاختيار (زرار واحد في كل مجموعة)
  ----------------------------------------- */
  var groups = document.querySelectorAll("[data-group]");

  for (var g = 0; g < groups.length; g++) {
    (function (group) {
      var multi = group.getAttribute("data-group") === "days";

      group.addEventListener("click", function (event) {
        var option = event.target.closest(".role-btn, .dur, .day-chip, .icon-tile, .pick-card, .dept-item");
        if (!option || option.disabled || !group.contains(option)) return;

        if (multi) {
          option.classList.toggle("is-active");
          return;
        }

        var all = group.querySelectorAll(".role-btn, .dur, .icon-tile, .pick-card, .dept-item");
        for (var i = 0; i < all.length; i++) all[i].classList.remove("is-active");
        option.classList.add("is-active");

        /* البادج في ليل إضافة الموظف بيتغير مع الدور والقسم */
        if (group.getAttribute("data-group") === "emp-role") {
          var label = option.getAttribute("data-role-name") || option.textContent.trim();
          var roleOut = document.querySelector("[data-pv-role]");
          if (roleOut) roleOut.textContent = label;
          updateBadgeLine();
        }
      });
    })(groups[g]);
  }

  /* -----------------------------------------
     2. سويتشات
  ----------------------------------------- */
  var switches = document.querySelectorAll(".switch");

  for (var s = 0; s < switches.length; s++) {
    switches[s].addEventListener("click", function () {
      var on = this.getAttribute("aria-checked") === "true";
      this.setAttribute("aria-checked", on ? "false" : "true");
    });
  }

  /* -----------------------------------------
     3. ليل إضافة الموظف: بادج حي
  ----------------------------------------- */
  var empName = document.querySelector("[data-emp-name]");
  var empDept = document.querySelector("[data-emp-dept]");

  function updateBadgeLine() {
    var nameOut = document.querySelector("[data-pv-name]");
    var lineOut = document.querySelector("[data-pv-line]");
    var roleOut = document.querySelector("[data-pv-role]");
    var pickedRole = document.querySelector('[data-group="emp-role"] .is-active');

    if (nameOut && empName) {
      nameOut.textContent = empName.value.trim() === "" ? "New employee" : empName.value;
    }

    if (lineOut) {
      var role = pickedRole ? (pickedRole.getAttribute("data-role-name") || pickedRole.textContent.trim()) : "Doctor";
      var dept = empDept ? empDept.value : "Cardiology";
      lineOut.textContent = role === "Doctor" ? role + " · " + dept : role;
    }

    if (roleOut && pickedRole) {
      roleOut.textContent = pickedRole.getAttribute("data-role-name") || pickedRole.textContent.trim();
    }
  }

  if (empName) empName.addEventListener("input", updateBadgeLine);
  if (empDept) empDept.addEventListener("change", updateBadgeLine);

  /* -----------------------------------------
     4. الليلات: ?panel=add / created / add-dept / assign
  ----------------------------------------- */
  var panel = params.get("panel");

  function openPanel(name) {
    var sheet = document.querySelector('[data-panel="' + name + '"]');
    var scrim = document.querySelector('[data-scrim="' + name + '"]');
    if (sheet) sheet.classList.remove("is-hidden");
    if (scrim) scrim.classList.remove("is-hidden");
    document.body.style.overflow = "hidden";
  }

  if (panel) openPanel(panel);

  var scrims = document.querySelectorAll(".sheet-scrim");

  for (var c = 0; c < scrims.length; c++) {
    scrims[c].addEventListener("click", function () {
      var sheets = document.querySelectorAll(".sheet");
      for (var i = 0; i < sheets.length; i++) sheets[i].classList.add("is-hidden");
      for (var j = 0; j < scrims.length; j++) scrims[j].classList.add("is-hidden");
      document.body.style.overflow = "";
    });
  }

  /* -----------------------------------------
     5. قائمة إجراءات الموظف
  ----------------------------------------- */
  var moreButtons = document.querySelectorAll(".badge-more");

  function closeMenus() {
    var menus = document.querySelectorAll(".card-menu.is-open");
    for (var i = 0; i < menus.length; i++) menus[i].classList.remove("is-open");
  }

  function placeMenu(menu) {
    if (!menu) return;
    menu.classList.remove("is-flip");
    var list = document.querySelector(".staff-rows.is-list");
    if (list) return;
    var edge = document.querySelector(".staff-rows");
    if (!edge) return;
    var box = edge.getBoundingClientRect();
    var rect = menu.getBoundingClientRect();
    if (rect.right > box.right - 6) menu.classList.add("is-flip");
  }

  for (var m = 0; m < moreButtons.length; m++) {
    moreButtons[m].addEventListener("click", function (event) {
      event.stopPropagation();
      var cell = this.closest(".badge-cell");
      var menu = cell ? cell.querySelector(".card-menu") : null;
      var wasOpen = menu && menu.classList.contains("is-open");

      closeMenus();
      if (menu && !wasOpen) {
        menu.classList.add("is-open");
        placeMenu(menu);
      }
    });
  }

  document.addEventListener("click", function (event) {
    if (!event.target.closest(".card-menu")) closeMenus();
  });

  /* ?menu=1 opens the first card menu, which is handy for demos. */
  var menuParam = parseInt(params.get("menu"), 10);
  if (!isNaN(menuParam) && menuParam > 0) {
    var allMenus = document.querySelectorAll(".card-menu");
    var pick = allMenus[menuParam - 1];
    if (pick) {
      pick.classList.add("is-open");
      placeMenu(pick);
    }
  }

  /* -----------------------------------------
     7. تسجيل مريض: الخطوات + معاينة السوار
  ----------------------------------------- */
  var regCard = document.querySelector(".reg-card");

  if (regCard) {
    var panes = regCard.querySelectorAll("[data-pane]");
    var nextButton = regCard.querySelector("[data-next]");
    var backLink = regCard.querySelector("[data-back]");
    var foot = regCard.querySelector("[data-foot]");
    var dots = document.querySelectorAll("[data-step-dot]");
    var checks = document.querySelectorAll("[data-check]");
    var step = 1;

    var labels = {
      1: "Next: Contact",
      2: "Next: Emergency Contact",
      3: "Register patient"
    };

    var checkText = {
      1: ["In progress …", "Pending …", "Pending …"],
      2: ["Done", "In progress …", "Pending …"],
      3: ["Done", "Done", "In progress …"]
    };

    function showStep(number) {
      step = number;

      for (var i = 0; i < panes.length; i++) {
        var wanted = panes[i].getAttribute("data-pane") === String(number);
        panes[i].classList.toggle("is-hidden", !wanted);
      }

      for (var d = 0; d < dots.length; d++) {
        var dotStep = Number(dots[d].getAttribute("data-step-dot"));
        dots[d].classList.toggle("is-active", dotStep === number);
        dots[d].classList.toggle("is-done", dotStep < number);

        var mark = dots[d].querySelector(".wizard-dot");
        if (!mark) continue;

        if (dotStep < number) {
          mark.innerHTML = '<img src="../assets/img/icons/check-step.svg" alt="" width="7" height="7">';
        } else if (mark.textContent.trim() === "") {
          mark.textContent = String(dotStep);
        }
      }

      for (var c = 0; c < checks.length; c++) {
        var index = Number(checks[c].getAttribute("data-check")) - 1;
        var rowText = checkText[number] ? checkText[number][index] : "Pending …";
        var done = rowText === "Done" || rowText.indexOf("In progress") === 0;

        checks[c].classList.toggle("is-done", done);
        var badge = checks[c].querySelector("b");
        if (badge) badge.textContent = rowText;

        var icon = checks[c].querySelector("img");
        if (icon) {
          icon.setAttribute("src", done
            ? "../assets/img/icons/check-circle.svg"
            : "../assets/img/icons/info.svg");
        }
      }

      if (nextButton) nextButton.textContent = labels[number] || "Next";

      if (backLink) {
        if (number === 1) {
          backLink.textContent = "Back";
          backLink.setAttribute("href", "dashboard.html");
        } else {
          backLink.textContent = "Back";
          backLink.setAttribute("href", "#");
        }
      }

      var body = regCard.querySelector(".pane:not(.is-hidden)");
      if (body) body.scrollIntoView({ block: "nearest" });
    }

    if (backLink) {
      backLink.addEventListener("click", function (event) {
        if (step === 1) return;
        event.preventDefault();
        showStep(step - 1);
      });
    }

    if (nextButton) {
      nextButton.addEventListener("click", function () {
        if (step < 3) {
          showStep(step + 1);
          return;
        }

        var typed = document.querySelector("[data-wrist]");
        var nameOut = regCard.querySelector("[data-done-name]");
        if (nameOut) {
          nameOut.textContent = typed && typed.value.trim() !== "" ? typed.value.trim() : "The patient";
        }

        for (var i = 0; i < panes.length; i++) {
          panes[i].classList.toggle("is-hidden", panes[i].getAttribute("data-pane") !== "done");
        }

        for (var d = 0; d < dots.length; d++) {
          dots[d].classList.remove("is-active");
          dots[d].classList.add("is-done");
        }

        for (var c = 0; c < checks.length; c++) {
          checks[c].classList.add("is-done");
          var badge = checks[c].querySelector("b");
          if (badge) badge.textContent = "Done";
        }

        if (foot) foot.classList.add("is-hidden");
      });
    }

    /* السوار بيتكتب فيه الاسم أول ما تكتبه */
    var wristInput = document.querySelector("[data-wrist]");
    var wristName = document.querySelector("[data-wrist-name]");

    if (wristInput && wristName) {
      wristInput.addEventListener("input", function () {
        wristName.textContent = this.value.trim() === "" ? "Patient name" : this.value;
      });
    }

    var startStep = Number(params.get("step"));
    if (startStep >= 1 && startStep <= 3) {
      showStep(startStep);
    } else {
      showStep(1);
    }
  }

  /* -----------------------------------------
     8. تبديل الدور من التوب بار
  ----------------------------------------- */
  var roleSelect = document.querySelector(".role-select");

  if (roleSelect) {
    roleSelect.addEventListener("change", function () {
      window.location.href = this.value;
    });
  }
})();

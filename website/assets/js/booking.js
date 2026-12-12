/* Booking sheet: patient -> department -> doctor -> time slot.
   Everything is read from the data- attributes in book-appointment.html. */

var sheet = document.querySelector(".sheet");

if (sheet) {
  var panes = sheet.querySelectorAll("[data-pane]");
  var pills = sheet.querySelectorAll("[data-go]");
  var nextButton = sheet.querySelector("[data-next]");
  var backLink = sheet.querySelector("[data-back]");
  var body = sheet.querySelector(".sheet-body");
  var step = 1;

  var nextLabels = {
    1: "Next: Department",
    2: "Next: Doctor",
    3: "Next: Time slot",
    4: "Confirm booking"
  };

  /* One step at a time: the pane, the step pills, the chips and the buttons. */
  function showStep(number) {
    step = number;
    sheet.setAttribute("data-step", String(number));

    for (var i = 0; i < panes.length; i++) {
      var wanted = panes[i].getAttribute("data-pane") === String(number);
      panes[i].classList.toggle("is-hidden", !wanted);
    }

    for (var j = 0; j < pills.length; j++) {
      var pillStep = Number(pills[j].getAttribute("data-go"));
      var counter = pills[j].querySelector("span");

      pills[j].classList.toggle("is-active", pillStep === number);
      pills[j].classList.toggle("is-done", pillStep < number);

      if (!counter) continue;

      if (pillStep < number) {
        /* finished steps show a tick instead of the number */
        counter.innerHTML = '<img src="../assets/img/icons/check-step.svg" alt="" width="8" height="8">';
      } else if (counter.textContent.trim() === "") {
        counter.textContent = String(pillStep);
      }
    }

    /* The chips only appear once their step is behind us. */
    showChip("patient", number > 1);
    showChip("dept", number > 2);
    showChip("doctor", number > 3);

    if (nextButton) {
      nextButton.classList.remove("is-hidden");
      nextButton.textContent = nextLabels[number] || "Next";
    }

    if (backLink) {
      if (number === 1) {
        backLink.textContent = "Cancel";
        backLink.setAttribute("href", "appointments.html");
        backLink.onclick = null;
      } else {
        backLink.textContent = "Back";
        backLink.setAttribute("href", "#");
        backLink.onclick = goBackOneStep;
      }
    }

    if (body) body.scrollTop = 0;
  }

  function goBackOneStep(event) {
    event.preventDefault();
    showStep(step - 1);
  }

  function showChip(name, visible) {
    var chip = sheet.querySelector('[data-chip="' + name + '"]');
    if (chip) chip.classList.toggle("is-hidden", !visible);
  }

  /* Writes the chosen value into the chip at the top of the sheet. */
  function setChipText(name, value) {
    var texts = sheet.querySelectorAll('[data-chip-text="' + name + '"]');
    for (var i = 0; i < texts.length; i++) {
      texts[i].textContent = value;
    }
  }

  /* One option per group: clicking a card selects it and clears the others. */
  var groups = sheet.querySelectorAll("[data-group]");

  for (var g = 0; g < groups.length; g++) {
    groups[g].addEventListener("click", function (event) {
      var group = this;
      var option = event.target.closest(".opt, .slot, .slot-day");
      if (!option || option.disabled || !group.contains(option)) return;

      for (var c = 0; c < group.children.length; c++) {
        group.children[c].classList.remove("is-selected");
      }
      option.classList.add("is-selected");

      var name = group.getAttribute("data-group");
      var value = option.getAttribute("data-value") || option.textContent.trim();

      if (name === "patient") setChipText("patient", value);
      if (name === "dept") setChipText("dept", value);
      if (name === "doctor") setChipText("doctor", value);
      if (name === "slotday" || name === "slot") updateSlot();
    });
  }

  /* The date and the time of the chosen slot, as one line. */
  function updateSlot() {
    var day = sheet.querySelector('[data-group="slotday"] .is-selected');
    var time = sheet.querySelector('[data-group="slot"] .is-selected');
    var dayText = day ? day.getAttribute("data-value") : "Wed, 9 Dec";
    var timeText = time ? time.textContent.trim() : "10:00";
    var target = sheet.querySelector('[data-summary="slot"]');

    if (target) target.textContent = dayText + " · " + timeText;
  }

  /* The step pills only go back, never forward. */
  for (var p = 0; p < pills.length; p++) {
    pills[p].addEventListener("click", function () {
      var wanted = Number(this.getAttribute("data-go"));
      if (wanted <= step) showStep(wanted);
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", function () {
      if (step < 4) {
        showStep(step + 1);
        return;
      }

      updateSlot();

      /* booking-store.js saves through the API first and calls finish() on success. */
      if (window.BalshafaBooking && typeof window.BalshafaBooking.confirm === "function") {
        window.BalshafaBooking.confirm(finish);
        return;
      }
      finish();
    });
  }

  function finish() {
      for (var i = 0; i < panes.length; i++) {
        var isDone = panes[i].getAttribute("data-pane") === "done";
        panes[i].classList.toggle("is-hidden", !isDone);
      }

      for (var j = 0; j < pills.length; j++) {
        pills[j].classList.remove("is-active");
        pills[j].classList.add("is-done");
      }

      nextButton.classList.add("is-hidden");

      if (backLink) {
        backLink.textContent = "Close";
        backLink.setAttribute("href", "appointments.html");
        backLink.onclick = null;
      }
  }

  /* ?step=2 opens the sheet on that step, which is handy for demos. */
  var wantedStep = Number(new URLSearchParams(window.location.search).get("step"));

  updateSlot();

  if (wantedStep >= 1 && wantedStep <= 4) {
    showStep(wantedStep);
  } else {
    showStep(1);
  }
}

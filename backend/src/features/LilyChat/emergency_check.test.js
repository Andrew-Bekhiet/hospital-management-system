import assert from "node:assert/strict";
import { test } from "node:test";
import { isEmergency } from "./emergency_check.js";

test("heart attack and stroke symptoms are emergencies", () => {
  const messages = [
    "I have CHEST PAIN",
    "I cant breathe",
    "الم في الصدر",
    "مش قادر أتنفس",
  ];
  for (const message of messages) {
    assert.equal(isEmergency(message), true, message);
  }
});

test("misspelled emergencies are still caught", () => {
  const messages = [
    "i have chset pain",
    "severe chest paiin!!!",
    "help i cannot brethe",
    "my face is drooping and slured speech",
    "sudden numbnes in my arm",
    "وجع في صدرى جامد",
    "صدري بيوجعني",
    "صدرى بيوجعنى",
  ];
  for (const message of messages) {
    assert.equal(isEmergency(message), true, message);
  }
});

test("ordinary requests are not emergencies", () => {
  const messages = [
    "I have a skin problem",
    "what are the working hours",
    "how do I cancel my appointment",
    "I want a chest x-ray appointment",
    "I need a heart check-up",
    "ضهري بيوجعني",
    "ضهري وجع",
  ];
  for (const message of messages) {
    assert.equal(isEmergency(message), false, message);
  }
});

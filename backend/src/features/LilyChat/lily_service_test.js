import assert from "node:assert/strict";
import { test } from "node:test";
import { answerPatient, emergencyContacts } from "./lily_service.js";

const fakeModel = (answer) => async () => answer;
const brokenModel = async () => {
  throw new Error("offline (expected in this test)");
};

test("an emergency is answered even when the model is down", async () => {
  const answer = await answerPatient("I have chest pain", [], brokenModel);
  assert.equal(answer.is_emergency, true);
  assert.match(answer.reply, /123/);
});

test("a known department is passed on", async () => {
  const model = fakeModel({
    reply: "Try Dermatology.",
    department: "Dermatology",
  });
  const answer = await answerPatient("I have a skin problem", [], model);
  assert.equal(answer.department, "Dermatology");
});

test("a made-up department is removed", async () => {
  const model = fakeModel({ reply: "Try it.", department: "Magic" });
  const answer = await answerPatient("hello", [], model);
  assert.equal(answer.department, null);
});

test("the patient still gets a reply when the model is down", async () => {
  const answer = await answerPatient("hello", [], brokenModel);
  assert.match(answer.reply, /reception/);
});

test("a vague complaint makes Lily ask a follow-up question", async () => {
  const model = fakeModel({
    reply: "Where does it hurt?",
    department: "Cardiology",
    needs_clarification: true,
  });
  const answer = await answerPatient("I feel bad", [], model);
  assert.equal(answer.needs_clarification, true);
  assert.equal(answer.department, null);
  assert.equal(answer.reply, "Where does it hurt?");
});

test("a clear complaint does not trigger a question", async () => {
  const model = fakeModel({
    reply: "Try Dermatology.",
    department: "Dermatology",
    needs_clarification: false,
  });
  const answer = await answerPatient("I have a rash", [], model);
  assert.equal(answer.needs_clarification, false);
  assert.equal(answer.department, "Dermatology");
});

test("Lily stops asking after two questions in a row and sends the patient to reception", async () => {
  const history = [
    { role: "user", text: "I feel bad" },
    { role: "lily", text: "Where?", clarifying: true },
    { role: "user", text: "everywhere" },
    { role: "lily", text: "For how long?", clarifying: true },
  ];
  const stubbornModel = fakeModel({
    reply: "And what else?",
    department: null,
    needs_clarification: true,
  });
  const answer = await answerPatient("not sure", history, stubbornModel);
  assert.equal(answer.needs_clarification, false);
  assert.match(answer.reply, /reception/);
});

test("the limit tells the model not to ask again", async () => {
  const history = [
    { role: "lily", text: "Where?", clarifying: true },
    { role: "user", text: "everywhere" },
    { role: "lily", text: "For how long?", clarifying: true },
  ];
  let seenPrompt = "";
  const spyModel = async (prompt) => {
    seenPrompt = prompt;
    return {
      reply: "Try Internal Medicine.",
      department: "Internal Medicine",
      needs_clarification: false,
    };
  };
  const answer = await answerPatient("a week", history, spyModel);
  assert.match(seenPrompt, /Do not ask another one/);
  assert.equal(answer.department, "Internal Medicine");
});

test("the emergency button gives the numbers without any model", () => {
  const english = emergencyContacts("en");
  assert.equal(english.is_emergency, true);
  assert.match(english.reply, /123/);
  assert.match(emergencyContacts("ar").reply, /طارئة/);
});

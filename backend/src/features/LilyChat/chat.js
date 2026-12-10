import { createInterface } from "node:readline/promises";
import { answerPatient, emergencyContacts } from "./lily_service.js";

const terminal = createInterface({
  input: process.stdin,
  output: process.stdout,
});

terminal.on("close", () => process.exit(0));

const MENU = `
Welcome! How can we help?
  1) This is an emergency
  2) Talk to Lily
  3) Exit`;

let hintShown = false;

async function talkToLily() {
  const history = [];

  if (!hintShown) {
    console.log(
      '\nYou are now chatting with Lily. Type "back" for the main menu or "exit" to quit.',
    );
    hintShown = true;
  }
  for (;;) {
    const message = (await terminal.question("You: ")).trim();
    const command = message.toLowerCase();
    if (command === "exit") return "exit";
    if (command === "back") return "menu";
    if (!message) continue;
    const answer = await answerPatient(message, history);
    console.log(`Lily: ${answer.reply}`);
    history.push(
      { role: "user", text: message },
      {
        role: "lily",
        text: answer.reply,
        clarifying: answer.needs_clarification,
      },
    );
  }
}

for (;;) {
  console.log(MENU);
  const choice = (await terminal.question("Choose 1, 2 or 3: ")).trim();
  if (choice === "1") {
    console.log(`\n${emergencyContacts("en").reply}`);
  } else if (choice === "2") {
    if ((await talkToLily()) === "exit") break;
  } else if (choice === "3" || choice.toLowerCase() === "exit") {
    break;
  } else {
    console.log("Please type 1, 2 or 3.");
  }
}

console.log("Goodbye!");
terminal.close();

import { readFileSync } from "node:fs";
import { isEmergency } from "./emergency_check.js";
import { askGemini } from "./gemini_client.js";

const knowledgeBase = JSON.parse(
  readFileSync(new URL("./lily_knowledge_base.json", import.meta.url), "utf8"),
);
const {
  er_phone: erPhone,
  ambulance_phone: ambulancePhone,
  reception_phone: receptionPhone,
} = knowledgeBase.hospital;
const departmentNames = knowledgeBase.departments.map(
  (department) => department.name_en,
);
const HISTORY_LIMIT = 6;

const MAX_CLARIFICATIONS = 2;

const instructions = `You are Lily, a hospital reception assistant.
Reply in the patient's language (English, Arabic or Egyptian Arabic), briefly and kindly.
Patients often misspell words or mix Arabic and English. Work out what they meant and do not point out the mistakes.
Answer only from the HOSPITAL INFO below. If it is not there, say you do not know and give the reception phone.
Never diagnose and never suggest medicine or doses. Politely refuse and point to a doctor.
For a non-emergency complaint, suggest one department from the list.
If the complaint is too vague, or could fit more than one department, do not guess.
Ask ONE short, simple question to understand it better (for example where it hurts, how long it has lasted, or whether it is for an adult or a child),
and set needs_clarification to true and department to null. Never ask for the patient's name or personal details.
Use what the patient already told you earlier in the chat and never repeat a question.
Set is_emergency to true for any sign of heart attack, stroke or other danger to life.
Answer as JSON: {"reply": string, "department": string or null, "needs_clarification": boolean, "is_emergency": boolean}
HOSPITAL INFO: ${JSON.stringify(knowledgeBase)}`;

export function emergencyContacts(language = "en") {
  const reply =
    language === "ar"
      ? `دي ممكن تكون حالة طارئة. اتصل بالإسعاف ${ambulancePhone} أو طوارئ المستشفى ${erPhone} حالاً.`
      : `This may be an emergency. Call an ambulance on ${ambulancePhone} or our ER on ${erPhone} now.`;
  return {
    reply,
    department: null,
    needs_clarification: false,
    is_emergency: true,
    er_phone: erPhone,
    ambulance_phone: ambulancePhone,
  };
}

function emergencyAnswer(message) {
  return emergencyContacts(/[؀-ۿ]/.test(message) ? "ar" : "en");
}

function unavailableAnswer() {
  const reply = `Sorry, I cannot answer right now. Call reception on ${receptionPhone}. In an emergency call ${ambulancePhone}.`;
  return {
    reply,
    department: null,
    needs_clarification: false,
    is_emergency: false,
  };
}

function giveUpAnswer(message) {
  const reply = /[؀-ۿ]/.test(message)
    ? `مش قادرة أحدد القسم المناسب. كلم الاستقبال على ${receptionPhone} وهيساعدوك.`
    : `I could not work out the right department. Please call reception on ${receptionPhone} and they will help you.`;
  return {
    reply,
    department: null,
    needs_clarification: false,
    is_emergency: false,
  };
}

function recentClarifications(history) {
  let count = 0;
  for (let i = history.length - 1; i >= 0; i -= 1) {
    if (history[i].role === "user") continue;
    if (!history[i].clarifying) break;
    count += 1;
  }
  return count;
}

export async function answerPatient(
  message,
  history = [],
  askModel = askGemini,
) {
  if (isEmergency(message)) return emergencyAnswer(message);
  try {
    const limitReached = recentClarifications(history) >= MAX_CLARIFICATIONS;
    const prompt = limitReached
      ? `${instructions}\nYou have already asked enough questions. Do not ask another one: suggest the best department or say you are not sure.`
      : instructions;
    const messages = [
      ...history.slice(-HISTORY_LIMIT),
      { role: "user", text: message },
    ];
    const answer = await askModel(prompt, messages);
    if (answer.is_emergency === true) return emergencyAnswer(message);
    if (answer.needs_clarification === true) {
      if (limitReached) return giveUpAnswer(message);
      return {
        reply: String(answer.reply),
        department: null,
        needs_clarification: true,
        is_emergency: false,
      };
    }
    const department = departmentNames.includes(answer.department)
      ? answer.department
      : null;
    return {
      reply: String(answer.reply),
      department,
      needs_clarification: false,
      is_emergency: false,
    };
  } catch (error) {
    console.error(error.message);
    return unavailableAnswer();
  }
}

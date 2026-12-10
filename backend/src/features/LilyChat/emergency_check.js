import { readFileSync } from "node:fs";

const knowledgeBase = JSON.parse(
  readFileSync(new URL("./lily_knowledge_base.json", import.meta.url), "utf8"),
);

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[ً-ٟـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/(.)\1+/gu, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function editDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

function isCloseWord(word, expected) {
  return editDistance(word, expected) <= Math.floor(expected.length / 5);
}

const emergencyPhrases = knowledgeBase.emergency_phrases.map((phrase) =>
  normalize(phrase).split(" "),
);

function containsPhrase(words, phraseWords) {
  for (let start = 0; start + phraseWords.length <= words.length; start += 1) {
    const isMatch = phraseWords.every((expected, offset) =>
      isCloseWord(words[start + offset], expected),
    );
    if (isMatch) return true;
  }
  return false;
}

export function isEmergency(message) {
  const words = normalize(message).split(" ");
  return emergencyPhrases.some((phrase) => containsPhrase(words, phrase));
}

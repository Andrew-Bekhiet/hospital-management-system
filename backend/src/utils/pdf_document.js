// PDF 1.4 offsets and /Length count bytes, so every string is reduced to
// printable Latin-1 first: one character is then exactly one byte.
function toPrintableLatin1(text) {
  return String(text).replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

function escapePdfText(text) {
  return toPrintableLatin1(text).replace(/[\\()]/g, (char) => `\\${char}`);
}

function pageContent({ title, lines }) {
  return [
    "BT",
    "/F1 18 Tf 72 740 Td",
    `(${escapePdfText(title)}) Tj`,
    "/F1 12 Tf 0 -36 Td 20 TL",
    ...lines.map((line) => `(${escapePdfText(line)}) Tj T*`),
    "ET",
  ].join("\n");
}

export function renderPdf({ title, lines }) {
  const content = pageContent({ title, lines });
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] " +
      "/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets
    .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
    .join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
  pdf += `startxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

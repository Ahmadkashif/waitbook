import { strToU8, zipSync } from "fflate";

const safe = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tags = { en: "en-US", es: "es-US", tl: "fil-PH", zh: "zh-CN", hi: "hi-IN" } as const;

/** A plain Word file, so that the firm can put it on its own letter paper. */
export function docx({ subject, body, language, notice, date }: { subject: string; body: string; language: keyof typeof tags; notice?: string; date: string }): Uint8Array<ArrayBuffer> {
  const lang = `<w:lang w:val="${tags[language]}" w:eastAsia="${language === "zh" ? "zh-CN" : "en-US"}" w:bidi="${language === "hi" ? "hi-IN" : "ar-SA"}"/>`;
  const run = (s: string, extra = "") => `<w:r><w:rPr>${language === "hi" ? "<w:cs/>" : ""}${extra}${lang}</w:rPr>${s.split("\n").map((x) => `<w:t xml:space="preserve">${safe(x)}</w:t>`).join("<w:br/>")}</w:r>`;
  const p = (s: string, extra = "") => `<w:p><w:pPr><w:spacing w:after="200" w:line="288" w:lineRule="auto"/></w:pPr>${run(s, extra)}</w:p>`;
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const files = {
    "[Content_Types].xml": `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    "_rels/.rels": `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    "word/document.xml": `${xml}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${notice ? `<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="12" w:space="6"/><w:bottom w:val="single" w:sz="12" w:space="6"/></w:pBdr><w:spacing w:after="300"/></w:pPr><w:r><w:rPr><w:b/><w:lang w:val="en-US"/></w:rPr><w:t xml:space="preserve">${safe(notice)}</w:t></w:r></w:p>` : ""}${p(date)}${p(subject, "<w:b/><w:bCs/>")}${body.split(/\n{2,}/).map((x) => p(x)).join("")}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])), { level: 6 });
}

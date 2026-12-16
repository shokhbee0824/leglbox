import { describe, expect, it } from "vitest";
import { contractDatesValid, safeFileName, validateUploadFile } from "@/lib/validation";

const pdf = { name: "shartnoma.pdf", size: 1024, type: "application/pdf" };

describe("Hujjat yuklash xavfsizligi", () => {
  it("10 MB dan katta faylni rad etadi", () => {
    expect(validateUploadFile({ ...pdf, size: 10 * 1024 * 1024 + 1 })).toBe("Fayl hajmi 10 MB dan oshmasligi kerak");
  });

  it("ruxsat etilmagan fayl turini rad etadi", () => {
    expect(validateUploadFile({ name: "xavfli.exe", size: 1024, type: "application/x-msdownload" })).toContain("Faqat PDF");
  });

  it("mos PDF faylni qabul qiladi", () => {
    expect(validateUploadFile(pdf)).toBeNull();
  });

  it("fayl nomidan xavfli belgilarni olib tashlaydi", () => {
    expect(safeFileName("../mening shartnomam.pdf")).toBe("..-mening-shartnomam.pdf");
  });
});

describe("Shartnoma sanalari", () => {
  it("boshlanish sanasi tugash sanasidan keyin bo‘lishiga yo‘l qo‘ymaydi", () => {
    expect(contractDatesValid("2027-02-01", "2027-01-01")).toBe(false);
    expect(contractDatesValid("2027-01-01", "2027-02-01")).toBe(true);
  });
});

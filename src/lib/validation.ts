export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "image/jpeg",
  "image/png",
] as const;

export const FILE_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.txt,.jpg,.jpeg,.png";

export function validateUploadFile(file: { name: string; size: number; type: string }): string | null {
  if (!file.name.trim()) return "Fayl tanlanmagan";
  if (file.size <= 0) return "Bo‘sh faylni yuklab bo‘lmaydi";
  if (file.size > MAX_FILE_SIZE) return "Fayl hajmi 10 MB dan oshmasligi kerak";
  if (!(ALLOWED_FILE_TYPES as readonly string[]).includes(file.type)) {
    return "Faqat PDF, Word, Excel, TXT, JPG yoki PNG fayl yuklang";
  }
  return null;
}

export function safeFileName(name: string): string {
  const cleaned = name.normalize("NFKC").replace(/[^\p{L}\p{N}._-]/gu, "-");
  return cleaned.slice(-120) || "hujjat";
}

export function contractDatesValid(startDate: string, endDate: string): boolean {
  return !startDate || !endDate || startDate <= endDate;
}

export function cleanSearchTerm(value: string): string {
  return value.trim().slice(0, 100).replace(/[%,().]/g, " ");
}

import { describe, expect, it } from "vitest";
import { canChangeAdminRole } from "@/lib/admin";
describe("Administrator huquqlari", () => {
  it("oddiy foydalanuvchi huquq bera olmaydi", () => expect(canChangeAdminRole("a", "b", false)).toBe(false));
  it("admin o‘z huquqini olib tashlay olmaydi", () => expect(canChangeAdminRole("a", "a", true)).toBe(false));
  it("admin boshqa hisob huquqini boshqarishi mumkin", () => expect(canChangeAdminRole("a", "b", true)).toBe(true));
});

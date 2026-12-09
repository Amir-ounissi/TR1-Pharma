import { describe, expect, it } from "vitest";
import { uploadMatchesDeclaredType } from "./upload-signature";

describe("imported document signature", () => {
  const file = (data: string | number[], type: string) =>
    new Blob([typeof data === "string" ? data : new Uint8Array(data)], { type });
  it("recognizes PDF, JPEG, PNG and WebP headers", async () => {
    await expect(uploadMatchesDeclaredType(file("%PDF-1.7\r\n", "application/pdf"))).resolves.toBe(true);
    await expect(uploadMatchesDeclaredType(file([255, 216, 255, 224], "image/jpeg"))).resolves.toBe(true);
    await expect(uploadMatchesDeclaredType(file([137, 80, 78, 71, 13, 10, 26, 10], "image/png"))).resolves.toBe(true);
    await expect(uploadMatchesDeclaredType(file("RIFF1234WEBPVP8X", "image/webp"))).resolves.toBe(true);
  });
  it("rejects corrupted, mismatched and unsupported types", async () => {
    await expect(uploadMatchesDeclaredType(file("simple texte", "application/pdf"))).resolves.toBe(false);
    await expect(uploadMatchesDeclaredType(file("%PDF-1.7\n", "image/jpeg"))).resolves.toBe(false);
    await expect(uploadMatchesDeclaredType(file("RIFF1234WAVE", "image/webp"))).resolves.toBe(false);
    await expect(uploadMatchesDeclaredType(file([255, 216], "image/jpeg"))).resolves.toBe(false);
    await expect(uploadMatchesDeclaredType(file("anything", "application/octet-stream"))).resolves.toBe(false);
  });
});

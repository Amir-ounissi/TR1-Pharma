const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function startsWith(bytes: Uint8Array, prefix: number[], offset = 0): boolean {
  return bytes.length >= offset + prefix.length && prefix.every((byte, i) => bytes[offset + i] === byte);
}

/** Match the declared type to the file header. This is not a full parser or malware scan. */
export async function uploadMatchesDeclaredType(file: Blob): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  switch (file.type) {
    case "application/pdf":
      return /^%PDF-[0-9]\.[0-9](?:\r|\n)/.test(new TextDecoder().decode(bytes));
    case "image/jpeg":
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case "image/png":
      return startsWith(bytes, png);
    case "image/webp":
      return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
        startsWith(bytes, [0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38], 8) &&
        [0x20, 0x4c, 0x58].includes(bytes[15]);
    default:
      return false;
  }
}

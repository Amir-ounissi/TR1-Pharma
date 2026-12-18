import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_ORDER_EXTRACTION_MODEL,
  DEFAULT_ORDER_REPAIR_MODEL,
  estimateOrderScanCostUsd,
  extractPdfOrder,
  PdfOrderImportError,
} from "./pdf-order-extraction";
import { parsePdfOrderExtraction } from "./pdf-order-schema";

const originalApiKey = process.env.OPENAI_API_KEY;
const originalPreviewKey = process.env.OPEN_API_PREVIEW_KEY;
const originalGatewayKey = process.env.AI_GATEWAY_API_KEY;
const originalOidcToken = process.env.VERCEL_OIDC_TOKEN;
const originalModel = process.env.OPENAI_PDF_ORDER_MODEL;
const originalRepairModel = process.env.OPENAI_PDF_ORDER_REPAIR_MODEL;
const extracted = { orderNumber: "PDF-42", orderDate: "2026-09-02", pharmacy: { name: "Pharmacie Centre", siret: null, cip: null, finess: null, address: null, postalCode: "75001" }, lines: [{ label: "Produit", sku: "SKU", ean: null, quantity: 2, unitPriceHt: 10, discountRate: null }], totalHt: 20, totalTtc: null, warnings: [] };

type EnvName = "OPENAI_API_KEY" | "OPEN_API_PREVIEW_KEY" | "AI_GATEWAY_API_KEY" | "VERCEL_OIDC_TOKEN" | "OPENAI_PDF_ORDER_MODEL" | "OPENAI_PDF_ORDER_REPAIR_MODEL";

function restoreEnv(name: EnvName, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

afterEach(() => {
  restoreEnv("OPENAI_API_KEY", originalApiKey);
  restoreEnv("OPEN_API_PREVIEW_KEY", originalPreviewKey);
  restoreEnv("AI_GATEWAY_API_KEY", originalGatewayKey);
  restoreEnv("VERCEL_OIDC_TOKEN", originalOidcToken);
  restoreEnv("OPENAI_PDF_ORDER_MODEL", originalModel);
  restoreEnv("OPENAI_PDF_ORDER_REPAIR_MODEL", originalRepairModel);
  vi.restoreAllMocks();
});

describe("order document extraction", () => {
  it("validates the structured extraction schema", () => {
    expect(parsePdfOrderExtraction(extracted)).toMatchObject({ orderNumber: "PDF-42", lines: [{ quantity: 2 }] });
    expect(() => parsePdfOrderExtraction({ ...extracted, lines: [{ ...extracted.lines[0], quantity: -1 }] })).toThrow();
  });

  it("rejects an unsupported file or a document over 3 MB before any API call", async () => {
    process.env.OPENAI_API_KEY = "key";
    const fetcher = vi.fn();
    await expect(extractPdfOrder(new File(["x"], "order.txt", { type: "text/plain" }), fetcher)).rejects.toMatchObject({ code: "invalid_file" });
    await expect(extractPdfOrder(new File([new Uint8Array(3 * 1024 * 1024 + 1)], "order.pdf", { type: "application/pdf" }), fetcher)).rejects.toMatchObject({ code: "invalid_file" });
    await expect(extractPdfOrder(new File([new Uint8Array(3 * 1024 * 1024 + 1)], "order.jpg", { type: "image/jpeg" }), fetcher)).rejects.toMatchObject({ code: "invalid_file" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("uses GPT-5 Mini with minimal reasoning and records exact API usage", async () => {
    process.env.OPENAI_API_KEY = "key";
    delete process.env.OPENAI_PDF_ORDER_MODEL;
    const usageSink = vi.fn();
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({
      output_text: JSON.stringify(extracted),
      usage: {
        input_tokens: 1_000,
        input_tokens_details: { cached_tokens: 200 },
        output_tokens: 500,
        output_tokens_details: { reasoning_tokens: 100 },
        total_tokens: 1_500,
      },
    }), { status: 200 }));

    await expect(extractPdfOrder(new File(["%PDF-1.7\n"], "order.pdf", { type: "application/pdf" }), fetcher, usageSink)).resolves.toMatchObject({ orderNumber: "PDF-42" });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toBe("https://api.openai.com/v1/responses");
    const body = JSON.parse(fetcher.mock.calls[0][1].body);
    expect(body).toMatchObject({
      model: DEFAULT_ORDER_EXTRACTION_MODEL,
      reasoning: { effort: "minimal" },
      store: false,
      input: [expect.objectContaining({
        content: expect.arrayContaining([
          expect.objectContaining({ type: "input_file", filename: "order.pdf" }),
        ]),
      })],
    });
    expect(body.instructions).toContain("FORMAT ERP PHARMACIE FRÉQUENT");
    expect(body.instructions).toContain("Code/EAN de la ligne suivante");
    const fileInput = body.input[0].content.find((item: { type: string }) => item.type === "input_file");
    expect(fileInput.file_data).toBe(`data:application/pdf;base64,${Buffer.from("%PDF-1.7\n").toString("base64")}`);

    expect(usageSink).toHaveBeenCalledTimes(1);
    expect(usageSink).toHaveBeenCalledWith(expect.objectContaining({
      model: "gpt-5-mini",
      attempt: "initial",
      inputTokens: 1_000,
      cachedInputTokens: 200,
      outputTokens: 500,
      reasoningTokens: 100,
      totalTokens: 1_500,
      estimatedCostUsd: 0.001205,
      mimeType: "application/pdf",
      fileSizeBytes: Buffer.byteLength("%PDF-1.7\n"),
      latencyMs: expect.any(Number),
    }));
    expect(JSON.stringify(usageSink.mock.calls[0][0])).not.toContain("Pharmacie Centre");
    expect(JSON.stringify(usageSink.mock.calls[0][0])).not.toContain("PDF-42");
  });

  it("escalates an inconsistent first pass to Terra without anchoring on the bad rows", async () => {
    process.env.OPENAI_API_KEY = "key";
    delete process.env.OPENAI_PDF_ORDER_REPAIR_MODEL;
    const usageSink = vi.fn();
    const inconsistent = {
      ...extracted,
      lines: [{ ...extracted.lines[0], quantity: 1 }],
      totalHt: 20,
    };
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(inconsistent) }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(extracted) }), { status: 200 }));

    await expect(extractPdfOrder(new File(["%PDF-1.7\n"], "order.pdf", { type: "application/pdf" }), fetcher, usageSink)).resolves.toMatchObject({
      orderNumber: "PDF-42",
      lines: [expect.objectContaining({ quantity: 2 })],
      totalHt: 20,
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(usageSink.mock.calls.map((call) => call[0].attempt)).toEqual(["initial", "repair"]);
    const repairBody = JSON.parse(fetcher.mock.calls[1][1].body);
    expect(repairBody).toMatchObject({
      model: DEFAULT_ORDER_REPAIR_MODEL,
      reasoning: { effort: "medium" },
    });
    expect(repairBody.input[0].content[0].text).toContain("sans réutiliser la liste de lignes");
    expect(repairBody.input[0].content[0].text).toContain("total HT recalculé");
    expect(repairBody.input[0].content[0].text).not.toContain('"orderNumber":"PDF-42"');
    expect(usageSink).toHaveBeenCalledWith(expect.objectContaining({
      model: DEFAULT_ORDER_REPAIR_MODEL,
      attempt: "repair",
    }));
  });

  it("honors an explicit stronger repair model override", async () => {
    process.env.OPENAI_API_KEY = "key";
    process.env.OPENAI_PDF_ORDER_REPAIR_MODEL = "gpt-5.6-sol";
    const inconsistent = {
      ...extracted,
      lines: [{ ...extracted.lines[0], quantity: 1 }],
      totalHt: 20,
    };
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(inconsistent) }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(extracted) }), { status: 200 }));

    await extractPdfOrder(new File(["%PDF-1.7\n"], "order.pdf", { type: "application/pdf" }), fetcher);
    const repairBody = JSON.parse(fetcher.mock.calls[1][1].body);
    expect(repairBody).toMatchObject({ model: "gpt-5.6-sol", reasoning: { effort: "medium" } });
  });

  it("blocks a still-incoherent extraction instead of showing a potentially false order", async () => {
    process.env.OPENAI_API_KEY = "key";
    const inconsistent = {
      ...extracted,
      lines: [{ ...extracted.lines[0], quantity: 1 }],
      totalHt: 20,
    };
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(inconsistent) }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(inconsistent) }), { status: 200 }));

    await expect(extractPdfOrder(new File(["%PDF-1.7\n"], "order.pdf", { type: "application/pdf" }), fetcher)).rejects.toMatchObject({
      code: "extraction_failed",
      message: expect.stringContaining("reste incohérente"),
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("falls back to Vercel AI Gateway through OIDC when no OpenAI key is configured", async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPEN_API_PREVIEW_KEY;
    delete process.env.AI_GATEWAY_API_KEY;
    process.env.VERCEL_OIDC_TOKEN = "oidc-token";
    delete process.env.OPENAI_PDF_ORDER_MODEL;
    const usageSink = vi.fn();
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(extracted) }), { status: 200 }));

    await expect(extractPdfOrder(new File(["%PDF-1.7\n"], "order.pdf", { type: "application/pdf" }), fetcher, usageSink)).resolves.toMatchObject({ orderNumber: "PDF-42" });
    expect(fetcher.mock.calls[0][0]).toBe("https://ai-gateway.vercel.sh/v1/responses");
    expect(fetcher.mock.calls[0][1].headers.Authorization).toBe("Bearer oidc-token");
    const body = JSON.parse(fetcher.mock.calls[0][1].body);
    expect(body).toMatchObject({ model: `openai/${DEFAULT_ORDER_EXTRACTION_MODEL}`, reasoning: { effort: "minimal" } });
    expect(usageSink).toHaveBeenCalledWith(expect.objectContaining({ model: `openai/${DEFAULT_ORDER_EXTRACTION_MODEL}` }));
  });

  it("uses the stronger repair model through AI Gateway as well", async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPEN_API_PREVIEW_KEY;
    delete process.env.AI_GATEWAY_API_KEY;
    process.env.VERCEL_OIDC_TOKEN = "oidc-token";
    delete process.env.OPENAI_PDF_ORDER_REPAIR_MODEL;
    const inconsistent = {
      ...extracted,
      lines: [{ ...extracted.lines[0], quantity: 1 }],
      totalHt: 20,
    };
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(inconsistent) }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(extracted) }), { status: 200 }));

    await extractPdfOrder(new File(["%PDF-1.7\n"], "order.pdf", { type: "application/pdf" }), fetcher);
    const repairBody = JSON.parse(fetcher.mock.calls[1][1].body);
    expect(repairBody).toMatchObject({
      model: `openai/${DEFAULT_ORDER_REPAIR_MODEL}`,
      reasoning: { effort: "medium" },
    });
  });

  it("falls back to the extraction model when the stronger Gateway repair model is unavailable", async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPEN_API_PREVIEW_KEY;
    process.env.AI_GATEWAY_API_KEY = "gateway-key";
    delete process.env.VERCEL_OIDC_TOKEN;
    delete process.env.OPENAI_PDF_ORDER_REPAIR_MODEL;
    const inconsistent = {
      ...extracted,
      lines: [{ ...extracted.lines[0], quantity: 1 }],
      totalHt: 20,
    };
    const usageSink = vi.fn();
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(inconsistent) }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        error: { message: "Free tier users do not have access to this model." },
      }), { status: 403 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(extracted) }), { status: 200 }));

    await expect(
      extractPdfOrder(new File(["%PDF-1.7\n"], "order.pdf", { type: "application/pdf" }), fetcher, usageSink),
    ).resolves.toMatchObject({
      orderNumber: "PDF-42",
      lines: [expect.objectContaining({ quantity: 2 })],
      totalHt: 20,
    });

    expect(fetcher).toHaveBeenCalledTimes(3);
    const unavailableRepairBody = JSON.parse(fetcher.mock.calls[1][1].body);
    const fallbackRepairBody = JSON.parse(fetcher.mock.calls[2][1].body);
    expect(unavailableRepairBody.model).toBe(`openai/${DEFAULT_ORDER_REPAIR_MODEL}`);
    expect(fallbackRepairBody).toMatchObject({
      model: `openai/${DEFAULT_ORDER_EXTRACTION_MODEL}`,
      reasoning: { effort: "minimal" },
    });
    expect(usageSink.mock.calls.map((call) => call[0].attempt)).toEqual(["initial", "repair"]);
  });

  it("does not double-count reasoning tokens in the estimated output cost", () => {
    expect(estimateOrderScanCostUsd("gpt-5-mini", {
      input_tokens: 0,
      output_tokens: 1_000,
      output_tokens_details: { reasoning_tokens: 800 },
    })).toBe(0.002);
  });

  it("keeps an explicit model override and applies a safe reasoning floor for GPT-5", async () => {
    process.env.OPENAI_API_KEY = "key";
    process.env.OPENAI_PDF_ORDER_MODEL = "gpt-5";
    const usageSink = vi.fn();
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(extracted) }), { status: 200 }));

    await extractPdfOrder(new File(["%PDF-1.7\n"], "order.pdf", { type: "application/pdf" }), fetcher, usageSink);
    const body = JSON.parse(fetcher.mock.calls[0][1].body);
    expect(body).toMatchObject({ model: "gpt-5", reasoning: { effort: "minimal" } });
    expect(usageSink).toHaveBeenCalledWith(expect.objectContaining({ model: "gpt-5", estimatedCostUsd: null }));
  });

  it("omits unsupported reasoning configuration and unknown pricing for custom model overrides", async () => {
    process.env.OPENAI_API_KEY = "key";
    process.env.OPENAI_PDF_ORDER_MODEL = "custom-model";
    const usageSink = vi.fn();
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({
      output_text: JSON.stringify(extracted),
      usage: { input_tokens: 100, output_tokens: 50, total_tokens: 150 },
    }), { status: 200 }));

    await extractPdfOrder(new File(["%PDF-1.7\n"], "order.pdf", { type: "application/pdf" }), fetcher, usageSink);
    const body = JSON.parse(fetcher.mock.calls[0][1].body);
    expect(body.model).toBe("custom-model");
    expect(body.reasoning).toBeUndefined();
    expect(usageSink).toHaveBeenCalledWith(expect.objectContaining({ estimatedCostUsd: null }));
  });

  it("sends order photos inline as high-detail data URLs", async () => {
    process.env.OPENAI_API_KEY = "key";
    delete process.env.OPENAI_PDF_ORDER_MODEL;
    const usageSink = vi.fn();
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ output_text: JSON.stringify(extracted) }), { status: 200 }));
    await expect(extractPdfOrder(new File([new Uint8Array([255, 216, 255, 224])], "order.jpg", { type: "image/jpeg" }), fetcher, usageSink)).resolves.toMatchObject({ orderNumber: "PDF-42" });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetcher.mock.calls[0][1].body);
    const imageInput = body.input[0].content.find((item: { type: string }) => item.type === "input_image");
    expect(imageInput).toMatchObject({ type: "input_image", detail: "high" });
    expect(imageInput.image_url).toBe(`data:image/jpeg;base64,${Buffer.from([255, 216, 255, 224]).toString("base64")}`);
  });

  it("returns a controlled error when the Responses API is unavailable", async () => {
    process.env.OPENAI_API_KEY = "key";
    const fetcher = vi.fn().mockResolvedValueOnce(new Response("unavailable", { status: 503 }));
    await expect(extractPdfOrder(new File(["%PDF-1.7\n"], "order.pdf", { type: "application/pdf" }), fetcher)).rejects.toBeInstanceOf(PdfOrderImportError);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

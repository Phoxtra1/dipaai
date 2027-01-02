import { describe, expect, it, vi } from "vitest";
import { consumeCloudStream } from "./cloudStream";

function response(chunks: string[]) {
  return new Response(new ReadableStream({ start(controller) {
    chunks.forEach(chunk => controller.enqueue(new TextEncoder().encode(chunk)));
    controller.close();
  } }));
}

describe("Dipa Cloud streaming", () => {
  it("delivers split frames and confirms completion", async () => {
    const onFrame = vi.fn();
    await consumeCloudStream(response(['data: {"choices":[{"delta":{"content":"Hel', 'lo"}}]}\n\ndata: [DONE]']), onFrame);
    expect(onFrame).toHaveBeenCalledWith({ choices: [{ delta: { content: "Hello" } }] });
  });
  it("surfaces terminal model errors rather than reporting success", async () => {
    await expect(consumeCloudStream(response(['data: {"error":{"message":"Usage allowance reached"}}\n\n']), vi.fn())).rejects.toThrow("Usage allowance reached");
  });
  it("rejects a stream that ends without completion", async () => {
    await expect(consumeCloudStream(response(['data: {"choices":[{"delta":{"content":"Partial"}}]}\n\n']), vi.fn())).rejects.toThrow("ended before completion");
  });
  it("does not swallow application callback errors", async () => {
    await expect(consumeCloudStream(response(['data: {}\n\ndata: [DONE]\n\n']), () => { throw new Error("Filtered response"); })).rejects.toThrow("Filtered response");
  });
});
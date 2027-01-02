import { GatewayError } from "npm:@lovable.dev/ai-gateway@0.4.1";

/** Safe explanations; remote messages can contain private prompt text. */
export function gatewayFailure(error: unknown): { status: number; message: string } {
  if (error instanceof GatewayError) {
    if (error.remote?.code === "content_filter") return { status: 422, message: "Dipa cannot provide a response to that request." };
    if (error.httpStatus === 402) return { status: 402, message: "Dipa’s Lovable AI allowance has been reached. The workspace owner needs to add credits." };
    if (error.httpStatus === 429) return { status: 429, message: "Dipa is receiving too many requests. Please try again shortly." };
    if (error.httpStatus === 401 || error.httpStatus === 403) return { status: 503, message: "Dipa’s model connection requires the workspace owner’s attention." };
    if (error.outcome === "unknown") return { status: 502, message: "The model’s result could not be confirmed. Your message is preserved; no automatic retry was sent." };
  }
  return { status: 502, message: "Dipa could not complete this response. Your message is preserved; please try again when ready." };
}
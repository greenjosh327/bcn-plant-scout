import { handleLabelRecovery } from "@/lib/shipping/label-recovery-api";
export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ orderId: string }> }) {
  return handleLabelRecovery(request, (await context.params).orderId, "purchase");
}

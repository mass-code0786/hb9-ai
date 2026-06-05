import { requireOrganization } from "@/lib/auth";
import { errorResponse, parseJson } from "@/lib/api";
import { getVapidPublicKey, savePushSubscription } from "@/lib/push";

type SubscribeBody = {
  subscription?: {
    endpoint?: string;
    keys?: {
      p256dh?: string;
      auth?: string;
    };
  };
};

export async function GET() {
  try {
    await requireOrganization();
    return Response.json({ publicKey: getVapidPublicKey(), mode: getVapidPublicKey() ? "web-push" : "mock" });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const body = await parseJson<SubscribeBody>(request);
    const subscription = await savePushSubscription({
      organizationId,
      userId: session.id,
      subscription: body.subscription,
      userAgent: request.headers.get("user-agent")
    });
    return Response.json({
      ok: true,
      mode: subscription.mock ? "mock" : "web-push",
      subscriptionId: subscription.id
    }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

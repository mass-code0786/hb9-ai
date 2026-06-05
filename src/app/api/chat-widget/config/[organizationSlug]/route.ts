import { corsJson, getActiveWidgetBySlug, optionsResponse } from "@/lib/chat-widget";
import { errorResponse } from "@/lib/api";

export function OPTIONS() {
  return optionsResponse();
}

export async function GET(_request: Request, { params }: { params: Promise<{ organizationSlug: string }> }) {
  try {
    const { organizationSlug } = await params;
    const result = await getActiveWidgetBySlug(organizationSlug);
    if (!result) return corsJson({ error: "Widget not found" }, { status: 404 });
    const { organization, widget } = result;
    return corsJson({
      organization: {
        name: organization.companyName || organization.name,
        slug: organization.slug,
        logoUrl: organization.logoUrl
      },
      widget: {
        id: widget.id,
        name: widget.name,
        welcomeMessage: widget.welcomeMessage,
        brandColor: widget.brandColor,
        position: widget.position,
        captureName: widget.captureName,
        capturePhone: widget.capturePhone,
        captureEmail: widget.captureEmail,
        autoTriggerCall: widget.autoTriggerCall
      }
    });
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set("Access-Control-Allow-Origin", "*");
    return response;
  }
}

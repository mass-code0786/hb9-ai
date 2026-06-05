import net from "net";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import {
  byokMissingMessage,
  getOpenAiKey,
  getSmtpConfig,
  getTwilioConfig,
  getWhatsAppConfig
} from "@/lib/provider-config";

type TestStatus = "connected" | "missing" | "failed";

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const provider = asString(data.provider);
    const status = await testProvider(organizationId, provider);
    const toast = status === "connected"
      ? `${label(provider)} connected`
      : status === "missing"
        ? byokMissingMessage
        : `${label(provider)} connection failed`;
    return responseFor(
      request,
      { provider, status },
      `/dashboard/settings?provider=${encodeURIComponent(provider)}&status=${status}&${status === "connected" ? "toast" : "error"}=${encodeURIComponent(toast)}`
    );
  } catch (error) {
    return errorResponse(error);
  }
}

async function testProvider(organizationId: string, provider: string): Promise<TestStatus> {
  try {
    if (provider === "openai") return await testOpenAi(organizationId);
    if (provider === "twilio") return await testTwilio(organizationId);
    if (provider === "smtp") return await testSmtp(organizationId);
    if (provider === "whatsapp") return await testWhatsApp(organizationId);
    return "failed";
  } catch (error) {
    return error instanceof Error && error.message.includes(byokMissingMessage) ? "missing" : "failed";
  }
}

async function testOpenAi(organizationId: string): Promise<TestStatus> {
  const apiKey = await getOpenAiKey(organizationId);
  if (!apiKey) return "missing";
  const response = await fetch("https://api.openai.com/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` }
  });
  return response.ok ? "connected" : "failed";
}

async function testTwilio(organizationId: string): Promise<TestStatus> {
  const config = await getTwilioConfig(organizationId);
  if (!config.accountSid || !config.authToken || !config.phoneNumber) return "missing";
  const auth = Buffer.from(`${config.accountSid}:${config.authToken}`).toString("base64");
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}.json`, {
    headers: { Authorization: `Basic ${auth}` }
  });
  return response.ok ? "connected" : "failed";
}

async function testWhatsApp(organizationId: string): Promise<TestStatus> {
  const config = await getWhatsAppConfig(organizationId);
  if (!config.accessToken || !config.phoneNumberId) return "missing";
  const response = await fetch(`https://graph.facebook.com/v19.0/${config.phoneNumberId}?fields=id`, {
    headers: { Authorization: `Bearer ${config.accessToken}` }
  });
  return response.ok ? "connected" : "failed";
}

async function testSmtp(organizationId: string): Promise<TestStatus> {
  const config = await getSmtpConfig(organizationId);
  const port = Number(config.port || "0");
  if (!config.host || !port || !config.user || !config.password) return "missing";
  return await canConnect(config.host, port) ? "connected" : "failed";
}

function canConnect(host: string, port: number) {
  return new Promise<boolean>((resolve) => {
    const socket = net.createConnection({ host, port, timeout: 5000 }, () => {
      socket.end();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => resolve(false));
  });
}

function label(provider: string) {
  if (provider === "openai") return "OpenAI";
  if (provider === "twilio") return "Twilio";
  if (provider === "smtp") return "SMTP";
  if (provider === "whatsapp") return "WhatsApp";
  return "Provider";
}

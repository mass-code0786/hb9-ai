import type { AiAgent, VoiceProvider } from "@prisma/client";

export type VoiceOption = {
  id: string;
  name: string;
  provider: VoiceProvider;
};

export function validateVoiceConsent(aiAgent: Pick<AiAgent, "voiceProvider" | "voiceConsentGiven"> & { voiceConsentText?: string | null }) {
  if (aiAgent.voiceProvider !== "mock" && !aiAgent.voiceConsentGiven) {
    throw new Error("Voice consent is required for custom voice providers");
  }
  return true;
}

export async function listVoices(provider: VoiceProvider): Promise<VoiceOption[]> {
  if (provider === "elevenlabs" && process.env.ELEVENLABS_API_KEY) {
    const response = await fetch("https://api.elevenlabs.io/v1/voices", {
      headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY }
    }).catch(() => null);
    if (response?.ok) {
      const data = await response.json() as { voices?: Array<{ voice_id: string; name: string }> };
      return (data.voices || []).map((voice) => ({ id: voice.voice_id, name: voice.name, provider }));
    }
  }

  return [
    { id: "mock-professional", name: "Mock Professional", provider: "mock" },
    { id: "mock-friendly", name: "Mock Friendly", provider: "mock" },
    { id: "mock-calm", name: "Mock Calm", provider: "mock" }
  ];
}

export async function synthesizeSpeech(text: string, aiAgent: AiAgent) {
  validateVoiceConsent(aiAgent);
  if (aiAgent.voiceProvider === "elevenlabs" && process.env.ELEVENLABS_API_KEY && aiAgent.voiceId) {
    const generated = await synthesizeElevenLabs(text, aiAgent).catch(() => null);
    if (generated) return generated;
  }
  return {
    audioUrl: `/api/voice/preview?agentId=${aiAgent.id}&mock=1`,
    provider: "mock" as const,
    text
  };
}

async function synthesizeElevenLabs(text: string, aiAgent: AiAgent) {
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${aiAgent.voiceId}`, {
    method: "POST",
    headers: {
      "xi-api-key": process.env.ELEVENLABS_API_KEY || "",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      voice_settings: {
        stability: aiAgent.voiceStyle === "calm" ? 0.7 : 0.45,
        similarity_boost: 0.75,
        style: aiAgent.voiceStyle === "energetic" ? 0.65 : 0.25,
        use_speaker_boost: true
      }
    })
  });
  if (!response.ok) return null;
  return {
    audioUrl: `/api/voice/preview?agentId=${aiAgent.id}&mock=1`,
    provider: "elevenlabs" as const,
    text
  };
}

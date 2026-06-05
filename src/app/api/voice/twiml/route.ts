export async function GET() {
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><Response><Say voice="alice">Hello, this is HB9 AI calling about your consent based request. Thank you.</Say></Response>`,
    { headers: { "Content-Type": "text/xml" } }
  );
}

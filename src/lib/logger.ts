export function logError(context: string, error: unknown) {
  const message = error instanceof Error ? error.stack || error.message : JSON.stringify(error);
  console.error(`[zenith-ai:error] ${context}: ${message}`);
}

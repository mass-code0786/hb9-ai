export async function safeDashboardLoad<T>(
  load: () => Promise<T>,
  fallback: () => T,
  context = "dashboard.page"
): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (typeof error === "object" && error !== null && "status" in error) {
      const status = Number(error.status);
      if (status === 401 || status === 403) throw error;
    }
    console.error(`[${context}] data load failed`, error);
    return fallback();
  }
}

export async function requestJson<T>(
  path: string,
  fallback: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`/api/${path}`, init).catch(() => {
    throw new Error("Impossible de joindre le serveur. Réessayez plus tard.");
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(
      typeof body?.message === "string" ? body.message : fallback,
    );
  }

  return response.json();
}

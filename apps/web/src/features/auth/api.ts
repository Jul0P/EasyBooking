import type { Login, PublicUser, Registration } from "@easybooking/shared";

async function request(path: string, init?: RequestInit) {
  return fetch(`/api/auth/${path}`, init).catch(() => {
    throw new Error("Impossible de joindre le serveur. Réessayez plus tard.");
  });
}

async function ensureSuccess(response: Response, fallback: string) {
  if (response.ok) return;

  if (response.status < 500) {
    const body = await response.json().catch(() => null);
    if (typeof body?.message === "string") throw new Error(body.message);
  }

  throw new Error(fallback);
}

async function sendCredentials(
  action: "register" | "login",
  values: Registration | Login,
  fallback: string,
): Promise<PublicUser> {
  const response = await request(action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });

  await ensureSuccess(response, fallback);
  return response.json();
}

export function createAccount(values: Registration) {
  return sendCredentials(
    "register",
    values,
    "L’inscription a échoué. Réessayez plus tard.",
  );
}

export function logIn(values: Login) {
  return sendCredentials(
    "login",
    values,
    "La connexion a échoué. Réessayez plus tard.",
  );
}

export async function currentUser(): Promise<PublicUser | null> {
  const response = await request("me");
  if (response.status === 401) return null;

  await ensureSuccess(
    response,
    "Impossible de vérifier la session. Réessayez plus tard.",
  );
  return response.json();
}

export async function logOut() {
  const response = await request("logout", { method: "POST" });
  await ensureSuccess(
    response,
    "La déconnexion a échoué. Réessayez plus tard.",
  );
}

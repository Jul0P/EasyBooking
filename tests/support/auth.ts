import type { Pool } from "pg";
import type request from "supertest";

export const testAppOptions = {
  origin: "http://127.0.0.1:5174",
  sessionSecret: "secret-reserve-aux-tests-automatises-easybooking",
  sessionCookieName: "easybooking.test.sid",
};

export async function connectTestAccount(
  client: ReturnType<typeof request.agent>,
  email: string,
): Promise<number> {
  const credentials = { email, password: "porte fenêtre jardin" };
  await client
    .post("/api/auth/register")
    .set("Origin", testAppOptions.origin)
    .send({ username: "Camille", ...credentials })
    .expect(201);
  const response = await client
    .post("/api/auth/login")
    .set("Origin", testAppOptions.origin)
    .send(credentials)
    .expect(200);
  return response.body.id;
}

export async function removeTestAccount(pool: Pool, email: string) {
  await pool.query(
    "DELETE FROM sessions WHERE sess->>'userId' = (SELECT id::text FROM users WHERE email = $1)",
    [email],
  );
  await pool.query("DELETE FROM users WHERE email = $1", [email]);
}

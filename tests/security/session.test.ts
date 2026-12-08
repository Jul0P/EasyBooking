import { randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../../apps/api/src/app";
import { createPool } from "../../apps/api/src/database/pool";
import { removeTestAccount, testAppOptions } from "../support/auth";

const pool = createPool("test");
const api = request(createApp(pool, testAppOptions));
const credentials = {
  email: `session-${randomUUID()}@example.com`,
  password: "porte fenêtre jardin",
};

beforeAll(async () => {
  await api
    .post("/api/auth/register")
    .set("Origin", testAppOptions.origin)
    .send({ username: "Camille", ...credentials })
    .expect(201);
});

afterAll(async () => {
  try {
    await removeTestAccount(pool, credentials.email);
  } finally {
    await pool.end();
  }
});

async function login() {
  const { headers, body } = await api
    .post("/api/auth/login")
    .set("Origin", testAppOptions.origin)
    .send(credentials)
    .expect(200);

  return { cookie: headers["set-cookie"][0].split(";")[0], userId: body.id };
}

test("ST-03 refuse l’accès au compte sans session", async () => {
  await api.get("/api/auth/me").expect(401);
  await api.get("/api/rooms").expect(401);
  await api.get("/api/rooms/1").expect(401);
  await api.get("/api/rooms/1/availability").expect(401);
  await api
    .post("/api/reservations")
    .set("Origin", testAppOptions.origin)
    .expect(401);
  await api.get("/api/reservations/me").expect(401);
});

test("ST-06 refuse une déconnexion sans origine autorisée et garde la session ouverte", async () => {
  const { cookie } = await login();

  await api.post("/api/auth/logout").set("Cookie", cookie).expect(403);
  await api
    .post("/api/auth/logout")
    .set("Cookie", cookie)
    .set("Origin", "https://other.example")
    .expect(403);
  await api.get("/api/auth/me").set("Cookie", cookie).expect(200);
  await api
    .post("/api/auth/logout")
    .set("Cookie", cookie)
    .set("Origin", testAppOptions.origin)
    .expect(204);
});

test("ST-09 invalide en base et rejette le cookie après la déconnexion", async () => {
  const { cookie, userId } = await login();

  await api
    .post("/api/auth/logout")
    .set("Cookie", cookie)
    .set("Origin", testAppOptions.origin)
    .expect(204);
  await api.get("/api/auth/me").set("Cookie", cookie).expect(401);

  const { rowCount } = await pool.query(
    "SELECT sid FROM sessions WHERE sess->>'userId' = $1",
    [String(userId)],
  );
  expect(rowCount).toBe(0);
});

test("ST-10 limite les tentatives de connexion infructueuses", async () => {
  const freshApi = request(createApp(pool, testAppOptions));
  const invalid = { ...credentials, password: "autre phrase incorrecte" };

  for (let attempt = 0; attempt < 10; attempt += 1) {
    await freshApi
      .post("/api/auth/login")
      .set("Origin", testAppOptions.origin)
      .send(invalid)
      .expect(401, { message: "Adresse e-mail ou mot de passe incorrect." });
  }

  await freshApi
    .post("/api/auth/login")
    .set("Origin", testAppOptions.origin)
    .send(invalid)
    .expect("Retry-After", /\d+/)
    .expect(429);
});

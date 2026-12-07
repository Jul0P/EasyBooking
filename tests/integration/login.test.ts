import { randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../../apps/api/src/app";
import { createPool } from "../../apps/api/src/database/pool";
import { removeTestAccount, testAppOptions } from "../support/auth";

const pool = createPool("test");
const api = request(createApp(pool, testAppOptions));
const credentials = {
  email: `login-${randomUUID()}@example.com`,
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

test("IT-03 connecte le compte avec des identifiants valides", async () => {
  const response = await api
    .post("/api/auth/login")
    .set("Origin", testAppOptions.origin)
    .send({ ...credentials, email: credentials.email.toUpperCase() })
    .expect(200);

  expect(response.body).toEqual({
    id: expect.any(Number),
    username: "Camille",
    email: credentials.email,
  });
  expect(response.headers["set-cookie"]).toEqual([
    expect.stringMatching(/HttpOnly; SameSite=Lax/i),
  ]);
});

test("IT-04 retrouve la session PostgreSQL depuis une autre instance de l’API", async () => {
  const { headers, body } = await api
    .post("/api/auth/login")
    .set("Origin", testAppOptions.origin)
    .send(credentials)
    .expect(200);
  const cookie = headers["set-cookie"][0].split(";")[0];

  const { rows } = await pool.query(
    "SELECT sess FROM sessions WHERE sess->>'userId' = $1",
    [String(body.id)],
  );
  expect(rows).toEqual(
    expect.arrayContaining([
      { sess: expect.objectContaining({ userId: body.id }) },
    ]),
  );

  await request(createApp(pool, testAppOptions))
    .get("/api/auth/me")
    .set("Cookie", cookie)
    .expect(200, body);
});

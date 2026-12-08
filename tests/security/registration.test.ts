import { randomUUID } from "node:crypto";
import { verify } from "@node-rs/argon2";
import request from "supertest";
import { createApp } from "../../apps/api/src/app";
import { createPool } from "../../apps/api/src/database/pool";
import { testAppOptions } from "../support/auth";

const pool = createPool("test");
const api = request(createApp(pool, testAppOptions));
const registration = {
  username: "Camille",
  email: `security-${randomUUID()}@example.com`,
  password: "porte fenêtre jardin",
};
const parameterEmail = `parameters-${randomUUID()}@example.com`;

let responseBody: unknown;

beforeAll(async () => {
  const response = await api
    .post("/api/auth/register")
    .set("Origin", testAppOptions.origin)
    .send(registration)
    .expect(201);
  responseBody = response.body;
});

afterAll(async () => {
  try {
    await pool.query("DELETE FROM users WHERE email = ANY($1)", [
      [registration.email, parameterEmail],
    ]);
  } finally {
    await pool.end();
  }
});

test("ST-01 stocke un hash Argon2id vérifiable", async () => {
  const { rows } = await pool.query<{ password_hash: string }>(
    "SELECT password_hash FROM users WHERE email = $1",
    [registration.email],
  );

  expect(rows[0].password_hash).toMatch(/^\$argon2id\$/);
  await expect(
    verify(rows[0].password_hash, registration.password),
  ).resolves.toBe(true);
});

test("ST-02 limite la réponse aux données publiques du compte", () => {
  expect(responseBody).toEqual({
    id: expect.any(Number),
    username: registration.username,
    email: registration.email,
  });
});

test("ST-04 transmet les données d’inscription comme paramètres SQL", async () => {
  const username = "Camille d'Azur";
  const query = jest.spyOn(pool, "query");

  try {
    await api
      .post("/api/auth/register")
      .set("Origin", testAppOptions.origin)
      .send({ ...registration, username, email: parameterEmail })
      .expect(201);

    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(
        /INSERT INTO users\s*\(username, email, password_hash\)\s*VALUES \(\$1, \$2, \$3\)/,
      ),
      [username, parameterEmail, expect.stringMatching(/^\$argon2id\$/)],
    );
  } finally {
    query.mockRestore();
  }
});

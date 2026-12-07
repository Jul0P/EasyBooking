import { randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../../apps/api/src/app";
import { createPool } from "../../apps/api/src/database/pool";
import { testAppOptions } from "../support/auth";

const pool = createPool("test");
const api = request(createApp(pool, testAppOptions));
const firstEmail = `integration-${randomUUID()}@example.com`;
const duplicateEmail = `integration-${randomUUID()}@example.com`;
const password = "porte fenêtre jardin";

afterAll(async () => {
  try {
    await pool.query("DELETE FROM users WHERE email = ANY($1)", [
      [firstEmail, duplicateEmail],
    ]);
  } finally {
    await pool.end();
  }
});

test("IT-01 crée un compte en base", async () => {
  const response = await api
    .post("/api/auth/register")
    .set("Origin", testAppOptions.origin)
    .send({ username: " Camille ", email: firstEmail.toUpperCase(), password })
    .expect(201);

  const { rows } = await pool.query(
    "SELECT id, username, email FROM users WHERE email = $1",
    [firstEmail],
  );

  expect(rows).toEqual([
    { id: response.body.id, username: "Camille", email: firstEmail },
  ]);
});

test("IT-02 refuse un e-mail déjà utilisé", async () => {
  const account = { username: "Camille", email: duplicateEmail, password };

  await api
    .post("/api/auth/register")
    .set("Origin", testAppOptions.origin)
    .send(account)
    .expect(201);
  const conflict = await api
    .post("/api/auth/register")
    .set("Origin", testAppOptions.origin)
    .send({ ...account, email: duplicateEmail.toUpperCase() })
    .expect(409);

  expect(conflict.body.message).toBe("Cette adresse e-mail est déjà utilisée.");
  const { rowCount } = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [duplicateEmail],
  );
  expect(rowCount).toBe(1);
});

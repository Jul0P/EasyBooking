import { randomUUID } from "node:crypto";
import { bookingDate, type RoomDay } from "@easybooking/shared";
import request from "supertest";
import { createApp } from "../../apps/api/src/app";
import { createPool } from "../../apps/api/src/database/pool";
import { removeTestAccount, testAppOptions } from "../support/auth";
import { insertOccupiedRoom, removeOccupiedRoom } from "../support/rooms";

const pool = createPool("test");
const api = request.agent(createApp(pool, testAppOptions));
const credentials = {
  email: `rooms-${randomUUID()}@example.com`,
  password: "porte fenêtre jardin",
};
const date = bookingDate(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000));

beforeAll(async () => {
  await api
    .post("/api/auth/register")
    .set("Origin", testAppOptions.origin)
    .send({ username: "Camille", ...credentials })
    .expect(201);
  await api
    .post("/api/auth/login")
    .set("Origin", testAppOptions.origin)
    .send(credentials)
    .expect(200);
});

afterAll(async () => {
  try {
    await removeTestAccount(pool, credentials.email);
  } finally {
    await pool.end();
  }
});

test("IT-05 renvoie les chambres, leurs capacités et leur disponibilité par jour", async () => {
  const room = await insertOccupiedRoom(pool, credentials.email, date);

  try {
    const catalog = await api.get("/api/rooms").query({ date }).expect(200);
    expect(catalog.body.date).toBe(date);
    expect(catalog.body.rooms).toEqual(
      expect.arrayContaining([{ ...room, availableSlots: 9 }]),
    );

    await api.get(`/api/rooms/${room.id}`).expect(200, room);
    const { body } = await api
      .get(`/api/rooms/${room.id}/availability`)
      .query({ date })
      .expect(200);
    const day: RoomDay = body;
    expect(day.date).toBe(date);
    expect(day.slots).toHaveLength(10);
    expect(day.slots[2].status).toBe("reserved");
    expect(day.slots[3].status).toBe("available");

    const otherDate = bookingDate(
      new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    );
    const following = await api
      .get(`/api/rooms/${room.id}/availability`)
      .query({ date: otherDate })
      .expect(200);
    expect((following.body as RoomDay).slots[2].status).toBe("available");
    await api.get("/api/rooms").query({ date: "2026-02-31" }).expect(400);
  } finally {
    await removeOccupiedRoom(pool, room.id);
  }
});

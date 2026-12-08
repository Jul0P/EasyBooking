import { randomUUID } from "node:crypto";
import {
  bookingDate,
  type ReservationHistory,
  type Room,
  type RoomDay,
} from "@easybooking/shared";
import request from "supertest";
import { createApp } from "../../apps/api/src/app";
import { createPool } from "../../apps/api/src/database/pool";
import {
  connectTestAccount,
  removeTestAccount,
  testAppOptions,
} from "../support/auth";
import { insertOccupiedRoom, removeOccupiedRoom } from "../support/rooms";

const pool = createPool("test");
const app = createApp(pool, testAppOptions);
const firstClient = request.agent(app);
const secondClient = request.agent(app);
const firstEmail = `history-${randomUUID()}@example.com`;
const secondEmail = `history-${randomUUID()}@example.com`;
const date = bookingDate(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000));

let firstRoom: Room;
let secondRoom: Room;
let secondAccountId: number;

beforeAll(async () => {
  await connectTestAccount(firstClient, firstEmail);
  secondAccountId = await connectTestAccount(secondClient, secondEmail);
  firstRoom = await insertOccupiedRoom(pool, firstEmail, date);
  secondRoom = await insertOccupiedRoom(pool, secondEmail, date);
});

afterAll(async () => {
  try {
    if (firstRoom) await removeOccupiedRoom(pool, firstRoom.id);
    if (secondRoom) await removeOccupiedRoom(pool, secondRoom.id);
    await removeTestAccount(pool, firstEmail);
    await removeTestAccount(pool, secondEmail);
  } finally {
    await pool.end();
  }
});

test("ST-07 limite l’historique à l’utilisateur de la session", async () => {
  const first = await firstClient
    .get("/api/reservations/me")
    .query({ userId: secondAccountId })
    .expect(200);
  const second = await secondClient.get("/api/reservations/me").expect(200);

  expect(
    (first.body as ReservationHistory).upcoming.map(({ roomId }) => roomId),
  ).toEqual([firstRoom.id]);
  expect(
    (second.body as ReservationHistory).upcoming.map(({ roomId }) => roomId),
  ).toEqual([secondRoom.id]);
  expect(first.body.past).toEqual([]);
});

test("ST-08 rattache la confirmation au compte connecté malgré un identifiant tiers", async () => {
  const { body } = await firstClient
    .get(`/api/rooms/${secondRoom.id}/availability`)
    .query({ date })
    .expect(200);
  const { startTime } = (body as RoomDay).slots[3];
  const { body: reservation } = await firstClient
    .post("/api/reservations")
    .set("Origin", testAppOptions.origin)
    .send({ roomId: secondRoom.id, startTime, userId: secondAccountId })
    .expect(201);

  const first = await firstClient.get("/api/reservations/me").expect(200);
  const second = await secondClient.get("/api/reservations/me").expect(200);
  expect((first.body as ReservationHistory).upcoming).toContainEqual(
    expect.objectContaining({ id: reservation.id, startTime }),
  );
  expect((second.body as ReservationHistory).upcoming).not.toContainEqual(
    expect.objectContaining({ id: reservation.id }),
  );
});

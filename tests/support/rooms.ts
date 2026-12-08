import { randomUUID } from "node:crypto";
import { BOOKING_TIME_ZONE } from "@easybooking/shared";
import type { Pool } from "pg";

export async function insertOccupiedRoom(
  pool: Pool,
  email: string,
  date: string,
) {
  const name = `Chambre de test ${randomUUID()}`;
  const { rows } = await pool.query<{ room_id: number }>(
    `WITH account AS (SELECT id FROM users WHERE email = $1),
     room AS (INSERT INTO rooms (name, capacity) SELECT $2, 2 FROM account RETURNING id)
     INSERT INTO reservations (room_id, user_id, start_time)
     SELECT room.id, account.id, ($3::date + time '10:00') AT TIME ZONE $4
     FROM room CROSS JOIN account
     RETURNING room_id`,
    [email, name, date, BOOKING_TIME_ZONE],
  );

  if (!rows[0]) throw new Error("Compte de test introuvable.");
  return { id: rows[0].room_id, name, capacity: 2 };
}

export async function removeOccupiedRoom(pool: Pool, roomId: number) {
  await pool.query("DELETE FROM reservations WHERE room_id = $1", [roomId]);
  await pool.query("DELETE FROM rooms WHERE id = $1", [roomId]);
}

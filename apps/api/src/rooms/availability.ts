import {
  BOOKING_TIME_ZONE,
  CLOSING_HOUR,
  OPENING_HOUR,
  type Room,
  type RoomSlot,
  SLOT_DURATION_MS,
} from "@easybooking/shared";
import type { Pool } from "pg";

type SlotRow = Room & { start: Date; reserved: boolean };

export function slotStatus(
  start: Date,
  reserved: boolean,
  now: Date,
): RoomSlot["status"] {
  if (start <= now) return "past";
  return reserved ? "reserved" : "available";
}

export async function readRoomDays(
  pool: Pool,
  date: string,
  roomId: number | null,
  now: Date,
) {
  const { rows } = await pool.query<SlotRow>(
    `WITH slots AS (
       SELECT ($1::date + make_interval(hours => slot_hour)) AT TIME ZONE $5 AS start
       FROM generate_series($3::integer, $4::integer) AS slot_hour
     )
     SELECT rooms.id, rooms.name, rooms.capacity, slots.start, reservations.id IS NOT NULL AS reserved
     FROM rooms
     CROSS JOIN slots
     LEFT JOIN reservations ON reservations.room_id = rooms.id AND reservations.start_time = slots.start
     WHERE ($2::integer IS NULL OR rooms.id = $2)
     ORDER BY rooms.id, slots.start`,
    [date, roomId, OPENING_HOUR, CLOSING_HOUR - 1, BOOKING_TIME_ZONE],
  );

  const roomDays = new Map<number, { room: Room; slots: RoomSlot[] }>();

  for (const { id, name, capacity, start, reserved } of rows) {
    let day = roomDays.get(id);
    if (!day) {
      day = { room: { id, name, capacity }, slots: [] };
      roomDays.set(id, day);
    }

    day.slots.push({
      startTime: start.toISOString(),
      endTime: new Date(start.getTime() + SLOT_DURATION_MS).toISOString(),
      status: slotStatus(start, reserved, now),
    });
  }

  return [...roomDays.values()];
}

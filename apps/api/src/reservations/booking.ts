import {
  BOOKING_TIME_ZONE,
  CLOSING_HOUR,
  OPENING_HOUR,
  type ReservationRequest,
} from "@easybooking/shared";
import type { Pool } from "pg";

const parisClock = new Intl.DateTimeFormat("fr-FR", {
  timeZone: BOOKING_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export const pastSlotMessage = "Ce créneau est déjà passé.";

export function reservationStartError(start: Date, now: Date) {
  if (start <= now) return pastSlotMessage;

  const { hour, minute, second } = Object.fromEntries(
    parisClock.formatToParts(start).map(({ type, value }) => [type, value]),
  );

  if (Number(hour) < OPENING_HOUR || Number(hour) >= CLOSING_HOUR) {
    return "Choisissez un créneau entre 08 h et 18 h, en heure de Paris.";
  }

  if (minute !== "00" || second !== "00" || start.getMilliseconds() !== 0) {
    return "Le créneau doit commencer à l’heure pile.";
  }

  return null;
}

type BookingAttempt = { id: number | null; future: boolean };

export async function insertReservation(
  pool: Pool,
  userId: number,
  reservation: ReservationRequest,
) {
  const { rows } = await pool.query<BookingAttempt>(
    `WITH candidate AS (
       SELECT id, $3::timestamptz > statement_timestamp() AS future
       FROM rooms WHERE id = $1
     ), booked AS (
       INSERT INTO reservations (room_id, user_id, start_time)
       SELECT id, $2, $3::timestamptz FROM candidate WHERE future
       ON CONFLICT (room_id, start_time) DO NOTHING
       RETURNING id
     )
     SELECT booked.id, candidate.future FROM candidate LEFT JOIN booked ON TRUE`,
    [reservation.roomId, userId, reservation.startTime],
  );

  return rows[0];
}

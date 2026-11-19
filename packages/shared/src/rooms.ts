import { z } from "zod";

export const BOOKING_TIME_ZONE = "Europe/Paris";
export const OPENING_HOUR = 8;
export const CLOSING_HOUR = 18;
export const SLOT_DURATION_MS = 60 * 60 * 1000;

const calendarDate = new Intl.DateTimeFormat("fr-FR", {
  timeZone: BOOKING_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function bookingDate(now = new Date()) {
  const { year, month, day } = Object.fromEntries(
    calendarDate.formatToParts(now).map(({ type, value }) => [type, value]),
  );

  return `${year}-${month}-${day}`;
}

export const bookingDateSchema = z.iso
  .date()
  .refine((value) => !value.startsWith("0000-"));

export type Room = { id: number; name: string; capacity: number };
export type RoomSummary = Room & { availableSlots: number };
export type RoomCatalog = { date: string; rooms: RoomSummary[] };
export type RoomSlot = {
  startTime: string;
  endTime: string;
  status: "available" | "reserved" | "past";
};
export type RoomDay = { date: string; slots: RoomSlot[] };

export const reservationRequestSchema = z.object({
  roomId: z.number().int().min(1).max(2_147_483_647),
  startTime: z.iso.datetime({ precision: 3 }),
});

export type ReservationRequest = z.infer<typeof reservationRequestSchema>;
export type Reservation = ReservationRequest & { id: number };
export type AccountReservation = Reservation & {
  roomName: string;
  endTime: string;
};
export type ReservationHistory = {
  upcoming: AccountReservation[];
  past: AccountReservation[];
};

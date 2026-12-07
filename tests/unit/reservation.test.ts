import { reservationStartError } from "../../apps/api/src/reservations/booking";

const now = new Date("2030-01-15T07:00:00Z");

test("UT-07 refuse un créneau qui a déjà commencé", () => {
  expect(reservationStartError(new Date("2030-01-14T13:00:00Z"), now)).toBe(
    "Ce créneau est déjà passé.",
  );
  expect(reservationStartError(now, now)).toBe("Ce créneau est déjà passé.");
});

test("UT-08 refuse un départ à 18 h et conserve les heures limites en heure de Paris", () => {
  expect(reservationStartError(new Date("2030-01-15T17:00:00Z"), now)).toBe(
    "Choisissez un créneau entre 08 h et 18 h, en heure de Paris.",
  );
  expect(
    reservationStartError(new Date("2030-01-15T16:00:00Z"), now),
  ).toBeNull();
  expect(
    reservationStartError(new Date("2030-07-15T06:00:00Z"), now),
  ).toBeNull();
});

test("UT-09 refuse un créneau non aligné sur l’heure pile", () => {
  const message = "Le créneau doit commencer à l’heure pile.";

  expect(reservationStartError(new Date("2030-01-15T13:30:00Z"), now)).toBe(
    message,
  );
  expect(reservationStartError(new Date("2030-01-15T13:00:00.001Z"), now)).toBe(
    message,
  );
});

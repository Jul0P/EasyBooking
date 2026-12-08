import { slotStatus } from "../../apps/api/src/rooms/availability";

test("UT-10 distingue les créneaux passés, occupés et libres", () => {
  const now = new Date("2026-01-15T08:00:00Z");
  const slots = [
    { start: new Date("2026-01-15T07:00:00Z"), reserved: false },
    { start: new Date("2026-01-15T08:00:00Z"), reserved: false },
    { start: new Date("2026-01-15T09:00:00Z"), reserved: true },
    { start: new Date("2026-01-15T10:00:00Z"), reserved: false },
  ];

  expect(
    slots.map(({ start, reserved }) => slotStatus(start, reserved, now)),
  ).toEqual(["past", "past", "reserved", "available"]);
});

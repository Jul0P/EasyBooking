import { BOOKING_TIME_ZONE } from "@easybooking/shared";

const time = new Intl.DateTimeFormat("fr-FR", {
  timeZone: BOOKING_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const calendarDate = new Intl.DateTimeFormat("fr-FR", {
  timeZone: BOOKING_TIME_ZONE,
  dateStyle: "long",
});

export function formatBookingDate(startTime: string) {
  return calendarDate.format(new Date(startTime));
}

export function formatSlot({
  startTime,
  endTime,
}: {
  startTime: string;
  endTime: string;
}) {
  return `${time.format(new Date(startTime))}–${time.format(new Date(endTime))}`;
}

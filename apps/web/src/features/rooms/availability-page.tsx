import type { Room, RoomSlot } from "@easybooking/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { formatBookingDate, formatSlot } from "../../lib/booking-format";
import { reserveRoom } from "../reservations/api";
import { getRoom, getRoomDay } from "./api";
import { BookingDateInput } from "./booking-date-input";

const slotLabel: Record<RoomSlot["status"], string> = {
  available: "Libre",
  reserved: "Occupé",
  past: "Passé",
};

function SlotGrid({
  slots,
  selectedStart,
  onSelect,
  pending,
}: {
  slots: RoomSlot[];
  selectedStart?: string;
  onSelect: (start: string) => void;
  pending: boolean;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {slots.map((slot) => {
        const available = slot.status === "available";
        const selected = available && selectedStart === slot.startTime;

        return (
          <li key={slot.startTime}>
            <button
              type="button"
              disabled={!available || pending}
              aria-pressed={selected}
              onClick={() => onSelect(slot.startTime)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left text-sm hover:border-indigo-500 focus-visible:outline-2 focus-visible:outline-indigo-700 aria-pressed:border-indigo-700 aria-pressed:bg-indigo-50 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-600"
            >
              <span className="block font-semibold">{formatSlot(slot)}</span>
              <span className="mt-1.5 block">
                {selected ? "Sélectionné" : slotLabel[slot.status]}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

type AvailabilityPageProps = {
  roomId: string;
  date: string;
  onDateChange: (date: string) => void;
};

function RoomSchedule({
  room,
  date,
  slots,
  onDateChange,
}: {
  room: Room;
  date: string;
  slots: RoomSlot[] | undefined;
  onDateChange: AvailabilityPageProps["onDateChange"];
}) {
  const [selectedStart, setSelectedStart] = useState<string>();
  const queryClient = useQueryClient();
  const reservation = useMutation({
    mutationFn: reserveRoom,
    onSuccess: () => setSelectedStart(undefined),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["reservations"] }),
        queryClient.invalidateQueries({ queryKey: ["rooms", date] }),
        queryClient.invalidateQueries({
          queryKey: ["room", String(room.id), "availability", date],
        }),
      ]);
    },
  });

  const selected = slots?.find(
    (slot) => slot.startTime === selectedStart && slot.status === "available",
  );

  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            {room.name}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Capacité de {room.capacity}{" "}
            {room.capacity === 1 ? "personne" : "personnes"}
          </p>
        </div>
        <BookingDateInput
          date={date}
          onChange={(nextDate) => {
            if (nextDate === date) return;
            setSelectedStart(undefined);
            reservation.reset();
            onDateChange(nextDate);
          }}
          disabled={reservation.isPending}
        />
      </div>
      {slots && (
        <SlotGrid
          slots={slots}
          selectedStart={selected?.startTime}
          pending={reservation.isPending}
          onSelect={(start) => {
            reservation.reset();
            setSelectedStart(start);
          }}
        />
      )}
      {selected && (
        <section
          aria-labelledby="reservation-summary"
          className="mt-6 rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 id="reservation-summary" className="font-semibold text-slate-900">
            Récapitulatif de la réservation
          </h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-600">Chambre</dt>
              <dd className="font-medium">{room.name}</dd>
            </div>
            <div>
              <dt className="text-slate-600">Date</dt>
              <dd className="font-medium">
                <time dateTime={date}>
                  {formatBookingDate(selected.startTime)}
                </time>
              </dd>
            </div>
            <div>
              <dt className="text-slate-600">Créneau</dt>
              <dd className="font-medium">{formatSlot(selected)}</dd>
            </div>
          </dl>
          <button
            type="button"
            disabled={reservation.isPending}
            onClick={() =>
              reservation.mutate({
                roomId: room.id,
                startTime: selected.startTime,
              })
            }
            className="mt-4 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:opacity-60"
          >
            {reservation.isPending
              ? "Confirmation en cours…"
              : "Confirmer la réservation"}
          </button>
        </section>
      )}
      {reservation.isSuccess && (
        <p
          role="status"
          className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"
        >
          Réservation confirmée.
        </p>
      )}
      {reservation.error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-900"
        >
          {reservation.error.message}
        </p>
      )}
    </>
  );
}

export function AvailabilityPage({
  roomId,
  date,
  onDateChange,
}: AvailabilityPageProps) {
  const room = useQuery({
    queryKey: ["room", roomId],
    queryFn: () => getRoom(roomId),
  });
  const day = useQuery({
    queryKey: ["room", roomId, "availability", date],
    queryFn: () => getRoomDay(roomId, date),
    enabled: room.isSuccess,
  });
  const error = room.error ?? day.error;

  return (
    <>
      <Link
        to="/chambres"
        search={{ date }}
        className="mb-5 inline-block text-sm font-medium text-indigo-700 underline"
      >
        Toutes les chambres
      </Link>
      {error && (
        <p role="alert" className="text-red-700">
          {error.message}
        </p>
      )}
      {!error && (room.isPending || day.isPending) && (
        <p role="status" className="text-slate-600">
          Chargement des créneaux…
        </p>
      )}
      {room.data && (
        <RoomSchedule
          key={roomId}
          room={room.data}
          date={date}
          slots={day.data?.slots}
          onDateChange={onDateChange}
        />
      )}
    </>
  );
}

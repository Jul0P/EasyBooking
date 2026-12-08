import { bookingDate, bookingDateSchema } from "@easybooking/shared";

export function BookingDateInput({
  date,
  onChange,
  disabled,
}: {
  date: string;
  onChange: (date: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor="booking-date"
        className="block text-sm font-medium text-slate-800"
      >
        Date
      </label>
      <input
        id="booking-date"
        type="date"
        value={date}
        disabled={disabled}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        onChange={(event) => {
          const date = bookingDateSchema.safeParse(
            event.currentTarget.value || bookingDate(),
          );
          if (date.success) onChange(date.data);
        }}
      />
    </div>
  );
}

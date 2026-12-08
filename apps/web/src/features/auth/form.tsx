import type { PropsWithChildren, ReactNode, SubmitEventHandler } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

type AuthFormProps = PropsWithChildren<{
  title: string;
  submitLabel: string;
  pendingLabel: string;
  pending: boolean;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
  footer: ReactNode;
  success?: string;
  error?: string;
}>;

export function AuthForm({
  children,
  title,
  submitLabel,
  pendingLabel,
  pending,
  onSubmit,
  footer,
  success,
  error,
}: AuthFormProps) {
  return (
    <main className="mx-auto w-full max-w-md px-5 py-14">
      <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <h1 className="mb-7 text-2xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        <form className="space-y-5" noValidate onSubmit={onSubmit}>
          {children}
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:opacity-60"
          >
            {pending ? pendingLabel : submitLabel}
          </button>
          {success && (
            <p
              role="status"
              className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"
            >
              {success}
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-900"
            >
              {error}
            </p>
          )}
        </form>
        <p className="mt-5 text-sm text-slate-600">{footer}</p>
      </section>
    </main>
  );
}

type AuthFieldProps = {
  field: UseFormRegisterReturn;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  hint?: string;
  error?: string;
};

export function AuthField({
  field,
  label,
  type,
  autoComplete,
  hint,
  error,
}: AuthFieldProps) {
  const { name } = field;
  const descriptions = [hint && `${name}-hint`, error && `${name}-error`]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-slate-800"
      >
        {label}
      </label>
      <input
        {...field}
        id={name}
        type={type}
        autoComplete={autoComplete}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={descriptions || undefined}
        className="block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100 aria-invalid:border-red-600"
      />
      {hint && (
        <p id={`${name}-hint`} className="text-sm text-slate-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

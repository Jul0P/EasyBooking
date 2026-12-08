import {
  PASSWORD_MIN_LENGTH,
  type Registration,
  registrationSchema,
} from "@easybooking/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { createAccount } from "./api";
import { AuthField, AuthForm } from "./form";

export function RegistrationPage() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Registration>({
    resolver: zodResolver(registrationSchema),
  });
  const registration = useMutation({
    mutationFn: createAccount,
    onSuccess: () => reset(),
  });

  return (
    <AuthForm
      title="Créer un compte"
      submitLabel="S’inscrire"
      pendingLabel="Inscription en cours…"
      pending={registration.isPending}
      onSubmit={handleSubmit((values) => registration.mutate(values))}
      success={registration.isSuccess ? "Votre compte a été créé." : undefined}
      error={registration.error?.message}
      footer={
        <Link to="/connexion" className="font-medium text-indigo-700 underline">
          Se connecter
        </Link>
      }
    >
      <AuthField
        field={register("username")}
        label="Nom d’utilisateur"
        type="text"
        autoComplete="username"
        error={errors.username?.message}
      />
      <AuthField
        field={register("email")}
        label="Adresse e-mail"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
      />
      <AuthField
        field={register("password")}
        label="Mot de passe"
        type="password"
        autoComplete="new-password"
        hint={`Au moins ${PASSWORD_MIN_LENGTH} caractères.`}
        error={errors.password?.message}
      />
    </AuthForm>
  );
}

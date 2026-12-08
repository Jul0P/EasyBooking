import { type Login, loginSchema } from "@easybooking/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { logIn } from "./api";
import { AuthField, AuthForm } from "./form";

export function LoginPage() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Login>({ resolver: zodResolver(loginSchema) });
  const login = useMutation({
    mutationFn: logIn,
    onSuccess: () => navigate({ to: "/chambres", replace: true }),
  });

  return (
    <AuthForm
      title="Se connecter"
      submitLabel="Se connecter"
      pendingLabel="Connexion en cours…"
      pending={login.isPending}
      onSubmit={handleSubmit((values) => login.mutate(values))}
      error={login.error?.message}
      footer={
        <Link
          to="/inscription"
          className="font-medium text-indigo-700 underline"
        >
          Créer un compte
        </Link>
      }
    >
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
        autoComplete="current-password"
        error={errors.password?.message}
      />
    </AuthForm>
  );
}

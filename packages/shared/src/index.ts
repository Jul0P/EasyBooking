import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 15;
export const PASSWORD_MAX_LENGTH = 128;

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Saisissez une adresse e-mail valide."));

export const registrationSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Le nom d’utilisateur est obligatoire.")
    .refine(
      (value) => !value.includes("\0"),
      "Le nom d’utilisateur est invalide.",
    ),
  email: emailSchema,
  password: z.string().superRefine((value, context) => {
    const length = Array.from(value).length;

    if (length < PASSWORD_MIN_LENGTH || length > PASSWORD_MAX_LENGTH) {
      context.addIssue({
        code: "custom",
        message: `Le mot de passe doit contenir entre ${PASSWORD_MIN_LENGTH} et ${PASSWORD_MAX_LENGTH} caractères.`,
      });
    }
  }),
});

export type Registration = z.infer<typeof registrationSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Le mot de passe est obligatoire.")
    .refine(
      (value) => Array.from(value).length <= PASSWORD_MAX_LENGTH,
      `Le mot de passe doit contenir au maximum ${PASSWORD_MAX_LENGTH} caractères.`,
    ),
});

export type Login = z.infer<typeof loginSchema>;

export type PublicUser = {
  id: number;
  username: string;
  email: string;
};

export * from "./rooms";

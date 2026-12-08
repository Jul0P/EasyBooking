import { promisify } from "node:util";
import { loginSchema, registrationSchema } from "@easybooking/shared";
import { type CookieOptions, Router } from "express";
import { rateLimit } from "express-rate-limit";
import type { Pool } from "pg";
import { registerUser } from "./register";
import { authenticateUser, findPublicUser } from "./users";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

export function createAuthRouter(
  pool: Pool,
  cookieName: string,
  cookie: CookieOptions,
) {
  const router = Router();
  const limitLogins = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
      message: "Trop de tentatives de connexion. Réessayez plus tard.",
    },
  });

  router.use((_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });

  router.post("/register", async (request, response) => {
    const result = registrationSchema.safeParse(request.body);

    if (!result.success) {
      response.status(400).json({ message: result.error.issues[0].message });
      return;
    }

    const user = await registerUser(pool, result.data);

    if (!user) {
      response
        .status(409)
        .json({ message: "Cette adresse e-mail est déjà utilisée." });
      return;
    }

    response.status(201).json(user);
  });

  router.post("/login", limitLogins, async (request, response) => {
    const result = loginSchema.safeParse(request.body);

    if (!result.success) {
      response.status(400).json({ message: result.error.issues[0].message });
      return;
    }

    const user = await authenticateUser(pool, result.data);

    if (!user) {
      response
        .status(401)
        .json({ message: "Adresse e-mail ou mot de passe incorrect." });
      return;
    }

    await promisify(request.session.regenerate.bind(request.session))();
    request.session.userId = user.id;
    await promisify(request.session.save.bind(request.session))();

    response.json(user);
  });

  router.get("/me", async (request, response) => {
    const userId = request.session.userId;
    const user =
      userId === undefined ? undefined : await findPublicUser(pool, userId);

    if (!user) {
      response
        .status(401)
        .json({ message: "Connectez-vous pour accéder à EasyBooking." });
      return;
    }

    response.json(user);
  });

  router.post("/logout", async (request, response) => {
    if (request.session.userId !== undefined) {
      await promisify(request.session.destroy.bind(request.session))();
    }

    response.clearCookie(cookieName, cookie).status(204).end();
  });

  return router;
}

import connectPgSimple from "connect-pg-simple";
import express, { type ErrorRequestHandler } from "express";
import session from "express-session";
import type { Pool } from "pg";
import { createAuthRouter } from "./auth/routes";
import { createReservationsRouter } from "./reservations/routes";
import { createRoomsRouter } from "./rooms/routes";

const PostgresStore = connectPgSimple(session);
const readMethods = new Set(["GET", "HEAD", "OPTIONS"]);

type AppOptions = {
  origin: string;
  sessionSecret: string;
  sessionCookieName?: string;
};

export function createApp(pool: Pool, options: AppOptions) {
  const app = express();
  const origin = new URL(options.origin).origin;
  const name = options.sessionCookieName ?? "easybooking.sid";
  const cookie = {
    path: "/",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: origin.startsWith("https:"),
  };

  app.disable("x-powered-by");
  if (cookie.secure) app.set("trust proxy", "loopback");

  app.use("/api", (request, response, next) => {
    if (!readMethods.has(request.method) && request.get("Origin") !== origin) {
      response
        .status(403)
        .json({ message: "Origine de la requête non autorisée." });
      return;
    }

    next();
  });

  app.use(
    "/api",
    express.json(),
    session({
      name,
      secret: options.sessionSecret,
      store: new PostgresStore({
        pool,
        tableName: "sessions",
        pruneSessionInterval:
          process.env.NODE_ENV === "test" ? false : undefined,
      }),
      resave: false,
      saveUninitialized: false,
      cookie,
    }),
  );
  app.use("/api/auth", createAuthRouter(pool, name, cookie));
  app.use("/api/rooms", createRoomsRouter(pool));
  app.use("/api/reservations", createReservationsRouter(pool));

  const handleError: ErrorRequestHandler = (
    error,
    _request,
    response,
    _next,
  ) => {
    if (error instanceof SyntaxError && "body" in error) {
      response
        .status(400)
        .json({ message: "Les données envoyées sont invalides." });
      return;
    }

    response
      .status(500)
      .json({ message: "Une erreur est survenue. Réessayez plus tard." });
  };

  app.use(handleError);

  return app;
}

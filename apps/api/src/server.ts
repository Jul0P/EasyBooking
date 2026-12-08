import { createApp } from "./app";
import { createPool } from "./database/pool";

const environment = process.argv[2] === "test" ? "test" : "dev";
const port = environment === "test" ? 3002 : 3001;
const origin =
  environment === "test"
    ? "http://127.0.0.1:5174"
    : (process.env.APP_ORIGIN ?? "http://127.0.0.1:5173");
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || Buffer.byteLength(sessionSecret) < 32) {
  throw new Error(
    "Configurez SESSION_SECRET dans le fichier .env avec une valeur aléatoire d’au moins 32 octets.",
  );
}

const pool = createPool(environment);

createApp(pool, {
  origin,
  sessionSecret,
  sessionCookieName:
    environment === "test" ? "easybooking.test.sid" : undefined,
}).listen(port, "127.0.0.1", () => {
  console.log(`API EasyBooking à l’adresse http://127.0.0.1:${port}`);
});

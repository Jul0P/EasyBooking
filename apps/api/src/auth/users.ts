import type { Login, PublicUser } from "@easybooking/shared";
import { verify } from "@node-rs/argon2";
import type { Pool } from "pg";

// Effectue le même travail de vérification quand l’adresse ne correspond à aucun compte.
const unknownUserHash =
  "$argon2id$v=19$m=19456,t=2,p=1$kHHpTWOdaVIAYeq+ExD5Dg$6rBSW+j/J9zbFUEAHKRf4eGPEHRQnC7wSjxRAWd/zWU";

export async function authenticateUser(
  pool: Pool,
  credentials: Login,
): Promise<PublicUser | null> {
  const { rows } = await pool.query<PublicUser & { password_hash: string }>(
    "SELECT id, username, email, password_hash FROM users WHERE email = $1",
    [credentials.email],
  );
  const user = rows[0];
  const valid = await verify(
    user?.password_hash ?? unknownUserHash,
    credentials.password,
  );

  if (!user || !valid) return null;

  const { id, username, email } = user;
  return { id, username, email };
}

export async function findPublicUser(pool: Pool, userId: number) {
  const { rows } = await pool.query<PublicUser>(
    "SELECT id, username, email FROM users WHERE id = $1",
    [userId],
  );
  return rows[0];
}

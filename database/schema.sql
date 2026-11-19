BEGIN;

CREATE TABLE users (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username text NOT NULL,
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL
);

CREATE TABLE sessions (
    sid varchar PRIMARY KEY,
    sess json NOT NULL,
    expire timestamp(6) NOT NULL
);

CREATE INDEX sessions_expire_idx ON sessions (expire);

CREATE TABLE rooms (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL UNIQUE,
    capacity integer NOT NULL CHECK (capacity > 0)
);

CREATE TABLE reservations (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id integer NOT NULL REFERENCES users (id),
    room_id integer NOT NULL REFERENCES rooms (id),
    start_time timestamptz NOT NULL,
    UNIQUE (room_id, start_time)
);

INSERT INTO rooms (name, capacity) VALUES
    ('Chambre 01', 2),
    ('Chambre 02', 3),
    ('Chambre 03', 4);

COMMIT;

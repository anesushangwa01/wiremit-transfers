BEGIN;

CREATE TABLE customers (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL
);

CREATE TABLE recipients (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    customer_id INTEGER NOT NULL REFERENCES customers (id),
    UNIQUE (customer_id, id)
);

CREATE TABLE transfers (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id INTEGER NOT NULL,
    recipient_id INTEGER NOT NULL,
    amount NUMERIC(8,2) NOT NULL CHECK (amount BETWEEN 10.00 AND 1000.00),
    fee NUMERIC(8,2) NOT NULL CHECK (fee BETWEEN 2.00 AND 999999.99),
    total NUMERIC(8,2) NOT NULL CHECK (total = amount + fee),
    status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'PAID', 'FAILED', 'CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT transfers_recipient_owner_fkey
        FOREIGN KEY (customer_id, recipient_id)
        REFERENCES recipients (customer_id, id)
);

COMMIT;

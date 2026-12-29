-- Base tables the team's models already use (items, claims, reports).
-- Every statement is IF NOT EXISTS, so it does nothing on a database that already has them.
-- It exists so a brand-new (or test) database can be set up with `npm run migrate`.

CREATE TABLE IF NOT EXISTS items (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(150) NOT NULL,
    category    VARCHAR(100) NOT NULL,
    location    VARCHAR(150) NOT NULL,
    date        DATE NOT NULL,
    status      VARCHAR(20)  NOT NULL DEFAULT 'Open',
    description TEXT,
    image       VARCHAR(500),
    type        VARCHAR(100) DEFAULT 'Item',
    created_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS claims (
    id            SERIAL PRIMARY KEY,
    item_id       INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    claimant      VARCHAR(150) NOT NULL,
    contact_email VARCHAR(150),
    phone         VARCHAR(30),
    claim_reason  TEXT,
    proof_details TEXT,
    claim_date    DATE NOT NULL DEFAULT CURRENT_DATE,
    status        VARCHAR(20) NOT NULL DEFAULT 'Pending'
);

CREATE TABLE IF NOT EXISTS reports (
    id               SERIAL PRIMARY KEY,
    reference_number VARCHAR(50) NOT NULL,
    item_name        VARCHAR(150) NOT NULL,
    report_type      VARCHAR(20) NOT NULL,
    submission_date  TIMESTAMP DEFAULT NOW(),
    status           VARCHAR(20) DEFAULT 'Submitted',
    submitted_by     VARCHAR(150)
);

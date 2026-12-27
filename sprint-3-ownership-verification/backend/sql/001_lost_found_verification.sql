-- Lost/found reports + private ownership verification (additive only).

-- Private details live in their own table so "SELECT * FROM items" in the
-- existing item APIs can never leak contact details or the verification question.
CREATE TABLE IF NOT EXISTS item_private (
    item_id               INTEGER PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
    reporter_name         VARCHAR(100),
    reporter_email        VARCHAR(150),
    reporter_phone        VARCHAR(20),
    stored_at             VARCHAR(100),
    verification_question VARCHAR(150)
);

-- Optional proof photo sent with an ownership claim
ALTER TABLE claims ADD COLUMN IF NOT EXISTS proof_image VARCHAR(500);

CREATE INDEX IF NOT EXISTS idx_items_type   ON items (type);
CREATE INDEX IF NOT EXISTS idx_claims_item  ON claims (item_id);

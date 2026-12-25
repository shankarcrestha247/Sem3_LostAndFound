-- Sprint 5: log of generated reports for the "Recent Downloads" table.
CREATE TABLE IF NOT EXISTS report_downloads (
    id            SERIAL PRIMARY KEY,
    report_type   VARCHAR(20)  NOT NULL,
    report_name   VARCHAR(100) NOT NULL,
    start_date    DATE,
    end_date      DATE,
    status_filter VARCHAR(30),
    row_count     INTEGER NOT NULL DEFAULT 0,
    generated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_report_downloads_generated ON report_downloads (generated_at DESC);

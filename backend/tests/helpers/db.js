// Shared setup for the database tests.
// SAFETY: these tests empty the tables, so they only run against a database whose name ends in _test.
const fs = require("fs");
const os = require("os");
const path = require("path");

process.env.NODE_ENV = "test";
process.env.DB_NAME = process.env.TEST_DB_NAME || "lostfound_test";
if (!/_test$/.test(process.env.DB_NAME)) {
    throw new Error(`Refusing to run: database "${process.env.DB_NAME}" does not end with _test`);
}
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "lf-uploads-"));
process.env.USERS_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "lf-users-")), "users.json");

const pool = require("../../src/config/db");
const app = require("../../src/server");

const SQL_DIR = path.join(__dirname, "..", "..", "sql");

// Creates the tables (all IF NOT EXISTS) and empties them
async function resetDatabase() {
    const { rows } = await pool.query("SELECT current_database() AS name");
    if (!/_test$/.test(rows[0].name)) throw new Error(`Connected to "${rows[0].name}", not a _test database`);

    for (const file of fs.readdirSync(SQL_DIR).filter((f) => f.endsWith(".sql")).sort()) {
        await pool.query(fs.readFileSync(path.join(SQL_DIR, file), "utf8"));
    }
    await pool.query("TRUNCATE item_private, claims, items, reports, report_downloads RESTART IDENTITY CASCADE");
}

function startServer() {
    return new Promise((resolve) => {
        const server = app.listen(0, () => resolve({ server, base: `http://localhost:${server.address().port}` }));
    });
}

async function shutdown(server) {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
    fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
}

module.exports = { pool, resetDatabase, startServer, shutdown };

// Runs every file in backend/sql in order:  npm run migrate
// Safe to run more than once (all statements are IF NOT EXISTS).
const fs = require("fs");
const path = require("path");
const pool = require("../src/config/db");

(async () => {
    const dir = path.join(__dirname, "..", "sql");
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

    for (const file of files) {
        const sql = fs.readFileSync(path.join(dir, file), "utf8");
        const client = await pool.connect();
        try {
            await client.query("BEGIN");
            await client.query(sql);
            await client.query("COMMIT");
            console.log(`Applied ${file}`);
        } catch (error) {
            await client.query("ROLLBACK");
            console.error(`Failed on ${file}:`, error.message);
            process.exitCode = 1;
            break;
        } finally {
            client.release();
        }
    }
    await pool.end();
})();

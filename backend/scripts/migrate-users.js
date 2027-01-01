require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const db = require('../src/config/db');
const pool = db.pool || db;

const sql = fs.readFileSync(path.join(__dirname, '../sql/003_manage_users.sql'), 'utf8');

pool.query(sql)
  .then(() => console.log('Users table is ready'))
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => pool.end());

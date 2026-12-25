// Users are read from and written to backend/data/users.json, the same file the login feature uses
// ({ id, name, email, passwordHash (bcrypt), createdAt }).
const fs = require("fs");
const path = require("path");

const usersFile = () => process.env.USERS_FILE || path.join(__dirname, "..", "..", "data", "users.json");

const readUsers = () => {
    const file = usersFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!fs.existsSync(file)) fs.writeFileSync(file, "[]");
    return JSON.parse(fs.readFileSync(file, "utf8"));
};

// Write to a temp file and rename, so a crash can never leave a half-written users file
const writeUsers = (users) => {
    const file = usersFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const temp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(users, null, 2));
    fs.renameSync(temp, file);
};

module.exports = { readUsers, writeUsers };

// Dev helper (writes the same backend/data/users.json the login feature reads):
//   node backend/scripts/create-user.js you@example.com "Password1!" "Your Name"
const bcrypt = require("bcryptjs");
const { readUsers, writeUsers } = require("../src/models/passwordResetModel");
const { passwordProblem, EMAIL } = require("../src/utils/validators");

const [email, password, name = ""] = process.argv.slice(2);
if (!email || !password) { console.log("Usage: node backend/scripts/create-user.js <email> <password> [name]"); process.exit(1); }
if (!EMAIL.test(email)) { console.log("Invalid email"); process.exit(1); }
const problem = passwordProblem(password);
if (problem) { console.log(problem); process.exit(1); }

const clean = email.trim().toLowerCase();
const users = readUsers().filter((u) => u.email !== clean);
users.push({ id: "U" + Date.now(), name, email: clean, passwordHash: bcrypt.hashSync(password, 10), createdAt: new Date().toISOString() });
writeUsers(users);
console.log(`User ${clean} saved.`);

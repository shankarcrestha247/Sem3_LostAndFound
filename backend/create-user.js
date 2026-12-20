// Dev helper until the register API is connected:
//   node backend/create-user.js you@example.com "Password1!" "Your Name"
const { readUsers, writeUsers } = require('./store');
const { hashPassword } = require('./auth');
const { passwordProblem, validateForgot } = require('./validators');

const [email, password, name = ''] = process.argv.slice(2);
if (!email || !password) { console.log('Usage: node backend/create-user.js <email> <password> [name]'); process.exit(1); }
if (validateForgot({ email }).email) { console.log('Invalid email'); process.exit(1); }
const problem = passwordProblem(password);
if (problem) { console.log(problem); process.exit(1); }

const users = readUsers().filter((u) => u.email !== email.toLowerCase());
users.push({ id: 'US-' + Date.now().toString(36).toUpperCase(), name, email: email.toLowerCase(), ...hashPassword(password), createdAt: new Date().toISOString() });
writeUsers(users);
console.log(`User ${email.toLowerCase()} saved.`);

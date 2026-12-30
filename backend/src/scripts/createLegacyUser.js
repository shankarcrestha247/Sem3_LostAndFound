// Dev helper:
//   node backend/src/scripts/createLegacyUser.js you@example.com "Password1!" "Your Name"
import { readUsers, writeUsers } from '../utils/legacyStore.js';
import { hashPassword } from '../utils/legacyAuth.js';
import { passwordProblem, validateForgot } from '../utils/legacyValidators.js';

const [email, password, name = ''] = process.argv.slice(2);
if (!email || !password) { console.log('Usage: node backend/src/scripts/createLegacyUser.js <email> <password> [name]'); process.exit(1); }
if (validateForgot({ email }).email) { console.log('Invalid email'); process.exit(1); }
const problem = passwordProblem(password);
if (problem) { console.log(problem); process.exit(1); }

const users = readUsers().filter((u) => u.email !== email.toLowerCase());
users.push({ id: 'US-' + Date.now().toString(36).toUpperCase(), name, email: email.toLowerCase(), ...hashPassword(password), createdAt: new Date().toISOString() });
writeUsers(users);
console.log(`User ${email.toLowerCase()} saved.`);

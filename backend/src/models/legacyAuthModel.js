import { fileURLToPath as __lfFileURLToPath } from "node:url";
import { dirname as __lfDirname } from "node:path";
// Database for users: saved in backend/data/users.json
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(__lfDirname(__lfFileURLToPath(import.meta.url)), '..', '..', 'data');
let usersFile = path.join(DATA_DIR, 'users.json');

// Tests use this to save into a temporary file instead of the real one
const useFile = (file) => { usersFile = file; };

const readUsers = () => {
  fs.mkdirSync(path.dirname(usersFile), { recursive: true });
  if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, '[]');
  return JSON.parse(fs.readFileSync(usersFile, 'utf8'));
};

const findByEmail = (email) => readUsers().find((u) => u.email === email);

const createUser = ({ name, email, passwordHash }) => {
  const users = readUsers();
  const user = { id: 'U' + Date.now(), name, email, passwordHash, createdAt: new Date().toISOString() };
  users.push(user);
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  return user;
};

export { useFile, findByEmail, createUser };

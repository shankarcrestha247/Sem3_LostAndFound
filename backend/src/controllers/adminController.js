import { getStats } from "../models/adminModel.js";

export function whoami(req, res) {
  const { id, name, email, role } = req.user;
  res.json({ user: { id, name, email, role } });
}

export async function stats(_req, res) {
  res.json(await getStats());
}

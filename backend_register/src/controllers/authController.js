import bcrypt from "bcryptjs";
import { AppError } from "../utils/AppError.js";
import { validateRegister } from "../utils/validator.js";
import { createUser, findByEmail } from "../models/userModel.js";

export async function register(req, res) {
  const error = validateRegister(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();

  const existing = await findByEmail(email);
  if (existing) {
    throw new AppError("Email already registered", 409);
  }

  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const user = await createUser(name, email, passwordHash);

  res.status(201).json({ message: "Registered successfully", user });
}

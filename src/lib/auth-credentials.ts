import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

// Reglas de seguridad del login con credenciales
const MAX_ATTEMPTS = 5; // intentos fallidos permitidos antes de bloquear
const LOCK_MINUTES = 15; // minutos que dura el bloqueo
const SALT_ROUNDS = 10; // coste del hash bcrypt

/** Error de negocio cuyo mensaje SÍ es seguro mostrar al usuario. */
export class AuthError extends Error {}

type RegisterInput = { name: string; email: string; password: string };

/** Crea un usuario nuevo guardando la contraseña cifrada con bcrypt. */
export async function registerUser({ name, email, password }: RegisterInput) {
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    throw new AuthError("El correo ya está registrado.");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  return prisma.user.create({
    data: { name, email, password: hashedPassword },
  });
}

/**
 * Valida email + contraseña aplicando bloqueo por intentos fallidos.
 * - Devuelve el usuario (sin password) si las credenciales son correctas.
 * - Lanza AuthError con un mensaje claro en cualquier otro caso.
 */
export async function verifyCredentials(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new AuthError("Credenciales inválidas.");
  }

  // ¿La cuenta está bloqueada todavía?
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const minutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    throw new AuthError(`Cuenta bloqueada. Intenta de nuevo en ${minutes} min.`);
  }

  const passwordOk = await bcrypt.compare(password, user.password);

  if (!passwordOk) {
    const attempts = user.failedAttempts + 1;
    const mustLock = attempts >= MAX_ATTEMPTS;

    await prisma.user.update({
      where: { id: user.id },
      data: mustLock
        ? { failedAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60000) }
        : { failedAttempts: attempts },
    });

    if (mustLock) {
      throw new AuthError(`Demasiados intentos fallidos. Cuenta bloqueada por ${LOCK_MINUTES} min.`);
    }
    throw new AuthError(
      `Credenciales inválidas. Intentos restantes: ${MAX_ATTEMPTS - attempts}.`
    );
  }

  // Login correcto → reseteamos el contador si hacía falta
  if (user.failedAttempts > 0 || user.lockedUntil) {
    await prisma.user.update({
      where: { id: user.id },
      data: { failedAttempts: 0, lockedUntil: null },
    });
  }

  return { id: user.id, name: user.name, email: user.email };
}

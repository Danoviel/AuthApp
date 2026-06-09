import { PrismaClient } from "@prisma/client";

// Singleton: en desarrollo Next.js recarga los módulos en cada cambio,
// lo que crearía muchas conexiones. Guardamos la instancia en globalThis.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

import { NextResponse } from "next/server";
import { registerUser, AuthError } from "@/lib/auth-credentials";

export async function POST(req: Request) {
  try {
    const { name, email, password } = await req.json();

    // Validaciones mínimas de entrada
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Todos los campos son obligatorios." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 6 caracteres." },
        { status: 400 }
      );
    }

    const user = await registerUser({ name, email, password });
    return NextResponse.json({ id: user.id, email: user.email }, { status: 201 });
  } catch (error) {
    // Errores de negocio (correo duplicado) → 409 con mensaje claro
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Error en /api/register:", error);
    return NextResponse.json({ error: "Error al registrar el usuario." }, { status: 500 });
  }
}

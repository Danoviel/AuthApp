import { withAuth } from "next-auth/middleware";

// Protege las rutas y, si no hay sesión, redirige a nuestra página /signIn.
export default withAuth({
  pages: { signIn: "/signIn" },
});

export const config = { matcher: ["/dashboard", "/profile"] };

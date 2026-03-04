import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        // TODO: Replace with real DB lookup
        const email = credentials.email as string;
        const password = credentials.password as string;

        // Placeholder — will be wired to packages/db
        const hashedPassword = await bcrypt.hash("placeholder", 10);
        const isValid = await bcrypt.compare(password, hashedPassword);

        if (!isValid) {
          return null;
        }

        return {
          id: "1",
          email,
          name: email.split("@")[0],
        };
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
});

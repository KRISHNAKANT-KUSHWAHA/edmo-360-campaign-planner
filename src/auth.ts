import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { z } from "zod";
import { db } from "./lib/db";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: process.env.AUTH_TRUST_HOST === "true" || !!process.env.AUTH_URL ||
    process.env.VERCEL === "1" || process.env.NODE_ENV === "development",
  session: { strategy: "jwt" },
  pages: { signIn: "/" },
  providers: [Credentials({
    async authorize(input) {
      const parsed = z.object({
        email: z.string().trim().toLowerCase().email(),
        password: z.string().min(1).max(128)
      }).safeParse(input);
      if (!parsed.success) return null;
      const { email, password } = parsed.data;
      const user = await db.user.findUnique({ where: { email } });
      if (!user || !(await compare(password, user.passwordHash))) return null;
      return { id: user.id, email };
    }
  })],
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    }
  }
});

export async function plannerAccess() {
  const id = (await auth())?.user?.id;
  if (!id) return { status: 401 } as const;
  const user = await db.user.findUnique({ where: { id }, select: { id: true, role: true } });
  if (!user) return { status: 401 } as const;
  if (user.role !== "MARKETING") return { status: 403 } as const;
  return { status: 200, user } as const;
}

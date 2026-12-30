import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { z } from "zod";
import { db } from "./lib/db";

// Prevent accidental localhost AUTH_URL from breaking redirects on Vercel.
if (
  process.env.VERCEL === "1" &&
  process.env.AUTH_URL &&
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(process.env.AUTH_URL)
) {
  delete process.env.AUTH_URL;
}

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
    },
    redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      try {
        if (new URL(url).origin === baseUrl) return url;
      } catch {
        // Fall back to baseUrl on invalid URL.
      }
      return baseUrl;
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

import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const db = new PrismaClient();
try {
  const accounts = await Promise.all(["MARKETING", "ADMISSIONS"].map(async role => {
    const password = process.env[role + "_PASSWORD"];
    if (!password || password.length < 12) throw Error("Set both demo passwords (12+ characters)");
    const email = (role === "MARKETING" ? "marketing" : "advisor") + "@example.edu";
    return { role, email, passwordHash: await hash(password, 12) };
  }));
  await db.$transaction(accounts.map(data => db.user.upsert({
    where: { email: data.email }, create: data, update: data
  })));
} finally {
  await db.$disconnect();
}

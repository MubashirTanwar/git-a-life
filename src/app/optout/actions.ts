"use server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { verifyOptoutGist } from "@/lib/github/fetch";
import { validLogin } from "@/lib/wrap";

export type OptoutState = { status: "idle" | "done" | "error"; message?: string; login?: string };

export async function optOut(_prev: OptoutState, form: FormData): Promise<OptoutState> {
  const login = String(form.get("login") ?? "").trim().replace(/^@/, "");
  if (!validLogin(login)) return { status: "error", message: "That doesn’t look like a GitHub username." };
  let v;
  try {
    v = await verifyOptoutGist(login);
  } catch {
    return { status: "error", message: "GitHub didn’t answer. Try again in a minute." };
  }
  if (!v.ok) {
    return {
      status: "error",
      login,
      message: v.reason === "nouser" ? `We couldn’t find @${login} on GitHub.` : `No public gist with that file on @${login} yet. Gists can take a few seconds to show up.`,
    };
  }
  const loginLc = login.toLowerCase();
  await db.insert(schema.optouts).values({ loginLc, githubId: v.githubId, method: "gist" }).onConflictDoNothing();
  await db.delete(schema.wraps).where(eq(schema.wraps.loginLc, loginLc));
  return { status: "done", login };
}

import { createOAuth2Client } from "@/lib/google";
import { connectDB } from "@/lib/db";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";

export async function GET(request) {
  await connectDB();

  const oauth2Client = createOAuth2Client();
  const pluginFlow = new URL(request.url).searchParams.get("returnTo") === "plugins";
  const state = pluginFlow ? randomUUID() : undefined;
  if (pluginFlow) {
    const cookieStore = await cookies();
    cookieStore.set("plugin_oauth_state", state, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", path: "/api/auth/google", maxAge: 600,
    });
  }

  const url = oauth2Client.generateAuthUrl({
    state,
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/userinfo.profile",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
  });

  return Response.redirect(url, 302);
}

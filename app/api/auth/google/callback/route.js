import { createOAuth2Client } from "@/lib/google";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { google } from "googleapis";
import { cookies } from "next/headers";

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const cookieStore = await cookies();
  const savedState = cookieStore.get("plugin_oauth_state")?.value;
    cookieStore.set("plugin_oauth_state", "", { path: "/api/auth/google", maxAge: 0 });
    if (!savedState || params.get("state") !== savedState || params.has("error")) {
      return Response.redirect(new URL("/plugins?error=connection_failed", request.url), 303);
    }
  const code = params.get("code");

  if (!code) {
    return Response.redirect(new URL("/plugins?error=connection_failed", request.url), 303);
  }

  const oauth2Client = createOAuth2Client();

  try {
    // Exchange the authorization code for access and refresh tokens

    const { tokens } = await oauth2Client.getToken(code);

    oauth2Client.setCredentials(tokens);

    // Retrieve the user's profile information from Google

    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const { data: profile } = await oauth2.userinfo.get();

    if (!profile.email) {
      return Response.redirect(new URL("/plugins?error=connection_failed", request.url), 303);
    }

    const userProfile = {
      email: profile.email.trim().toLowerCase(),
      name: profile.name ?? null,
      photoUrl: profile.picture ?? null,
    };

    await connectDB();
    await User.init();

    await User.updateOne(
      { email: userProfile.email },
      { $set: { ...userProfile, token: tokens } },
      { upsert: true, runValidators: true },
    );

      const destination = new URL("/plugins", request.url);
      destination.searchParams.set("connected", userProfile.email);
      return Response.redirect(destination, 303);
  } catch (error) {
    console.error("Google authentication failed:", error.message);
      return Response.redirect(new URL("/plugins?error=connection_failed", request.url), 303);
  }
}

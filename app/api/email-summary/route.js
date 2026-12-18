import { connectDB } from "@/lib/db";
import { fetchEmails } from "@/lib/emails";
import { summarizeEmails } from "@/lib/summarize";
import User from "@/models/User";

export async function POST(request) {
  const headers = { "Cache-Control": "no-store" };

  let body;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body" },
      { status: 400, headers },
    );
  }

  if (typeof body?.email !== "string" || !body.email.trim()) {
    return Response.json(
      { error: "Email is required" },
      { status: 400, headers },
    );
  }

  const email = body.email.trim().toLowerCase();

  try {
    await connectDB();

    const user = await User.findOne({ email }).select("+token").lean();

    if (!user) {
      return Response.json(
        { error: "User not found" },
        { status: 404, headers },
      );
    }

    if (!user.token) {
      return Response.json(
        { error: "Tokens not found" },
        { status: 404, headers },
      );
    }

    const userDetails = {
      name: user.name ?? null,
      email: user.email,
      photoUrl: user.photoUrl ?? null,
    };
    const emails = await fetchEmails(user.token);
    
    if (!emails.length) {
      return Response.json({ user: userDetails, digest: "No new emails.", emails: [] }, { headers });
    }

    const result = await summarizeEmails(emails);
    return Response.json({ ...result, user: userDetails }, { headers });
  } catch (error) {
    console.error("Failed to summarize emails:", error.message);
    return Response.json(
      { error: "Failed to summarize emails" },
      { status: 500, headers },
    );
  }
}

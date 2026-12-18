import { google } from "googleapis";
import { createOAuth2Client } from "./google.js";

function decode(data) {
  return Buffer.from(data, "base64url").toString("utf-8");
}

function getBody(payload) {
  // simple emails: body is directly on payload
  if (payload.body?.data) return decode(payload.body.data);

  // multipart emails: search the parts, prefer text/plain
  let plain = "",
    html = "";
  const walk = (p) => {
    if (p.mimeType === "text/plain" && p.body?.data)
      plain += decode(p.body.data);
    if (p.mimeType === "text/html" && p.body?.data) html += decode(p.body.data);
    (p.parts || []).forEach(walk);
  };
  walk(payload);

  // if there's no plain text, fall back to HTML with tags stripped
  return plain || html.replace(/<[^>]+>/g, " ");
}

function cleanText(text) {
  return (
    text
      // remove <style>/<script> blocks, then all remaining tags
      .replace(/<(style|script)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      // decode common HTML entities
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      // cut the quoted reply chain ("On Mon, X wrote:" and everything after)
      .split(/\n\s*On .{0,200}wrote:/)[0]
      // drop quoted lines starting with ">"
      .split("\n")
      .filter((line) => !line.trim().startsWith(">"))
      .join("\n")
      // cut at common signature/footer markers
      .split(/\n--\s*\n|\nSent from my |\nUnsubscribe/i)[0]
      // remove links and collapse whitespace
      .replace(/https?:\/\/\S+/g, "")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, 3000)
  );
}

export async function fetchEmails(tokens) {
  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials(tokens);
  const gmail = google.gmail({ version: "v1", auth: oauth2Client });

  const after = Math.floor(Date.now() / 1000) - 86400;

  const list = await gmail.users.messages.list({
    userId: "me",
    maxResults: 10,
    // q: `after:${after} from:epaper@keralakaumudi.com is:unread`,
    q: `after:${after} is:unread`,
  });

  return Promise.all(
    (list.data.messages || []).map(async (m) => {
      const msg = await gmail.users.messages.get({
        userId: "me",
        id: m.id,
        format: "full",
      });
      const h = Object.fromEntries(
        msg.data.payload.headers.map((x) => [x.name, x.value]),
      );
      return {
        id: m.id,
        from: h.From,
        subject: h.Subject,
        body: cleanText(getBody(msg.data.payload)),
      };
    }),
  );
}


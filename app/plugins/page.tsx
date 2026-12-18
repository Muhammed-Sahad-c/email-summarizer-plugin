"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import styles from "./plugins.module.css";

type SummaryResult = {
  user: { name: string | null; email: string; photoUrl: string | null };
  digest: string;
  emails: { id: string; from: string; subject: string; summary: string; priority: "high" | "normal" | "low"; actionNeeded: boolean }[];
};

export default function PluginsPage() {
  return <Suspense fallback={<main className={styles.page}>Loading plugin…</main>}><Plugin /></Suspense>;
}

function Plugin() {
  const params = useSearchParams();
  const email = params.get("connected") || "";
  const error = params.get("error") === "connection_failed";
  const [connecting, setConnecting] = useState(false);
  const [usingPlugin, setUsingPlugin] = useState(false);
  const [started, setStarted] = useState(false);
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [pluginError, setPluginError] = useState("");

  async function usePlugin() {
    setStarted(true);
    setUsingPlugin(true);
    setPluginError("");
    setSummary(null);
    setAvatarFailed(false);
    try {
      const response = await fetch("/api/email-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not summarize emails");
      setSummary(result);
    } catch (error) {
      setPluginError(error instanceof Error ? error.message : "Could not summarize emails");
    } finally {
      setUsingPlugin(false);
    }
  }

  return (
    <main className={styles.page}>
      <article className={styles.plugin} aria-label="Gmail plugin">
        {!started && <>
        <div className={styles.header}>
          <div className={styles.icon} aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none">
              <rect x="5" y="10" width="38" height="28" rx="5" fill="white" />
              <path d="m7 14 17 13 17-13" stroke="#168af3" strokeWidth="3" strokeLinejoin="round" />
            </svg>
          </div>
          <div className={styles.identity}>
            <h1 id="plugin-name">Gmail</h1>
            <p>By Google <span aria-hidden="true">·</span> Read and summarize Gmail</p>
            {email && <span className={styles.connected} role="status">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
              Connected
            </span>}
          </div>
          <div className={styles.actions}>
            <details className={styles.menu}>
              <summary aria-label="Plugin information">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" />
                </svg>
              </summary>
              <div className={styles.menuContent}>Permissions: read your Gmail messages and Google profile.</div>
            </details>
            {email ? (
              <button type="button" className={styles.connect} onClick={usePlugin} disabled={usingPlugin}>
                {usingPlugin ? "Loading…" : "Use plugin"}
              </button>
            ) : (
              <a className={styles.connect} href="/api/auth/google?returnTo=plugins" onClick={(event) => {
                if (connecting) event.preventDefault();
                else setConnecting(true);
              }} aria-disabled={connecting}>
                {!connecting && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 4v16M4 12h16" /></svg>}
                {connecting ? "Connecting…" : "Connect"}
              </a>
            )}
          </div>
        </div>
        <p className={styles.description}>Connect your Gmail to read emails and get a summary of your recent messages, with priorities and actions that need your attention.</p>
        {email && <p className={styles.account}>Connected as {email}</p>}
        </>}
        {usingPlugin && <p className={styles.account} role="status">Reading your emails and preparing your digest…</p>}
        {summary && (
          <section className={styles.results} aria-label="Your email digest">
            <div className="min-w-0">
            <div className={styles.userIntro}>
              {summary.user.photoUrl && !avatarFailed ? (
                // Google profile photos are hosted externally and may expire.
                // eslint-disable-next-line @next/next/no-img-element
                <img className={styles.avatar} src={summary.user.photoUrl} alt="" referrerPolicy="no-referrer" onError={() => setAvatarFailed(true)} />
              ) : (
                <span className={styles.avatarFallback} aria-hidden="true">{(summary.user.name || summary.user.email).slice(0, 1).toUpperCase()}</span>
              )}
              <div>
                <h2>Hi, {summary.user.name || summary.user.email} <span role="img" aria-label="waving hand">👋</span></h2>
                <p className={styles.introLabel}>Here’s your latest email digest.</p>
                <p className={styles.userEmail}>{summary.user.email}</p>
              </div>
            </div>
            <p className="border mt-4 text-gray-100 p-4 border-gray-600 rounded-2xl">{summary.digest}</p>
            </div>

            <ul className={`${styles.emailList} min-w-0 `} aria-label="Email updates">
              {summary.emails.map((item) => (
                <li key={item.id} className={`${styles.emailItem} flex items-start justify-between gap-4`}>
                  <div className="min-w-0 flex-1">
                  <div className={styles.emailMeta}>
                    <span className={styles.sender}>{item.from || "Unknown sender"}</span>
                    <span className={`${styles.priority} ${styles[item.priority]}`}>{item.priority} priority</span>
                    {item.actionNeeded && <span className={styles.actionNeeded}>Action needed</span>}
                  </div>
                  <h3>{item.subject || "No subject"}</h3>
                  <p>{item.summary}</p>
                  </div>
                  <a
                    className={styles.gmailLink}
                    href={`https://mail.google.com/mail/u/?authuser=${encodeURIComponent(summary.user.email)}#all/${encodeURIComponent(item.id)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${item.subject || "email"} in Gmail (new tab)`}
                  >
                    Open in Gmail
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M14 4h6v6M20 4 10 14M10 4H4v16h16v-6" /></svg>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {pluginError && <div><p className={styles.error} role="alert">{pluginError}</p><button type="button" className={styles.connect} onClick={usePlugin}>Try again</button></div>}
        {error && <p className={styles.error} role="alert">Couldn’t connect to Google. Please try Connect again.</p>}
      </article>
    </main>
  );
}

/**
 * Plain web pages that Google Play, Apple and anyone else can open without the
 * app: the privacy policy, terms of use, "not medical advice" and how to delete
 * an account. They reuse the app's own wording, so the two never disagree.
 * Run after `vite build` by scripts/build-pages.mjs.
 */
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { COMPANY, CONTACT_EMAIL, Medical, Privacy, Terms } from "../src/components/InfoSheet";

function DeleteAccount() {
  return (
    <>
      <p className="eyebrow">Hatch &amp; Bloom</p>
      <h1>Delete your account</h1>
      <p>
        You can delete your Hatch &amp; Bloom account and everything saved to it at any time. Hatch &amp; Bloom is run by{" "}
        {COMPANY.name}.
      </p>

      <h2>In the app</h2>
      <ol>
        <li>Open Hatch &amp; Bloom and log in.</li>
        <li>On the home page, tap the person icon in the top corner to open <strong>About me</strong>.</li>
        <li>Tap <strong>Account</strong>.</li>
        <li>Scroll down and tap <strong>Delete my account…</strong></li>
        <li>Type <strong>DELETE</strong> to confirm.</li>
      </ol>
      <p>
        You may want to tap <strong>Download my data</strong> on the same page first, to keep a copy.
      </p>

      <h2>If you can't get into the app</h2>
      <p>
        Email <a href={`mailto:${CONTACT_EMAIL}?subject=Delete%20my%20account`}>{CONTACT_EMAIL}</a> from the email address
        you signed up with, with the subject "Delete my account". We'll delete it within 30 days and email you when
        it's done.
      </p>

      <h2>What gets deleted</h2>
      <ul>
        <li>Your account: name, email address and password.</li>
        <li>Everything you've added: treatment details, medication, appointments, results, embryo details, logs, check-ins, notes, recipes and expenses.</li>
        <li>Sharing links with a partner or supporter. Sharing stops straight away.</li>
        <li>Reminder settings, community forum posts, replies and photos, and any feedback you've sent.</li>
      </ul>
      <p>
        It's removed from our database straight away. It may stay in our hosting provider's backups for a short time
        before those are overwritten. If you choose to tell us why you're leaving, those ticked reasons are kept
        without your name, email or anything that identifies you. We don't keep anything else.
      </p>

      <h2 id="some-data">Delete some of your data without deleting your account</h2>
      <p>You don't have to delete your whole account to remove information. In the app you can:</p>
      <ul>
        <li>
          <strong>Delete anything you've added</strong>, such as a medication, appointment, result, log, check-in, note,
          recipe or expense: open it and use its delete option. It's removed from our database straight away.
        </li>
        <li>
          <strong>Delete your forum posts and replies</strong>: open the post or reply and choose delete. Any photo on it
          is deleted too.
        </li>
        <li>
          <strong>Stop sharing</strong> with a partner or supporter, or switch off the sections they can see, from the
          sharing settings. They lose access straight away.
        </li>
        <li>
          <strong>Switch off reminders</strong> in the app, so we stop sending notifications to your phone.
        </li>
      </ul>
      <p>
        Or email <a href={`mailto:${CONTACT_EMAIL}?subject=Delete%20some%20of%20my%20data`}>{CONTACT_EMAIL}</a> from the
        email address you signed up with, telling us what you'd like deleted. We'll delete it within 30 days and email
        you when it's done. As above, deleted information may stay in our hosting provider's backups for a short time
        before those are overwritten.
      </p>
    </>
  );
}

const PAGES: { path: string; title: string; body: ReactNode }[] = [
  { path: "privacy", title: "Privacy policy", body: <Privacy /> },
  { path: "terms", title: "Terms of use", body: <Terms /> },
  { path: "medical", title: "Not medical advice", body: <Medical /> },
  { path: "delete-account", title: "Delete your account", body: <DeleteAccount /> },
];

const CSS = `
  :root { color-scheme: light dark; --bg: #fbf8f2; --text: #4a3f33; --strong: #33291f; --muted: #9f6d47; --link: #6c7150; --line: #e8e0d2; }
  @media (prefers-color-scheme: dark) { :root { --bg: #1f1b16; --text: #ddd3c4; --strong: #f3ecdf; --muted: #d6a57e; --link: #c9cfa5; --line: #3a332a; } }
  body { margin: 0; background: var(--bg); color: var(--text); font-family: "DM Sans", ui-sans-serif, system-ui, -apple-system, sans-serif; }
  main { max-width: 680px; margin: 0 auto; padding: 28px 18px 48px; }
  .eyebrow { margin: 0; color: var(--muted); font-weight: 700; letter-spacing: 0.16em; font-size: 0.72rem; text-transform: uppercase; }
  h1 { margin: 6px 0 10px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 2rem; color: var(--strong); }
  h2 { margin: 26px 0 6px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.25rem; color: var(--strong); }
  p, li { font-size: 1rem; line-height: 1.6; margin: 0 0 8px; }
  ul, ol { margin: 0 0 8px; padding-left: 22px; }
  strong { color: var(--strong); }
  a { color: var(--link); font-weight: 700; }
  nav { margin-top: 36px; padding-top: 16px; border-top: 1px solid var(--line); font-size: 0.9rem; line-height: 1.8; }
  nav a { margin-right: 14px; }
  footer { margin-top: 10px; font-size: 0.82rem; color: var(--text); opacity: 0.8; }
`;

export function renderPages(): { path: string; html: string }[] {
  return PAGES.map(({ path, title, body }) => {
    const nav = PAGES.filter((p) => p.path !== path).map((p) => `<a href="/${p.path}/">${p.title}</a>`).join("");
    const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} – Hatch &amp; Bloom</title>
<link rel="canonical" href="https://www.hatchandbloom.co.uk/${path}/">
<link rel="icon" href="/favicon.ico">
<style>${CSS}</style>
</head>
<body>
<main>
${renderToStaticMarkup(<>{body}</>)}
<nav><a href="/">Open Hatch &amp; Bloom</a>${nav}</nav>
<footer>Hatch &amp; Bloom is run by ${COMPANY.name}, company number ${COMPANY.number}, ${COMPANY.address}. Contact: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></footer>
</main>
</body>
</html>
`;
    return { path, html };
  });
}

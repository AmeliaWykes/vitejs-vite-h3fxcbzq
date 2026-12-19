import { useEffect, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Where people can contact us about their data. */
export const CONTACT_EMAIL = "hello@hatchandbloom.co.uk";
export const POLICY_UPDATED = "19 December 2026";
export const COMPANY = {
  name: "HouseOfTheEmpress Ltd",
  number: "17580697",
  address: "9 Tetbury Road, Manchester, M22 1GW",
  ico: "ZC329928",
};

export type InfoKind = "privacy" | "medical" | "terms";

const TITLES: Record<InfoKind, string> = { privacy: "Privacy policy", medical: "Not medical advice", terms: "Terms of use" };

const STYLES = `
  .info-sheet-backdrop { position: fixed; inset: 0; z-index: 10000; background: rgba(51, 41, 31, 0.45); display: flex; align-items: flex-end; justify-content: center; }
  .info-sheet {
    width: 100%; max-width: 640px; max-height: 94vh; max-height: 94dvh; overflow-y: auto; box-sizing: border-box;
    background: #fbf8f2; border-radius: 28px 28px 0 0; padding: 14px 22px calc(28px + env(safe-area-inset-bottom));
    font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; color: #4a3f33;
  }
  .info-sheet-grab { width: 42px; height: 5px; margin: 0 auto 14px; border-radius: 999px; background: #d8cfbf; }
  .info-sheet-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
  .info-sheet .eyebrow { margin: 0; color: #9f6d47; font-weight: 700; letter-spacing: 0.16em; font-size: 0.72rem; text-transform: uppercase; }
  .info-sheet h1 { margin: 6px 0 4px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.8rem; color: #33291f; }
  .info-sheet h2 { margin: 22px 0 6px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.2rem; color: #33291f; }
  .info-sheet p, .info-sheet li { font-size: 0.94rem; line-height: 1.6; margin: 0 0 8px; }
  .info-sheet ul { margin: 0 0 8px; padding-left: 20px; }
  .info-sheet strong { color: #33291f; }
  .info-sheet a { color: #6c7150; font-weight: 700; }
  .info-sheet-close { flex: 0 0 auto; width: 38px; height: 38px; border-radius: 50%; border: 1px solid rgba(125, 129, 93, 0.25); background: #fffdf9; color: #33291f; font-size: 1rem; cursor: pointer; }
  .info-sheet-note { margin-top: 18px !important; padding: 12px 14px; border-radius: 16px; background: #f3efe5; font-size: 0.88rem !important; }
`;

export function Privacy() {
  return (
    <>
      <p className="eyebrow">Last updated {POLICY_UPDATED}</p>
      <h1>Privacy policy</h1>
      <p>
        Hatch & Bloom helps you keep track of your treatment and share it with a partner, friend or family member if you choose to. This page
        explains, in plain English, what information the app keeps, why, and the choices you have.
      </p>

      <h2>Who we are</h2>
      <p>
        Hatch & Bloom is run by {COMPANY.name}, a company registered in England and Wales (company number {COMPANY.number}),
        registered office {COMPANY.address}. We're responsible for your information (the "data controller"), and we're
        registered with the Information Commissioner's Office (registration number {COMPANY.ico}).
      </p>

      <h2>The short version</h2>
      <ul>
        <li>We only keep what you add, so the app can work and back it up.</li>
        <li>We never sell your information, show adverts or use tracking.</li>
        <li>Anyone you link with only sees the sections you switch on.</li>
        <li>We only send you news and tips emails if you tick the box to ask for them, and you can stop at any time.</li>
        <li>You can download everything or delete your account at any time, from the Account page.</li>
      </ul>

      <h2>What we keep</h2>
      <ul>
        <li><strong>Your account:</strong> your first name, email address and password. Passwords are stored scrambled (hashed), so nobody can read them, including us.</li>
        <li><strong>What you add:</strong> treatment details, medication and doses, appointments, results, embryo details, cycle and symptom logs, mood check-ins, notes, saved recipes and expenses. This is health information.</li>
        <li><strong>Documents and photos:</strong> files you attach to an appointment (photos or PDFs, such as clinic letters or results) and photos of tests you add to your daily log. These are backed up with the rest of your information. Medication photos stay on your phone and aren't uploaded.</li>
        <li><strong>Sharing:</strong> who you're linked with and which sections you share.</li>
        <li><strong>Email choices:</strong> whether you've asked for news and tips emails, and a record of each time you said yes or no (the date and the wording you saw).</li>
        <li><strong>Reminders:</strong> your reminder settings and, if you switch reminders on, a technical address for your phone so notifications can reach it.</li>
        <li><strong>Community forum:</strong> if you join, your nickname, whether you're going through treatment or supporting a partner, what you post, reply, report or block, and any photo you add to a post.</li>
        <li><strong>Feedback:</strong> if you send feedback, what you write, whether you're going through treatment or supporting someone, the app version and whether you use an iPhone, Android or computer. Only the app's team can read it, without your name.</li>
        <li><strong>Reasons for leaving:</strong> if you delete your account, you can choose to tell us why by ticking some reasons. This is optional and saved without your name, email or anything that identifies you, so it stays after your account is deleted.</li>
        <li><strong>Waiting list:</strong> if you join the waiting list on our website, your first name, email address and whether you ticked the optional box for news and tips emails (people who signed up earlier may also have told us whether they're going through treatment or supporting someone, their type of phone and a message). We use this only to email you when the app is ready (and sometimes to invite you to test it early), and delete it after launch. You don't need an account for this, and you can ask us to delete it at any time.</li>
      </ul>

      <h2>Why we keep it</h2>
      <p>
        To run the app for you: saving and backing up your information, keeping your phones in sync, sharing with your
        partner when you choose, sending reminders you switch on, and sending password reset emails.
      </p>
      <p>
        Health information is a special category of personal data under UK law. We keep it because you give your
        explicit consent when you create an account. You can withdraw that consent at any time by deleting your
        account. Your account details are kept so we can provide the app you've asked for.
      </p>
      <p>
        We send news and tips emails only if you've given your consent by ticking the optional box, and you can withdraw it at any time.
      </p>

      <h2>Emails from us</h2>
      <p>
        Some emails come to everyone because they're part of running your account, such as login codes, password resets and important
        changes to the app or this policy.
      </p>
      <p>
        News and tips emails, about new features and ideas that might help, are optional. You'll only get them if you tick the box when you
        sign up or join the waiting list, or switch them on in Account → Emails from us. Each person decides for themselves: if you link with
        someone, their choice doesn't change yours.
      </p>
      <ul>
        <li>We never use your health information, treatment stage or anything you add to the app to decide what emails you get.</li>
        <li>To stop them, use the unsubscribe link in any of these emails, switch them off in Account → Emails from us, or just reply and ask.</li>
        <li>We keep a record of when you said yes or no, so we can show we had your permission. It's deleted with your account.</li>
        <li>
          We also keep a simple record of the emails we send you: which email, when, whether it reached you, and whether you tapped a link
          in it (links pass briefly through our website to note this). It helps us check emails are arriving and not sending too many.
          We don't track whether you open emails. These records are deleted after two years, or with your account.
        </li>
      </ul>

      <h2>Who else handles it</h2>
      <p>We use a small number of trusted services to run the app. They only use your information to provide their service to us:</p>
      <ul>
        <li><strong>Supabase:</strong> stores your account and information, and handles logging in. Servers in Frankfurt, Germany (EU).</li>
        <li><strong>Resend:</strong> sends login and password reset emails, our emails about the waiting list and testing, and news and tips emails if you've asked for them. EU (Ireland).</li>
        <li><strong>ImprovMX and Google (Gmail):</strong> if you email us, your message is passed on by ImprovMX and kept in our Gmail inbox. Google may store it outside the UK, using safeguards approved under UK law.</li>
        <li><strong>Apple and Google:</strong> deliver phone notifications if you switch reminders on. The contents are encrypted on the way.</li>
        <li><strong>Have I Been Pwned:</strong> when you choose a new password, we check it isn't on a list of passwords leaked in other companies' data breaches. Your password never leaves your phone: only the first 5 characters of a scrambled version are sent, which can't be turned back into your password. It also sees your device's internet address.</li>
        <li><strong>GitHub Pages:</strong> hosts the app's files and website, so it sees your device's internet address when the app loads.</li>
        <li><strong>YouTube:</strong> only if you open a video in the Community section.</li>
      </ul>
      <p>The EU has the same level of data protection as the UK, recognised under UK law.</p>

      <h2>People you link with</h2>
      <p>
        If you link with a partner or supporter, they can see and add to the sections you switch on, and leave you notes. They can't
        see anything else, or change your profile and stage. You can change what's shared, or stop sharing, at any time.
      </p>

      <h2>The community forum</h2>
      <p>
        Posts and replies can be read by other forum members, shown with your nickname only, never your name or email.
        Partners' corner is only visible to partners, supporters and the Hatch & Bloom moderators. Moderators can hide posts, and remove people who break the community guidelines. You can delete
        your own posts and replies at any time.
      </p>
      <p>
        <strong>Photos.</strong> You can add one photo to a post. Before it's uploaded, the app shrinks it and removes hidden
        details such as where it was taken. Only you and the moderators can see it until a moderator checks it. Once
        added, other members see it blurred and marked as sensitive, with a warning before it opens. If a moderator
        doesn't add it, the photo is deleted. Deleting your post or your account deletes its photo too.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Until you delete it or delete your account. When you delete your account, everything is removed from our
        database straight away, apart from any reasons for leaving you choose to give, which don't identify you. It may stay in our hosting provider's backups for a short time before those are
        overwritten. Records of reminders already sent are cleared after 3 days.
      </p>

      <h2>Keeping it safe</h2>
      <p>
        Everything travels over encrypted connections. Database rules make sure each person can only reach their own
        information, plus anything a partner has chosen to share with them.
      </p>

      <h2>Your rights</h2>
      <ul>
        <li><strong>See your information:</strong> Account → Download my data.</li>
        <li><strong>Correct it:</strong> edit anything in the app.</li>
        <li><strong>Delete it:</strong> Account → Delete my account.</li>
        <li><strong>Stop news emails:</strong> Account → Emails from us, the unsubscribe link in the email, or reply and ask.</li>
        <li><strong>Take it elsewhere,</strong> object to how we use it, or withdraw your consent.</li>
      </ul>
      <p>
        For anything else, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. If you're unhappy with how we
        handle your information, you can complain to the Information Commissioner's Office:{" "}
        <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noreferrer">ico.org.uk</a> or 0303 123 1113.
      </p>

      <h2>Age</h2>
      <p>Hatch & Bloom is for adults aged 18 and over.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we'll update the date at the top and let you know in the app.</p>
    </>
  );
}

export function Terms() {
  return (
    <>
      <p className="eyebrow">Last updated {POLICY_UPDATED}</p>
      <h1>Terms of use</h1>

      <h2>1. About these terms</h2>
      <p>
        By creating an account, you agree to these terms. Please read them alongside our privacy policy, which explains
        how we look after your information.
      </p>
      <p>
        Hatch & Bloom is run by {COMPANY.name}, a company registered in England and Wales, company number {COMPANY.number},
        registered office {COMPANY.address}. You can contact us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
      <p>
        You must be <strong>18 or over</strong> to use Hatch & Bloom. You confirm this when you create an account.
      </p>

      <h2>2. Not medical advice</h2>
      <p>
        Hatch & Bloom helps you organise your treatment. It is not a medical device, and it does not give medical advice,
        diagnose anything or recommend treatment.
      </p>
      <ul>
        <li>Always follow your clinic's instructions for medication, doses and timings, even if the app shows something different.</li>
        <li>Reminders are a helpful backup, not a guarantee. A phone can be on silent, offline or in a Focus mode, so don't rely on them alone.</li>
        <li>Articles, guides, recipes and forum posts are general information, not advice for your situation. Forum posts are written by other members, not by health professionals.</li>
        <li>If you're worried, contact your clinic or call NHS 111. In an emergency, call 999.</li>
      </ul>

      <h2>3. Your account</h2>
      <ul>
        <li>Each account is for one person. Please don't share your login, even with someone you're close to. Link your accounts instead.</li>
        <li>Keep your password safe. If you think someone else knows it, change it from the Account page.</li>
        <li>You're responsible for what's added to your account. Please keep it accurate.</li>
      </ul>

      <h2>4. Sharing with a partner or supporter</h2>
      <p>
        You can link your account with a partner or supporter. You approve each request, and you choose which sections
        they can see.
      </p>
      <ul>
        <li>The person you link with can view and add to the sections you share. They can't change your profile or treatment stage.</li>
        <li>You can change what's shared, or stop sharing, at any time.</li>
        <li>Only link with someone you trust. Anything you share may be seen by them.</li>
      </ul>

      <h2>5. The community forum</h2>
      <p>The forum is a place for support. When you join, you agree to the community guidelines. In particular, you must not:</p>
      <ul>
        <li>
          <strong>sell, swap, give away or ask to buy medicines</strong> (including leftover fertility medicines),{" "}
          <strong>eggs, sperm, embryos or surrogacy</strong>;
        </li>
        <li>post anything unkind, threatening, hateful or sexually explicit;</li>
        <li>post photos showing faces, nudity, or paperwork with names or hospital numbers;</li>
        <li>share other people's personal details, or your own contact details to arrange private deals;</li>
        <li>post adverts, spam or requests for money;</li>
        <li>give medical instructions as if you were a professional, or pretend to be someone you're not.</li>
      </ul>
      <p>
        <strong>How we moderate.</strong> Posts that look like buying or selling are hidden automatically and checked by a
        moderator. Anything reported by three people is hidden until a moderator looks. Moderators can hide posts and
        replies, and remove members from the forum.{" "}
        <strong>
          Accounts that buy, sell or swap medicines, eggs, sperm, embryos or surrogacy will be removed from the community.
        </strong>{" "}
        Where something may be illegal or puts someone at risk, we may report it to the relevant authorities.
      </p>
      <p>
        <strong>Your posts.</strong> You own what you write. By posting, you let us show it to other forum members in the
        app. You can delete your posts and replies at any time.
      </p>
      <p>
        <strong>If you're struggling,</strong> the forum is not a crisis service. Call Samaritans on 116 123, Fertility
        Network UK on 01424 732 361, or 999 in an emergency.
      </p>

      <h2>6. Your information</h2>
      <p>
        Our privacy policy explains what we keep and why. You can download everything from Account → Download my data,
        and delete your account at any time from Account → Delete my account. We never sell your information or show
        adverts. We only send news and tips emails if you ask for them, and you can stop at any time.
      </p>

      <h2>7. The legal bits</h2>
      <p>
        <strong>Keeping the app running.</strong> We work hard to keep Hatch & Bloom available and your information safe,
        but we can't promise it will always work without interruption. Sometimes we'll need to update it or fix problems.
      </p>
      <p>
        <strong>Changes to these terms.</strong> If we change these terms, we'll update the date and let you know in the
        app. If you don't agree with the changes, you can delete your account.
      </p>
      <p>
        <strong>Ending your account.</strong> You can delete your account at any time. We may suspend or close an account
        that seriously or repeatedly breaks these terms, and we'll tell you why unless the law or safety stops us.
      </p>
      <p>
        <strong>Our responsibility to you.</strong> Nothing in these terms limits our responsibility for death or personal
        injury caused by our negligence, for fraud, or anything else that can't be limited under UK law. Your rights
        under consumer law are not affected. We're not responsible for decisions about your treatment, which should
        always be made with your clinic, or for missed doses or appointments if a reminder doesn't arrive.
      </p>
      <p>
        <strong>Law.</strong> These terms are governed by the law of England and Wales. If you live in Scotland or
        Northern Ireland, you can also bring a claim in your local courts.
      </p>
      <p>
        <strong>Contact.</strong> <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
    </>
  );
}

export function Medical() {
  return (
    <>
      <p className="eyebrow">Please read</p>
      <h1>Not medical advice</h1>
      <p>
        Hatch & Bloom is here to help you organise your treatment and feel a little more supported. It isn't a medical
        device, and it doesn't give medical advice, diagnose anything or recommend treatment.
      </p>
      <h2>Your clinic comes first</h2>
      <ul>
        <li>Always follow your clinic's instructions for medication, doses and timings, even if the app shows something different.</li>
        <li>Reminders are a helpful backup, not a guarantee. A phone can be on silent, offline or in a Focus mode, so don't rely on them alone.</li>
        <li>Photos of test lines can't tell you a result. Use your clinic's blood test.</li>
        <li>Articles, guides and recipes are general information, not advice for your situation.</li>
      </ul>
      <h2>If you're worried</h2>
      <ul>
        <li>Contact your clinic, using their out-of-hours number if they've given you one.</li>
        <li>For urgent advice, call <strong>NHS 111</strong>.</li>
        <li>In an emergency, for example severe tummy pain or swelling, or difficulty breathing, call <strong>999</strong>.</li>
      </ul>
    </>
  );
}

export function InfoSheet({ kind, onClose }: { kind: InfoKind; onClose: () => void }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return createPortal(
    <div className="info-sheet-backdrop" onClick={onClose}>
      <style>{STYLES}</style>
      <div
        className="info-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={TITLES[kind]}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="info-sheet-grab" />
        <div className="info-sheet-top">
          <div style={{ flex: 1 }}>{kind === "privacy" ? <Privacy /> : kind === "terms" ? <Terms /> : <Medical />}</div>
          <button type="button" className="info-sheet-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Small "Terms of use · Privacy policy · Not medical advice" links. */
export function InfoLinks({ onOpen, style }: { onOpen: (kind: InfoKind) => void; style?: CSSProperties }) {
  const link = (kind: InfoKind, label: ReactNode) => (
    <button
      type="button"
      onClick={() => onOpen(kind)}
      style={{ border: "none", background: "none", padding: 4, font: "inherit", fontWeight: 700, color: "#6c7150", cursor: "pointer" }}
    >
      {label}
    </button>
  );
  return (
    <p style={{ margin: 0, textAlign: "center", fontSize: "0.82rem", color: "#776a5a", ...style }}>
      {link("terms", "Terms of use")} · {link("privacy", "Privacy policy")} · {link("medical", "Not medical advice")}
    </p>
  );
}

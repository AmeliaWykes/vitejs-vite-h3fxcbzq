import { Icon } from "./Icon";

/**
 * A one-off welcome for people who joined with the tester code.
 * Shown once, before the welcome tour. Earlier accounts never see it.
 */
const STYLES = `
  .tw { position: fixed; inset: 0; z-index: 9100; overflow-y: auto; background: #f3efe5;
    font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; color: #4a3f33; }
  .tw-inner { min-height: 100%; box-sizing: border-box; max-width: 440px; margin: 0 auto; display: flex; flex-direction: column; justify-content: center;
    padding: calc(28px + env(safe-area-inset-top)) 22px calc(24px + env(safe-area-inset-bottom)); }
  .tw-logo { width: 64px; height: 64px; border-radius: 18px; margin-bottom: 20px; display: block; }
  .tw-kicker { margin: 0 0 6px; font-size: 0.78rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #a65d68; }
  .tw h1 { margin: 0 0 10px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 2rem; line-height: 1.15; color: #33291f; }
  .tw-lead { margin: 0 0 18px; font-size: 1rem; line-height: 1.6; color: #766858; }
  .tw-list { list-style: none; margin: 0 0 18px; padding: 0; display: grid; gap: 10px; }
  .tw-list li { display: flex; gap: 12px; align-items: flex-start; padding: 10px 14px; border-radius: 18px; background: #fffdf9;
    border: 1px solid rgba(125, 129, 93, 0.14); font-size: 0.9rem; line-height: 1.45; color: #33291f; }
  .tw-list li > span:first-child { flex: 0 0 auto; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; background: #eef0e3; color: #4f5536; }
  .tw-feedback { margin: 0 0 22px; padding: 14px 16px; border-radius: 18px; background: #eef0e3; font-size: 0.93rem; line-height: 1.55; color: #33291f; }
  .tw-feedback strong { color: #4f5536; }
  .tw-go { min-height: 52px; width: 100%; border: none; border-radius: 999px; background: #33291f; color: #fbf8f2; font: inherit; font-size: 1rem; font-weight: 700; cursor: pointer; }
  .tw-thanks { margin: 14px 0 0; text-align: center; font-size: 0.88rem; color: #776a5a; }
`;

const POINTS: { icon: string; text: string }[] = [
  { icon: "sparkle", text: "This is an early version, so you might spot the odd bug or something that doesn't quite make sense yet. That's exactly what we need to hear about." },
  { icon: "leaf", text: "Use it the way you normally would. There's no right or wrong way." },
  { icon: "people", text: "Have a partner, friend or family member supporting you? You can invite them from Account, and they won't need a code." },
  { icon: "lock", text: "Your information is private to you and anyone you choose to share it with." },
];

export default function TesterWelcome({ onDone }: { onDone: () => void }) {
  return (
    <div className="tw" role="dialog" aria-modal="true" aria-labelledby="tw-title">
      <style>{STYLES}</style>
      <div className="tw-inner">
        <img className="tw-logo" src={`${import.meta.env.BASE_URL}app-icon.svg`} alt="" />
        <p className="tw-kicker">Tester</p>
        <h1 id="tw-title">Welcome to Hatch &amp; Bloom</h1>
        <p className="tw-lead">Thank you for being one of our very first testers. It means a lot.</p>
        <ul className="tw-list">
          {POINTS.map((p) => (
            <li key={p.icon}>
              <span aria-hidden="true"><Icon name={p.icon} size={17} /></span>
              <span>{p.text}</span>
            </li>
          ))}
        </ul>
        <p className="tw-feedback">
          <strong>Tell us what you think.</strong> Tap <strong>Send feedback</strong> in Account at any time: what you love, what's
          confusing, or what's missing. Big or small, it all helps.
        </p>
        <button type="button" className="tw-go" onClick={onDone}>
          Let's begin
        </button>
        <p className="tw-thanks">Thank you for helping Hatch &amp; Bloom grow.</p>
      </div>
    </div>
  );
}

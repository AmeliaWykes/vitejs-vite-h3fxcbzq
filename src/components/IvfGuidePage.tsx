import type { CSSProperties } from "react";

type IvfGuidePageProps = {
  onBack: () => void;
};

export default function IvfGuidePage({ onBack }: IvfGuidePageProps) {
  return (
    <div style={pageStyle}>
      <button onClick={onBack} style={backButtonStyle}>
        ← Back to Community
      </button>

      <h1 style={titleStyle}>IVF & ICSI, Explained Simply</h1>
      <p style={subtitleStyle}>
        A gentle, jargon-free guide to understanding your treatment from start to finish.
      </p>

      <div style={sectionStyle}>
        <h2 style={stepTitleStyle}>1. Stimulation</h2>
        <p style={textStyle}>
          You take hormone medication (usually injections) for about 8–14 days.
          This encourages your ovaries to grow multiple eggs instead of the
          usual one per cycle.
        </p>
      </div>

      <div style={sectionStyle}>
        <h2 style={stepTitleStyle}>2. Trigger Shot</h2>
        <p style={textStyle}>
          Once your eggs are ready, you take a "trigger" injection. This is
          precisely timed — it tells your eggs to finish maturing about 36
          hours before they're collected.
        </p>
      </div>

      <div style={sectionStyle}>
        <h2 style={stepTitleStyle}>3. Egg Collection</h2>
        <p style={textStyle}>
          A short procedure (usually under light sedation) where a doctor
          collects the mature eggs from your ovaries using a thin needle
          guided by ultrasound.
        </p>
      </div>

      <div style={sectionStyle}>
        <h2 style={stepTitleStyle}>4. Fertilization — IVF vs ICSI</h2>
        <p style={textStyle}>
          <strong>IVF:</strong> Eggs and sperm are placed together in a dish
          and left to fertilize naturally.
          <br />
          <br />
          <strong>ICSI:</strong> A single sperm is injected directly into each
          egg. This is often used when there are sperm quality or count
          concerns.
        </p>
      </div>

      <div style={sectionStyle}>
        <h2 style={stepTitleStyle}>5. Embryo Development</h2>
        <p style={textStyle}>
          Fertilized eggs are monitored in the lab for 3–6 days as they grow
          into embryos. Not all eggs will fertilize, and not all embryos will
          keep developing — this is a normal part of the process.
        </p>
      </div>

      <div style={sectionStyle}>
        <h2 style={stepTitleStyle}>6. Embryo Transfer</h2>
        <p style={textStyle}>
          A healthy embryo is placed into your uterus using a thin, soft
          catheter. This is usually quick and doesn't require sedation.
        </p>
      </div>

      <div style={sectionStyle}>
        <h2 style={stepTitleStyle}>7. The Two-Week Wait</h2>
        <p style={textStyle}>
          The hardest part for many people! You wait about 10–14 days to see
          if the embryo has implanted, before taking a pregnancy test.
        </p>
      </div>

      <div style={sectionStyle}>
        <h2 style={stepTitleStyle}>8. Pregnancy Test</h2>
        <p style={textStyle}>
          A blood test (usually done at the clinic) confirms whether the
          cycle has resulted in a pregnancy. Whatever the result, be gentle
          with yourself — you've been through so much. 💛
        </p>
      </div>
    </div>
  );
}

const pageStyle: CSSProperties = {
  background: "linear-gradient(to bottom, #fdfaf4, #eef2e6)",
  minHeight: "100vh",
  padding: "24px 20px 100px",
};

const backButtonStyle: CSSProperties = {
  background: "none",
  border: "none",
  color: "#7a8c6f",
  fontSize: "15px",
  fontWeight: 600,
  marginBottom: "20px",
  cursor: "pointer",
  padding: 0,
};

const titleStyle: CSSProperties = {
  fontSize: "24px",
  fontWeight: 700,
  color: "#3f4a3a",
  marginBottom: "8px",
};

const subtitleStyle: CSSProperties = {
  fontSize: "15px",
  color: "#6b7260",
  marginBottom: "28px",
  lineHeight: 1.5,
};

const sectionStyle: CSSProperties = {
  backgroundColor: "#fdfbf6",
  borderRadius: "18px",
  padding: "18px 20px",
  marginBottom: "16px",
};

const stepTitleStyle: CSSProperties = {
  fontSize: "17px",
  fontWeight: 700,
  color: "#4a5a42",
  marginBottom: "8px",
};

const textStyle: CSSProperties = {
  fontSize: "14.5px",
  color: "#555f4e",
  lineHeight: 1.6,
};
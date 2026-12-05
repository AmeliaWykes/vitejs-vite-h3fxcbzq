import { Icon } from "./Icon";
const AFFIRMATIONS = [
  "You are allowed to hope and protect your heart at the same time.",
  "You don't have to feel okay every moment to be doing this right.",
  "Rest is not giving up — it's part of getting through.",
  "Whatever today brings, you are still worthy of gentleness.",
  "You've already done so much. Right now, you just have to breathe.",
  "It's okay to not know how you feel. You're allowed to feel it all.",
  "This wait is hard. You are not handling it wrong.",
  "You are more than this two-week wait.",
  "Small comforts count. Let yourself have them.",
  "However this goes, you showed up with love.",
];

function getDayOfYear(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export default function DailyAffirmation() {
  const index = getDayOfYear() % AFFIRMATIONS.length;
  const affirmation = AFFIRMATIONS[index];

  return (
    <div
      style={{
        background: "#F0DCD3",
        borderRadius: "16px",
        padding: "22px 20px",
        margin: "20px 0",
        textAlign: "center",
        boxShadow: "0 4px 14px rgba(168, 71, 90, 0.12)",
      }}
    >
      <div style={{ color: "#D4A857", fontSize: "1.1rem", marginBottom: "8px" }}>
        <Icon name="sparkle" size={18} />
      </div>
      <p
        style={{
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontStyle: "italic",
          color: "#A8475A",
          fontSize: "1.05rem",
          lineHeight: 1.6,
          margin: 0,
        }}
      >
        {affirmation}
      </p>
    </div>
  );
}

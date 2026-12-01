import React from 'react';

const AFFIRMATIONS: string[] = [
  "One step at a time. You're doing great.",
  "It's okay to rest today.",
  "You are allowed to feel however you feel.",
  "This journey is yours, at your own pace.",
  "You are not alone in this.",
  "Small steps still count as progress.",
  "Be gentle with yourself today.",
  "Your feelings are valid, whatever they are.",
  "You are stronger than you know.",
  "Today, just focus on today.",
  "It's okay to ask for help.",
  "You are doing the best you can, and that is enough.",
  "Hope can live alongside hard days.",
  "You deserve patience and kindness, especially from yourself.",
  "Every day you keep going is an act of courage.",
];

function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff =
    date.getTime() -
    start.getTime() +
    (start.getTimezoneOffset() - date.getTimezoneOffset()) * 60 * 1000;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

const HomeAffirmation: React.FC = () => {
  const index = getDayOfYear(new Date()) % AFFIRMATIONS.length;
  const message = AFFIRMATIONS[index];

  return (
    <div className="affirmation-card">
      <span className="affirmation-icon" aria-hidden="true">🌿</span>
      <p className="affirmation-text">{message}</p>
      <style>{`
        .affirmation-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px 18px;
          margin-bottom: 20px;
          background: #f3eddf;
          border: 1px solid #e3d9c6;
          border-radius: 14px;
        }
        .affirmation-icon { font-size: 22px; flex-shrink: 0; }
        .affirmation-text {
          margin: 0;
          font-family: "DM Serif Text", serif;
          font-size: 15px;
          font-style: italic;
          line-height: 1.5;
          color: #4a5c43;
        }
      `}</style>
    </div>
  );
};

export default HomeAffirmation;
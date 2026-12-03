const STEPS: { label: string; stages: string[] }[] = [
  { label: "Prep", stages: ["Preparing"] },
  { label: "Stims", stages: ["Stimulation"] },
  { label: "Collection", stages: ["Egg collection"] },
  { label: "Embryos", stages: ["Fertilisation"] },
  { label: "Transfer", stages: ["Fresh embryo transfer", "Frozen embryo transfer"] },
  { label: "Wait", stages: ["Two-week wait"] },
];

/** The name shown for each saved stage, matching the dots above (saved values stay the same). */
const STAGE_LABELS: Record<string, string> = {
  Preparing: "Prep",
  Stimulation: "Stims (stimulation)",
  "Egg collection": "Collection",
  Fertilisation: "Embryos (fertilisation)",
  "Fresh embryo transfer": "Transfer (fresh)",
  "Frozen embryo transfer": "Transfer (frozen)",
  "Two-week wait": "Wait (two-week wait)",
  Recovery: "Recovery (after a cycle)",
};

export function stageLabel(stage: string): string {
  return STAGE_LABELS[stage] ?? stage;
}

/** A small row of dots showing where the current stage sits in the whole IVF journey. */
export default function JourneyMap({ stage }: { stage: string }) {
  const current = STEPS.findIndex((s) => s.stages.includes(stage));
  if (current === -1) return null;

  return (
    <div
      role="img"
      aria-label={`Step ${current + 1} of ${STEPS.length}: ${stage}`}
      style={{ position: "relative", marginTop: 18, padding: "0 4px" }}
    >
      {/* track */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 7,
          left: `calc(${100 / (STEPS.length * 2)}% + 4px)`,
          right: `calc(${100 / (STEPS.length * 2)}% + 4px)`,
          height: 2,
          borderRadius: 2,
          background: "rgba(125,129,93,0.18)",
        }}
      >
        <div
          style={{
            width: `${(current / (STEPS.length - 1)) * 100}%`,
            height: "100%",
            borderRadius: 2,
            background: "#7d815d",
          }}
        />
      </div>

      <ol aria-hidden="true" style={{ position: "relative", display: "flex", listStyle: "none", margin: 0, padding: 0 }}>
        {STEPS.map((step, i) => {
          const done = i < current;
          const isCurrent = i === current;
          const size = isCurrent ? 16 : 10;
          return (
            <li key={step.label} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", minWidth: 0 }}>
              <span style={{ height: 16, display: "flex", alignItems: "center" }}>
                <span
                  style={{
                    width: size,
                    height: size,
                    borderRadius: "50%",
                    boxSizing: "border-box",
                    background: done || isCurrent ? "#7d815d" : "#fffdf9",
                    border: done || isCurrent ? "none" : "2px solid #c9cdb0",
                    boxShadow: isCurrent ? "0 0 0 4px rgba(125,129,93,0.18)" : "none",
                  }}
                />
              </span>
              <span
                style={{
                  marginTop: 7,
                  fontSize: 10.5,
                  fontWeight: isCurrent ? 800 : 600,
                  color: isCurrent ? "#33291f" : done ? "#6c7150" : "#a09382",
                  whiteSpace: "nowrap",
                }}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

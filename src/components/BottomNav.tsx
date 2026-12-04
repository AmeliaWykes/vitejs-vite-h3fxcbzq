import type { CSSProperties, ReactNode } from "react";

export type Page =
  | "home"
  | "about"
  | "medication"
  | "calendar"
  | "appointments"
  | "community"
  | "ivf-guide"
  | "injection-tips"
  | "two-week-wait"
  | "family-friends"
  | "talking-together"
  | "iui-guide"
  | "clinic-questions"
  | "recipes"
  | "sharing"
  | "account"
  | "notifications"
  | "summary"
  | "time-off"
  | "forum";

interface BottomNavProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

interface NavItem {
  id: Page;
  label: string;
  disabled?: boolean;
  icon: ReactNode;
}

const iconStyle: CSSProperties = {
  width: "22px",
  height: "22px",
  display: "block",
};

const navItems: NavItem[] = [
  {
    id: "home",
    label: "Home",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={iconStyle}
        aria-hidden="true"
      >
        <path d="M3 10.8 12 3l9 7.8" />
        <path d="M5.5 9.5V21h13V9.5" />
        <path d="M9.5 21v-6h5v6" />
      </svg>
    ),
  },
  {
   
    id: "medication",
    label: "Medication",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={iconStyle}
        aria-hidden="true"
      >
        <path d="M8.2 4.5a4 4 0 0 1 5.6 0l5.7 5.7a4 4 0 0 1-5.7 5.6l-5.6-5.6a4 4 0 0 1 0-5.7Z" />
        <path d="m10.8 12.8 5.7-5.7" />
      </svg>
    ),
  },
  {
    id: "appointments",
    label: "Appointments",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={iconStyle}
        aria-hidden="true"
      >
        <rect x="3.5" y="5.5" width="17" height="15" rx="2" />
        <path d="M8 3v5M16 3v5M3.5 10h17" />
      </svg>
    ),
  },
  {
    id: "calendar",
    label: "Calendar",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={iconStyle}
        aria-hidden="true"
      >
        <rect x="3.5" y="5.5" width="17" height="15" rx="2" />
        <path d="M8 3v5M16 3v5M3.5 10h17" />
        <path d="M7.5 14h.01M11.5 14h.01M15.5 14h.01" />
      </svg>
    ),
  },
  {
   
    id: "community",
    label: "Community",
    disabled: false,
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={iconStyle}
        aria-hidden="true"
      >
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="10" r="2.3" />
        <path d="M3.5 20c.4-4.2 2.3-6.3 5.5-6.3s5.1 2.1 5.5 6.3" />
        <path d="M14.5 15.2c.7-.5 1.5-.7 2.5-.7 2.4 0 3.8 1.6 4.1 4.7" />
      </svg>
    ),
  },
];

export default function BottomNav({
  currentPage,
  onNavigate,
}: BottomNavProps) {
  return (
    <nav style={styles.wrapper} aria-label="Main navigation">
      <div style={styles.navigation}>
        {navItems.map((item) => {
          const isActive = currentPage === item.id;
          const isDisabled = Boolean(item.disabled);

          return (
            <button
              key={item.id}
              type="button"
              disabled={isDisabled}
              aria-current={isActive ? "page" : undefined}
              aria-label={
                isDisabled
                  ? `${item.label}, coming soon`
                  : `Open ${item.label}`
              }
              onClick={() => {
                if (!isDisabled) {
                  onNavigate(item.id);
                }
              }}
              style={{
                ...styles.button,
                color: isActive ? "#33291f" : "#766858",
                opacity: isDisabled ? 0.48 : 1,
                cursor: isDisabled ? "not-allowed" : "pointer",
              }}
            >
              <span
                style={{
                  ...styles.iconHolder,
                  backgroundColor: isActive
                    ? "#dfe1d2"
                    : "transparent",
                  transform: isActive ? "translateY(-1px)" : "none",
                }}
              >
                {item.icon}
              </span>

              <span style={styles.label}>{item.label}</span>

              {isDisabled && <span style={styles.soon}>Soon</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

const styles: Record<string, CSSProperties> = {
  wrapper: {
    position: "fixed",
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1000,
    display: "flex",
    justifyContent: "center",
    padding: "0 8px calc(8px + env(safe-area-inset-bottom))",
    backgroundColor: "#f3efe5",
    boxShadow: "0 -1px 0 rgba(98, 61, 32, 0.08)",
    pointerEvents: "none",
  },

  navigation: {
    width: "100%",
    maxWidth: "660px",
    minHeight: "78px",
    display: "grid",
    gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
    alignItems: "stretch",
    overflow: "hidden",
    border: "1px solid rgba(98, 61, 32, 0.16)",
    borderRadius: "23px",
    backgroundColor: "rgba(243, 239, 229, 0.97)",
    boxShadow: "0 12px 35px rgba(68, 55, 37, 0.18)",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    pointerEvents: "auto",
  },

  button: {
    position: "relative",
    minWidth: 0,
    minHeight: "78px",
    margin: 0,
    padding: "8px 0 7px",
    border: 0,
    outline: 0,
    appearance: "none",
    background: "transparent",
    fontFamily: '"DM Sans", system-ui, sans-serif',
    WebkitTapHighlightColor: "transparent",
    touchAction: "manipulation",
  },

  iconHolder: {
    width: "39px",
    height: "32px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 4px",
    borderRadius: "999px",
    transition:
      "background-color 160ms ease, transform 160ms ease",
  },

  label: {
    display: "block",
    minHeight: "12px",
    overflow: "hidden",
    fontSize: "clamp(9.5px, 2.75vw, 10.5px)",
    fontWeight: 800,
    letterSpacing: "-0.015em",
    lineHeight: 1.15,
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },

  soon: {
    display: "block",
    marginTop: "3px",
    color: "#9f6d47",
    fontSize: "7.5px",
    fontWeight: 900,
    lineHeight: 1,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
};
import { BackIcon } from "./PageBack";
import { useEffect, useState, type CSSProperties } from "react";
import { recipes, type Recipe } from "../data/recipes";

/**
 * A shopping list built from recipes. Ingredients are grouped by where you'd find them in a UK supermarket.
 * Shared on both phones like the partner jobs (once migration 016 is applied), and can be sent as text.
 */

export const SHOPPING_KEY = "ivf-shopping-list";
const CHANGED = "ivf-shopping-list-changed";

export interface ShoppingItem {
  id: string;
  text: string;
  recipeId?: string;
  done: boolean;
}

export function readShopping(): ShoppingItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(SHOPPING_KEY) || "[]");
    return Array.isArray(v) ? v.filter((i) => i && typeof i.text === "string") : [];
  } catch {
    return [];
  }
}

function writeShopping(items: ShoppingItem[]) {
  try {
    localStorage.setItem(SHOPPING_KEY, JSON.stringify(items));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Keeps a component in step with the stored list. */
export function useShoppingList(): [ShoppingItem[], (next: ShoppingItem[]) => void] {
  const [items, setItems] = useState<ShoppingItem[]>(readShopping);
  useEffect(() => {
    const sync = () => setItems(readShopping());
    window.addEventListener(CHANGED, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("ivf-sync-changed", sync);
    return () => {
      window.removeEventListener(CHANGED, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("ivf-sync-changed", sync);
    };
  }, []);
  const save = (next: ShoppingItem[]) => {
    setItems(next);
    writeShopping(next);
  };
  return [items, save];
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function addRecipeToList(items: ShoppingItem[], recipe: Recipe): ShoppingItem[] {
  const without = items.filter((i) => i.recipeId !== recipe.id);
  return [...without, ...recipe.ingredients.map((text) => ({ id: newId(), text, recipeId: recipe.id, done: false }))];
}

export function removeRecipeFromList(items: ShoppingItem[], recipeId: string): ShoppingItem[] {
  return items.filter((i) => i.recipeId !== recipeId);
}

type Aisle = "Fruit & veg" | "Meat & fish" | "Dairy & eggs" | "Bread" | "Cupboard" | "Other";
const AISLES: Aisle[] = ["Fruit & veg", "Meat & fish", "Dairy & eggs", "Bread", "Cupboard", "Other"];

const RULES: [Aisle, RegExp][] = [
  ["Cupboard", /\b(tins?|tinned|stock|oil|paste|sauce|flour|cornflour|sugar|honey|syrup|ground|dried|cumin|paprika|turmeric|cinnamon|spice|oats|porridge|granola|noodles|pasta|spaghetti|rice|quinoa|lentils?|chickpeas|beans|seeds|nuts|walnuts?|almonds?|peanut butter|cocoa|chocolate|breadcrumbs|baking|vanilla|salt|raisins|dates|oatcakes|vinegar|curry)\b/i],
  ["Meat & fish", /\b(chicken|turkey|beef|lamb|pork|mince|salmon|cod|fish|prawns?|bones|mackerel|sardines|tuna)\b/i],
  ["Dairy & eggs", /\b(milk|yoghurt|yogurt|cheese|cheddar|feta|halloumi|mozzarella|parmesan|butter|eggs?|cream|hummus)\b/i],
  ["Bread", /\b(bread|pittas?|wraps?|tortillas?|flatbreads?|toast|sourdough|bagels?|muffins)\b/i],
  ["Fruit & veg", /\b(onions?|garlic|peppers?|tomato(es)?|spinach|kale|bananas?|berries|blueberries|raspberries|strawberries|apples?|lemons?|limes?|cucumber|carrots?|celery|courgettes?|potato(es)?|broccoli|avocados?|ginger|parsley|coriander|mint|basil|herbs|chives|leaves|salad|lettuce|rocket|mushrooms?|squash|sweetcorn|grapes|oranges?|pears?|peas|beetroot|cauliflower|leeks?|kiwis?|mangoe?s?|cherries|watercress)\b/i],
];

export function aisleFor(text: string): Aisle {
  // "Salt and pepper" is seasoning, not a vegetable.
  if (/salt and pepper|black pepper|tomato pur|chilli flakes/i.test(text)) return "Cupboard";
  if (/edamame/i.test(text)) return "Fruit & veg";
  for (const [aisle, re] of RULES) if (re.test(text)) return aisle;
  return "Other";
}

const C = {
  heading: "#33291f",
  body: "#4a3f33",
  muted: "#766858",
  sage: "#7d815d",
  border: "rgba(125,129,93,0.16)",
};
const DISPLAY = "'DM Serif Text', Georgia, serif";
const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";

const card: CSSProperties = {
  background: "rgba(255,255,255,0.75)",
  border: `1px solid ${C.border}`,
  borderRadius: 24,
  padding: "18px 18px",
  marginBottom: 14,
  boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
};

const smallButton: CSSProperties = {
  padding: "10px 14px",
  minHeight: 42,
  borderRadius: 999,
  border: `1px solid ${C.border}`,
  background: "rgba(255,255,255,0.85)",
  color: C.heading,
  fontFamily: SANS,
  fontSize: "0.88rem",
  fontWeight: 700,
  cursor: "pointer",
};

export function listAsText(items: ShoppingItem[]): string {
  const left = items.filter((i) => !i.done);
  const lines = ["Shopping list"];
  for (const aisle of AISLES) {
    const group = left.filter((i) => aisleFor(i.text) === aisle);
    if (!group.length) continue;
    lines.push("", aisle);
    for (const i of group) lines.push(`• ${i.text}`);
  }
  return lines.join("\n");
}

export default function ShoppingList({ backButton, onBack, onOpenRecipe }: { backButton: CSSProperties; onBack: () => void; onOpenRecipe: (id: string) => void }) {
  const [items, save] = useShoppingList();
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const recipeIds = [...new Set(items.map((i) => i.recipeId).filter((x): x is string => Boolean(x)))];
  const fromRecipes = recipeIds.map((id) => recipes.find((r) => r.id === id)).filter((r): r is Recipe => Boolean(r));
  const leftCount = items.filter((i) => !i.done).length;
  const doneCount = items.length - leftCount;

  const flash = (m: string) => {
    setMessage(m);
    window.setTimeout(() => setMessage(""), 3500);
  };

  const toggle = (id: string) => save(items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
  const remove = (id: string) => save(items.filter((i) => i.id !== id));
  const addOwn = () => {
    const text = draft.trim();
    if (!text) return;
    save([...items, { id: newId(), text, done: false }]);
    setDraft("");
  };

  const share = async () => {
    const text = listAsText(items);
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      flash("Copied. Paste it into a message to send it.");
    } catch {
      flash("Couldn't copy the list on this phone.");
    }
  };

  return (
    <>
      <button type="button" onClick={onBack} className="article-back" style={{ ...backButton, marginBottom: 22 }}>
        <BackIcon label="Recipes" />
      </button>
      <h1 style={{ fontFamily: DISPLAY, fontSize: "2rem", lineHeight: 1.15, fontWeight: 600, margin: "0 0 6px", color: C.heading }}>Shopping list</h1>
      <p style={{ fontSize: "0.98rem", color: C.muted, margin: "0 0 18px", lineHeight: 1.6 }}>
        {items.length
          ? `${leftCount} ${leftCount === 1 ? "thing" : "things"} to get${doneCount ? `, ${doneCount} ticked off` : ""}. Grouped by where you'll find them in the shop.`
          : "Open any recipe and tap “Add to shopping list”. Everything you need will appear here, grouped by aisle."}
      </p>

      {fromRecipes.length > 0 && (
        <section style={card}>
          <h2 style={{ margin: "0 0 10px", fontFamily: DISPLAY, fontSize: "1.1rem", fontWeight: 600, color: C.heading }}>For these recipes</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {fromRecipes.map((r) => (
              <span key={r.id} style={{ display: "inline-flex", alignItems: "center", borderRadius: 999, background: "#eceee0", color: "#4f5a35", fontSize: "0.85rem", fontWeight: 700 }}>
                <button type="button" onClick={() => onOpenRecipe(r.id)} style={{ border: "none", background: "none", padding: "8px 4px 8px 12px", font: "inherit", color: "inherit", cursor: "pointer" }}>
                  {r.title}
                </button>
                <button
                  type="button"
                  onClick={() => save(removeRecipeFromList(items, r.id))}
                  aria-label={`Remove ${r.title} from the list`}
                  style={{ border: "none", background: "none", padding: "8px 12px 8px 6px", font: "inherit", color: "#7b8261", cursor: "pointer" }}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      <section style={card}>
        <label htmlFor="shopping-own" style={{ display: "block", margin: "0 0 8px", fontWeight: 700, fontSize: "0.92rem", color: C.heading }}>
          Add something else
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addOwn();
          }}
          style={{ display: "flex", gap: 8 }}
        >
          <input
            id="shopping-own"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. Teabags"
            style={{ flex: 1, minWidth: 0, minHeight: 44, padding: "0 14px", borderRadius: 14, border: `1px solid rgba(125,129,93,0.3)`, background: "#fffdf9", fontFamily: SANS, fontSize: 16, color: C.heading }}
          />
          <button type="submit" disabled={!draft.trim()} style={{ ...smallButton, background: draft.trim() ? "#33291f" : "#d9d3c7", color: "#fbf8f2", border: "none" }}>
            Add
          </button>
        </form>
      </section>

      {AISLES.map((aisle) => {
        const group = items.filter((i) => aisleFor(i.text) === aisle).sort((a, b) => Number(a.done) - Number(b.done));
        if (!group.length) return null;
        return (
          <section key={aisle} style={card}>
            <h2 style={{ margin: "0 0 4px", fontFamily: DISPLAY, fontSize: "1.15rem", fontWeight: 600, color: C.heading }}>{aisle}</h2>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {group.map((item, idx) => {
                const recipe = item.recipeId ? recipes.find((r) => r.id === item.recipeId) : undefined;
                return (
                  <li key={item.id} style={{ display: "flex", alignItems: "center", borderTop: idx ? `1px solid ${C.border}` : "none" }}>
                    <button
                      type="button"
                      onClick={() => toggle(item.id)}
                      aria-pressed={item.done}
                      style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0, padding: "11px 0", border: "none", background: "none", textAlign: "left", cursor: "pointer", fontFamily: SANS }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          flex: "0 0 22px",
                          height: 22,
                          borderRadius: 7,
                          border: `2px solid ${item.done ? C.sage : "#c9c3b4"}`,
                          background: item.done ? C.sage : "transparent",
                          display: "grid",
                          placeItems: "center",
                          color: "#fff",
                          fontSize: "0.75rem",
                        }}
                      >
                        {item.done ? "✓" : ""}
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <span style={{ display: "block", fontSize: "0.97rem", lineHeight: 1.45, color: item.done ? C.muted : C.body, textDecoration: item.done ? "line-through" : "none" }}>
                          {item.text}
                        </span>
                        {recipe && <span style={{ display: "block", fontSize: "0.78rem", color: C.muted }}>{recipe.title}</span>}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      aria-label={`Remove ${item.text}`}
                      style={{ flex: "0 0 auto", width: 40, height: 40, border: "none", background: "none", color: "#a59a8a", fontSize: "1rem", cursor: "pointer" }}
                    >
                      ✕
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {items.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
          <button type="button" onClick={share} style={{ ...smallButton, background: "#33291f", color: "#fbf8f2", border: "none" }}>
            Share or copy the list
          </button>
          {doneCount > 0 && (
            <button type="button" onClick={() => save(items.filter((i) => !i.done))} style={smallButton}>
              Clear ticked items
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (confirmClear) {
                save([]);
                setConfirmClear(false);
              } else {
                setConfirmClear(true);
                window.setTimeout(() => setConfirmClear(false), 4000);
              }
            }}
            style={{ ...smallButton, color: confirmClear ? "#9a3f4f" : C.heading }}
          >
            {confirmClear ? "Tap again to clear everything" : "Clear the whole list"}
          </button>
        </div>
      )}
      {message && (
        <p role="status" style={{ margin: "12px 0 0", fontSize: "0.88rem", color: C.sage, fontWeight: 700 }}>
          {message}
        </p>
      )}
    </>
  );
}

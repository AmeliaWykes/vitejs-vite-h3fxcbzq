/**
 * Phones: give small buttons and links an invisible, larger tap area (at least ~44px),
 * without changing how anything looks. Runs whenever the page changes.
 */
const MIN = 40;

function enlarge() {
  const els = document.querySelectorAll<HTMLElement>("button, a[href], [role='button'], [role='tab']");
  for (const el of els) {
    if (el.dataset.tapChecked === "1" && el.classList.contains("tap-pad")) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.height >= MIN && r.width >= MIN) {
      el.classList.remove("tap-pad");
      continue;
    }
    const cs = getComputedStyle(el);
    if (cs.position !== "static" && cs.position !== "relative") continue;
    el.style.setProperty("--tap-y", `${Math.max(0, Math.ceil((MIN + 4 - r.height) / 2))}px`);
    el.style.setProperty("--tap-x", `${Math.max(0, Math.ceil((MIN - r.width) / 2))}px`);
    el.classList.add("tap-pad");
    el.dataset.tapChecked = "1";
  }
}

export function startTapTargets() {
  if (!window.matchMedia("(pointer: coarse)").matches) return;
  let queued = false;
  const run = () => {
    if (queued) return;
    queued = true;
    window.setTimeout(() => {
      queued = false;
      enlarge();
    }, 150);
  };
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("resize", run);
  run();
}

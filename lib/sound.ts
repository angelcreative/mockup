import { play, setEnabled, setVolume, unlock, type PlayOptions } from "@anaarsonist/ruido";

type Cue = "tap" | "type" | "select" | "toggle" | "open" | "close" | "success" | "warning" | "error" | "notify";

const KEY = "mockup-sound";

// Interface sounds stay off until someone turns them on; ruido starts enabled.
setEnabled(false);
setVolume(0.6);

/** The saved choice, off when nothing is saved or storage is blocked. */
export function readSoundPreference() {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

/** Turns sound on or off and remembers it. Called from the click that turns it on, so audio can start. */
export function applySound(on: boolean) {
  setEnabled(on);
  if (on) void unlock();
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage can be blocked */
  }
}

/** Plays a cue; silent while sound is off. */
export function cue(name: Cue, options?: PlayOptions) {
  play(name, options);
}

const TYPING = "input:not([type=range]):not([type=checkbox]):not([type=radio]), textarea";

/**
 * One listener for the whole interface instead of a sound on every control: what a control is
 * decides how it sounds. A switch toggles, an option or segmented button selects, a button
 * that opens or closes a panel opens or closes, and every other button taps. `data-sound="off"`
 * keeps a control quiet when its outcome plays its own cue. The 3D canvas is not a control.
 */
export function bindInterfaceSounds(root: HTMLElement) {
  const onClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target : null;
    const control = target?.closest<HTMLElement>("button, a[href], [role=option], [role=switch], [role=tab]");
    if (!control || !root.contains(control)) return;
    if (control.closest("[data-sound=off]") || control.matches(":disabled, [aria-disabled=true]")) return;
    const role = control.getAttribute("role");
    if (role === "switch") {
      cue("toggle", { emphasis: control.getAttribute("aria-checked") === "true" ? "subtle" : "normal" });
    } else if (role === "option" || role === "tab" || control.hasAttribute("aria-pressed")) {
      cue("select", { emphasis: "subtle" });
    } else if (control.hasAttribute("aria-expanded")) {
      // The attribute still holds the state before this click.
      cue(control.getAttribute("aria-expanded") === "true" ? "close" : "open", { emphasis: "subtle" });
    } else {
      cue("tap", { emphasis: "subtle" });
    }
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target?.matches(TYPING) || !root.contains(target)) return;
    if (event.key === "Enter") cue("type", { emphasis: "strong" });
    else if (event.key.length === 1 || event.key === "Backspace" || event.key === "Delete") cue("type", { emphasis: "subtle" });
  };
  root.addEventListener("click", onClick, true);
  root.addEventListener("keydown", onKey, true);
  return () => {
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("keydown", onKey, true);
  };
}

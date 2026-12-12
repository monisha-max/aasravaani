/**
 * Keeps a live conversation in this browser tab's sessionStorage, so it survives a reload.
 *
 * Why: on a low-memory Android phone, opening the camera for the passbook photo (or switching apps
 * to find a document) often makes the browser drop the page. Without this, the family comes back to
 * the first question and has to tell the whole story again.
 *
 * What it keeps, and for how long: sessionStorage belongs to this one tab on this phone. It is never
 * sent anywhere, is cleared when the tab is closed, and is cleared by "Erase everything" and by
 * starting over. That keeps the promise Aasra makes in the consent: "It stays in this page on your
 * phone, and is gone when you close it." Example conversations are never saved.
 */

/** Bump when the saved shape changes; an older snapshot is then ignored rather than misread. */
export const RESUME_VERSION = 1;

/** A tab left open overnight should start fresh rather than drop someone into yesterday's half-told story. */
export const RESUME_MAX_AGE_MS = 6 * 60 * 60 * 1000;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

interface Envelope<T> {
  v: number;
  savedAt: number;
  data: T;
}

function store(): Store | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null; // some privacy modes throw on access
  }
}

/** Saves, quietly: a full or blocked storage must never break the conversation itself. */
export function saveSession<T>(key: string, data: T, now = Date.now(), s: Store | null = store()): boolean {
  if (!s) return false;
  try {
    const env: Envelope<T> = { v: RESUME_VERSION, savedAt: now, data };
    s.setItem(key, JSON.stringify(env));
    return true;
  } catch {
    return false;
  }
}

/**
 * The saved conversation, if there is one that is recent, of this version, and passes `valid`.
 * Anything else (stale, old shape, corrupted) is removed and null comes back.
 */
export function loadSession<T>(key: string, valid: (d: unknown) => d is T, now = Date.now(), s: Store | null = store()): T | null {
  if (!s) return null;
  let raw: string | null = null;
  try {
    raw = s.getItem(key);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const env = JSON.parse(raw) as Partial<Envelope<unknown>>;
    const fresh = typeof env.savedAt === "number" && now - env.savedAt >= 0 && now - env.savedAt <= RESUME_MAX_AGE_MS;
    if (env.v === RESUME_VERSION && fresh && valid(env.data)) return env.data;
  } catch {
    // corrupted: fall through and clear it
  }
  clearSession(key, s);
  return null;
}

export function clearSession(key: string, s: Store | null = store()): void {
  try {
    s?.removeItem(key);
  } catch {
    // nothing to clear, or storage is blocked
  }
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null;

/** The parts every saved conversation shares: a language, the engine's last result, and the bubbles so far. */
export function looksLikeConversation(d: unknown, langs: readonly string[]): d is { lang: string; res: { state: { step: string; lang: string } }; msgs: unknown[]; nextId: number } {
  if (!isObj(d) || !isObj(d.res) || !isObj(d.res.state)) return false;
  const st = d.res.state;
  return (
    typeof d.lang === "string" &&
    langs.includes(d.lang) &&
    typeof st.step === "string" &&
    typeof st.lang === "string" &&
    langs.includes(st.lang) &&
    Array.isArray(d.res.say) &&
    Array.isArray(d.msgs) &&
    d.msgs.every((m) => isObj(m) && typeof m.id === "number" && typeof m.kind === "string") &&
    typeof d.nextId === "number"
  );
}

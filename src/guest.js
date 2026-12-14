// Who is reading the invitation: only ever from the link that was opened, never
// stored on the phone (open the plain link and nobody is greeted).
//   …/?d=k7m2                    an invite in the Google Sheet (name, sen/siz, family)
//   …/?misafir=Ayşe%20Teyze      just a name, greeted on the lily card and the invitation
//     &sen                        Turkish "sen" instead of "siz"
//     &aile                       a family or couple (Norwegian "dere" instead of "du")
// Make one at …/?link (a small form).
import { useSyncExternalStore } from "react";
import { apiEnabled, apiGet } from "./api.js";
import { WEDDING } from "./content.js";

const params = new URLSearchParams(location.search);
const readCode = () => params.get("d") || "";
const linkSen = params.has("sen");
const linkFamily = params.has("aile");

let state = { code: readCode(), info: null, loading: false };
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export async function loadGuest() {
  if (!apiEnabled || !state.code) return;
  set({ loading: true });
  try {
    const info = await apiGet("guest", { code: state.code });
    set({ info: info.error ? null : info, loading: false });
  } catch {
    set({ loading: false });
  }
}
loadGuest();

export const refreshGuest = loadGuest;

export function adoptCode(code) {
  if (!code) return;
  set({ code });
  return loadGuest();
}

export function useGuest() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state
  );
}

// Name to greet: the invite's name, or the older ?misafir=… link.
export const greetingName = (s) => s.info?.isim || WEDDING.guest;

// "sen" for personal invites, "siz" for families (can be overridden per invite).
export const isSen = (s) => (s.info ? s.info.hitap === "sen" : linkSen);

// Norwegian: "dere" for families and for the general link, "du" for one person.
export const isPlural = (s) => (s.info ? s.info.tur === "aile" : !WEDDING.guest || linkFamily);

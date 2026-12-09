// Two languages: Turkish (tr) and Norwegian Bokmål (no).
// Chosen by ?lang=no / ?lang=tr in the link, else the visitor's last choice,
// else the phone's language (nb/nn/no → Norwegian), else Turkish.
import { useSyncExternalStore } from "react";

const KEY = "dil";
const isNo = (v) => /^(no|nb|nn)\b/i.test(v || "");

function initial() {
  const q = new URLSearchParams(location.search);
  const p = q.get("lang") || q.get("dil");
  if (p) return isNo(p) ? "no" : "tr";
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "no" || saved === "tr") return saved;
  } catch {}
  return (navigator.languages || [navigator.language]).some(isNo) ? "no" : "tr";
}

let lang = initial();
document.documentElement.lang = lang === "no" ? "nb" : "tr";
const listeners = new Set();

export const getLang = () => lang;
export function setLang(next) {
  lang = next;
  document.documentElement.lang = next === "no" ? "nb" : "tr";
  try { localStorage.setItem(KEY, next); } catch {}
  listeners.forEach((l) => l());
}

export function useLang() {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), getLang);
}

// tx("Türkçe metin", "Norsk tekst"): the text in the current language.
export function useTx() {
  const l = useLang();
  return (tr, no) => (l === "no" ? no : tr);
}
export const tx = (tr, no) => (lang === "no" ? no : tr);

// Language-dependent fields of content.js: { …, no: { field: "…" } }.
export const pick = (obj, field, l = lang) => (l === "no" && obj.no?.[field] != null ? obj.no[field] : obj[field]);

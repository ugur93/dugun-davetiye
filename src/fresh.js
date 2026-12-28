// Phones may open the site from memory for a while after it has been changed. This asks for the
// newest version and reloads once if this one is old, but never while the book is being read.
const mine = document.querySelector('script[type="module"][src*="/assets/"]')?.src.split("/").pop();

async function check() {
  if (!mine || location.pathname.includes("/sayfa/")) return;
  try {
    const html = await (await fetch(import.meta.env.BASE_URL, { cache: "no-cache" })).text();
    const newest = html.match(/assets\/(index-[\w-]+\.js)/)?.[1];
    if (!newest || newest === mine || sessionStorage.getItem("fresh") === newest) return;
    if (location.pathname.includes("/sayfa/")) return;
    sessionStorage.setItem("fresh", newest); // only one try for each version
    location.reload();
  } catch { /* offline, or storage is off: stay */ }
}
export function stayFresh() {
  check();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
}

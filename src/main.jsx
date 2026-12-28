import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import Invitation from "./Invitation.jsx";
import Admin from "./Admin.jsx";
import LinkMaker from "./LinkMaker.jsx";
import { WEDDING } from "./content.js";
import { stayFresh } from "./fresh.js";
import "page-flip/src/Style/stPageFlip.css";
import "./styles.css";

// GitHub Pages serves 404.html (a copy of index.html) for unknown paths,
// so deep links like /sayfa/2 still boot the SPA.
stayFresh();

const basename = import.meta.env.BASE_URL.replace(/\/$/, "");

// The painted paper for the pages; until it is there (or if it is missing) a drawn one shows.
if (WEDDING.paper) {
  const { left, right, grain } = WEDDING.paper;
  const files = { "--paper-l0": left[0], "--paper-r0": right[0], "--paper-l1": left[1], "--paper-r1": right[1], "--grain": grain };
  const load = (f) => new Promise((ok, no) => Object.assign(new Image(), { onload: ok, onerror: no, src: import.meta.env.BASE_URL + f }));
  Promise.all(Object.values(files).map(load)).then(() => {
    const root = document.documentElement;
    for (const [name, f] of Object.entries(files)) root.style.setProperty(name, `url("${import.meta.env.BASE_URL}${f}")`);
    root.classList.add("real-paper");
  }).catch(() => {});
}

// …/?link opens the personal-link maker (a query, since GitHub Pages' 404 redirect keeps only the query)
const linkMaker = new URLSearchParams(location.search).has("link");

createRoot(document.getElementById("root")).render(
  linkMaker ? <StrictMode><LinkMaker /></StrictMode> :
  <StrictMode>
    <BrowserRouter basename={basename}>
      <Routes>
        {/* Pathless layout keeps the book mounted while pages change */}
        <Route element={<Invitation />}>
          <Route index element={null} />
          <Route path="sayfa/:no" element={null} />
        </Route>
        {/* hidden page for the couple: invites, links, answers */}
        <Route path="davetliler" element={<Admin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);

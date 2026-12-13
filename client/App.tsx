import "./global.css";
// Self-hosted fonts, so no visitor data goes to Google Fonts. One variable
// file per alphabet covers every weight; browsers fetch only the alphabets
// a page uses.
import "@fontsource-variable/inter";
import "@fontsource-variable/nunito";

import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import AppRoutes, { routerFuture } from "./AppRoutes";

const App = () => (
  <BrowserRouter future={routerFuture}>
    <AppRoutes />
  </BrowserRouter>
);

const container = document.getElementById("root")!;

// Production pages arrive prerendered (scripts/prerender.mjs), so React
// attaches to the existing HTML ("hydrates") instead of drawing it again.
// In development the page starts empty and React renders from scratch.
if (container.firstElementChild) {
  hydrateRoot(container, <App />);
} else {
  createRoot(container).render(<App />);
}

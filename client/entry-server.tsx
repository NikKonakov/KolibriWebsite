// Build-time entry for scripts/prerender.mjs (`vite build --ssr`); never
// shipped to the browser.
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import AppRoutes, { routerFuture } from "./AppRoutes";

export { renderHead } from "./seo/head";

export function render(url: string): string {
  return renderToString(
    <StaticRouter location={url} future={routerFuture}>
      <AppRoutes />
    </StaticRouter>,
  );
}

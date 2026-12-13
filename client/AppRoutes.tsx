import { Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

// Shared by the browser (App.tsx) and the prerender (entry-server.tsx), so
// both produce the same HTML.
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Index lang="ru" />} />
      <Route path="/en" element={<Index lang="en" />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

// React Router v7 behaviour, opted into to silence upgrade warnings. Must
// match between the browser router and the prerender router.
export const routerFuture = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
} as const;

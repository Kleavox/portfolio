import { Route, Routes } from "react-router";
import ScrollToHash from "./components/ScrollToHash";
import SiteFooter from "./components/SiteFooter";
import SiteHeader from "./components/SiteHeader";
import Landing from "./routes/Landing";
import NotFound from "./routes/NotFound";
import WorkDetail from "./routes/WorkDetail";

export default function App() {
  return (
    <>
      <a
        href="#main"
        className="kvx-ui sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-paper focus:p-4"
      >
        Skip to content
      </a>
      <ScrollToHash />
      <SiteHeader />
      <main id="main">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/work/:slug" element={<WorkDetail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <SiteFooter />
    </>
  );
}

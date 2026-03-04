import { Routes, Route, Link, useLocation } from "react-router-dom";
import PendingRequestsPage from "./pages/PendingRequestsPage";
import RequestDetailsPage from "./pages/RequestDetailsPage";
import CitizenPage from "./pages/CitizenPage";
import HomePage from "./pages/HomePage";

function TabLink({ to, children }) {
  const { pathname } = useLocation();
  const active = pathname === to;

  return (
    <Link className={`tab ${active ? "active" : ""}`} to={to}>
      {children}
    </Link>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  return (
    <div className="container">
      <div className="nav nav-home-only">
        <div className="nav-left">
          <div className="tabs">
            <TabLink to="/">Home</TabLink>
          </div>
        </div>
      </div>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/clerk" element={<PendingRequestsPage />} />
        <Route path="/requests/:requestId" element={<RequestDetailsPage />} />
        <Route path="/citizen" element={<CitizenPage />} />
      </Routes>
    </div>
  );
}
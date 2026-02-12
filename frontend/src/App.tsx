import { NavLink, Route, Routes } from "react-router-dom";
import ShortenPage from "./pages/ShortenPage";
import DashboardPage from "./pages/DashboardPage";

export default function App() {
  return (
    <div className="app-shell">
      <header className="topbar-wrap">
        <div className="topbar">
          <div className="brand">
            <span className="brand-badge">SaaS MVP</span>
            <h1>URL Shortener + Analytics</h1>
          </div>

          <nav className="nav-links" aria-label="Main navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
            >
              Shorten
            </NavLink>
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
            >
              Dashboard
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="content">
        <Routes>
          <Route path="/" element={<ShortenPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
        </Routes>
      </main>
    </div>
  );
}

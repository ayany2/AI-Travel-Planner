import React, { useState } from "react";
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import Dashboard from "./components/Dashboard.jsx";
import PlannerForm from "./components/PlannerForm.jsx";
import ItineraryView from "./components/ItineraryView.jsx";

/**
 * App.jsx
 * --------
 * Top-level component. Owns the "currentItinerary" state so that a plan
 * generated on the Planner page can be handed off to the Itinerary page
 * without needing a global state library for a project this size.
 */
export default function App() {
  const [currentItinerary, setCurrentItinerary] = useState(null);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <Header />

        <main className="app-main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route
              path="/planner"
              element={
                <PlannerForm onItineraryGenerated={setCurrentItinerary} />
              }
            />
            <Route
              path="/itinerary"
              element={<ItineraryView itinerary={currentItinerary} />}
            />
          </Routes>
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

function Header() {
  return (
    <header className="app-header">
      <NavLink to="/" className="brand">
        <span className="brand-mark" aria-hidden="true" />
        Waypoint
      </NavLink>
      <nav className="app-nav">
        <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
          Dashboard
        </NavLink>
        <NavLink to="/planner" className={({ isActive }) => (isActive ? "active" : "")}>
          Plan a trip
        </NavLink>
        <NavLink to="/itinerary" className={({ isActive }) => (isActive ? "active" : "")}>
          Itinerary
        </NavLink>
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer style={{ textAlign: "center", padding: "24px", color: "var(--color-ink-muted)", fontSize: "0.85rem" }}>
      Waypoint — AI-assisted trip planning. Estimated costs are illustrative only.
    </footer>
  );
}

import React from "react";
import { Link } from "react-router-dom";
import "../styles/itinerary.css";

const PERIOD_LABELS = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

const PERIOD_ICONS = {
  morning: "🌅",
  afternoon: "☀️",
  evening: "🌙",
};

/**
 * ItineraryView.jsx
 * -----------------
 * Renders the AI-generated itinerary as a day-by-day timeline. Each activity
 * shows a period, title, estimated cost, and a map placeholder (a stand-in
 * for a real embedded map/pin — wire up Google Maps/Mapbox here later).
 *
 * The connecting dashed line down the left of each day is this design's
 * signature element: a hand-drawn "route line" evoking a paper travel map,
 * tying the whole timeline together visually.
 */
export default function ItineraryView({ itinerary }) {
  if (!itinerary) {
    return (
      <div className="itinerary-empty">
        <h2>No itinerary yet</h2>
        <p>Generate a trip plan first, then come back here to see it laid out day by day.</p>
        <Link to="/planner" className="btn btn-primary">
          Start planning →
        </Link>
      </div>
    );
  }

  function handleDownloadPdf() {
    // Simplest zero-dependency approach: trigger the browser's print dialog
    // with print-specific CSS (see itinerary.css @media print) so the user
    // can "Save as PDF". Swap for a server-rendered PDF endpoint if you need
    // pixel-perfect exports.
    window.print();
  }

  function handleEmail() {
    const subject = encodeURIComponent(`Your itinerary: ${itinerary.destination}`);
    const bodyLines = [
      `Trip to ${itinerary.destination}`,
      `${itinerary.duration_days} days starting ${itinerary.start_date}`,
      `Estimated total: $${itinerary.estimated_total_cost}`,
      "",
      ...itinerary.days.flatMap((day) => [
        `Day ${day.day} (${day.date}):`,
        ...day.activities.map((a) => `  - ${PERIOD_LABELS[a.period]}: ${a.title} (~$${a.estimated_cost})`),
        "",
      ]),
    ];
    const body = encodeURIComponent(bodyLines.join("\n"));
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  }

  return (
    <div className="itinerary">
      <div className="itinerary-header">
        <div>
          <p className="section-eyebrow">Your itinerary</p>
          <h1>{itinerary.destination}</h1>
          <p className="itinerary-subtitle">
            {itinerary.duration_days} days · Starting {formatDate(itinerary.start_date)} ·{" "}
            <span style={{ textTransform: "capitalize" }}>{itinerary.budget_tier}</span> budget
          </p>
          <div className="itinerary-interest-tags">
            {itinerary.interests.map((interest) => (
              <span key={interest} className="tag">{interest}</span>
            ))}
          </div>
        </div>

        <div className="itinerary-summary-card card">
          <span className="summary-label">Estimated total</span>
          <span className="summary-value">${itinerary.estimated_total_cost}</span>
          <span className="summary-currency">{itinerary.currency}</span>
        </div>
      </div>

      <div className="itinerary-actions no-print">
        <button className="btn btn-secondary" onClick={handleDownloadPdf}>
          ⬇ Download as PDF
        </button>
        <button className="btn btn-secondary" onClick={handleEmail}>
          ✉ Email itinerary
        </button>
        <Link to="/planner" className="btn btn-ghost">
          Plan another trip
        </Link>
      </div>

      <div className="itinerary-days">
        {itinerary.days.map((day) => (
          <DayBlock key={day.day} day={day} />
        ))}
      </div>
    </div>
  );
}

function DayBlock({ day }) {
  return (
    <section className="day-block">
      <div className="day-block-header">
        <h2>Day {day.day}</h2>
        <span className="day-date">{formatDate(day.date)}</span>
        <span className="day-total">${day.day_total_cost} estimated</span>
      </div>

      {/* Signature "route line" timeline connecting each activity like stops on a map */}
      <ol className="route-timeline">
        {day.activities.map((activity, idx) => (
          <li key={idx} className="route-stop">
            <div className="route-marker" aria-hidden="true">
              <span className="route-marker-dot" />
              {idx < day.activities.length - 1 && <span className="route-marker-line" />}
            </div>

            <div className="route-content card">
              <div className="route-content-header">
                <span className="period-icon" aria-hidden="true">{PERIOD_ICONS[activity.period]}</span>
                <span className="period-label">{PERIOD_LABELS[activity.period]}</span>
                <span className="activity-cost">${activity.estimated_cost}</span>
              </div>
              <h3 className="activity-title">{activity.title}</h3>
              <span className="tag tag-coral">{activity.category}</span>

              {/* Map placeholder — replace with an embedded Google Maps / Mapbox pin
                  using activity.map_placeholder.lat / lng in production */}
              <div className="map-placeholder" role="img" aria-label={`Map location placeholder for ${activity.title}`}>
                <span>
                  📍 {activity.map_placeholder.lat.toFixed(2)}, {activity.map_placeholder.lng.toFixed(2)}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function formatDate(isoDate) {
  const d = new Date(isoDate);
  if (isNaN(d)) return isoDate;
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

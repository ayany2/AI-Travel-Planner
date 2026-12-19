import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/dashboard.css";

/**
 * Dashboard.jsx
 * -------------
 * Landing page. Fetches the user's trips from the Flask backend and renders
 * three sections: upcoming trips, past trips, and saved destinations.
 */
export default function Dashboard() {
  const [trips, setTrips] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    fetch("/api/trips")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load trips");
        return res.json();
      })
      .then((data) => {
        if (isMounted) setTrips(data);
      })
      .catch((err) => {
        if (isMounted) setError(err.message);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="dashboard">
      <section className="dashboard-hero">
        <p className="section-eyebrow">Your journeys</p>
        <h1>Where to next?</h1>
        <p style={{ maxWidth: 480 }}>
          Track upcoming adventures, revisit past trips, and let the AI planner
          build a full itinerary in minutes.
        </p>
        <Link to="/planner" className="btn btn-primary">
          Plan a new trip →
        </Link>
      </section>

      {error && <p style={{ color: "var(--color-danger)" }}>{error}</p>}

      {!trips && !error && <p>Loading your trips…</p>}

      {trips && (
        <>
          <DashboardSection title="Upcoming trips" items={trips.upcoming} type="trip" emptyText="No upcoming trips yet — plan one!" />
          <DashboardSection title="Past trips" items={trips.past} type="trip" emptyText="No past trips on record." />
          <DashboardSection
            title="Saved destinations"
            items={trips.saved_destinations}
            type="destination"
            emptyText="You haven't saved any destinations yet."
          />
        </>
      )}
    </div>
  );
}

function DashboardSection({ title, items, type, emptyText }) {
  return (
    <section className="dashboard-section">
      <h2>{title}</h2>
      {items && items.length > 0 ? (
        <div className="card-grid">
          {items.map((item) =>
            type === "trip" ? <TripCard key={item.id} trip={item} /> : <DestinationChip key={item.id} destination={item} />
          )}
        </div>
      ) : (
        <p className="empty-state">{emptyText}</p>
      )}
    </section>
  );
}

function TripCard({ trip }) {
  return (
    <article className="card trip-card">
      <div className={`trip-card-banner banner-${trip.cover_image}`} aria-hidden="true" />
      <div className="trip-card-body">
        <h3>{trip.destination}</h3>
        <p className="trip-dates">
          {formatDate(trip.start_date)} – {formatDate(trip.end_date)}
        </p>
        <span className="tag">{trip.budget_tier}</span>
      </div>
    </article>
  );
}

function DestinationChip({ destination }) {
  return (
    <article className="card destination-chip">
      <h4>{destination.name}</h4>
      <span className="tag tag-coral">{destination.tag}</span>
    </article>
  );
}

function formatDate(isoDate) {
  const d = new Date(isoDate);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

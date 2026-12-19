import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/planner.css";

const INTEREST_OPTIONS = [
  { key: "adventure", label: "Adventure", icon: "⛰️" },
  { key: "foodie", label: "Foodie", icon: "🍜" },
  { key: "historical", label: "Historical", icon: "🏛️" },
  { key: "relaxation", label: "Relaxation", icon: "🌴" },
  { key: "family-friendly", label: "Family-friendly", icon: "👨‍👩‍👧" },
];

const BUDGET_OPTIONS = [
  { key: "economy", label: "Economy", hint: "Smart choices, low cost" },
  { key: "mid-range", label: "Mid-range", hint: "Comfort without excess" },
  { key: "luxury", label: "Luxury", hint: "Premium experiences" },
];

const TOTAL_STEPS = 4;

/**
 * PlannerForm.jsx
 * ---------------
 * A 4-step wizard collecting: destination -> dates/duration -> budget -> interests.
 * On submit, POSTs to the Flask backend and hands the resulting itinerary
 * up to App.jsx, then navigates to the Itinerary view.
 */
export default function PlannerForm({ onItineraryGenerated }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    destination: "",
    startDate: "",
    durationDays: 3,
    budgetTier: "mid-range",
    interests: [],
  });

  function updateField(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  function toggleInterest(key) {
    setFormData((prev) => {
      const has = prev.interests.includes(key);
      return {
        ...prev,
        interests: has ? prev.interests.filter((i) => i !== key) : [...prev.interests, key],
      };
    });
  }

  function goNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  }

  function goBack() {
    setStep((s) => Math.max(s - 1, 1));
  }

  function validateStep(currentStep) {
    setError(null);
    if (currentStep === 1 && formData.destination.trim().length < 2) {
      setError("Please enter a destination to continue.");
      return false;
    }
    if (currentStep === 3 && !formData.budgetTier) {
      setError("Please select a budget tier.");
      return false;
    }
    if (currentStep === 4 && formData.interests.length === 0) {
      setError("Pick at least one travel style so we can tailor your trip.");
      return false;
    }
    return true;
  }

  async function handleSubmit() {
    if (!validateStep(4)) return;

    setIsSubmitting(true);
    setError(null);

    const payload = {
      destination: formData.destination,
      start_date: formData.startDate || null,
      duration_days: Number(formData.durationDays),
      budget_tier: formData.budgetTier,
      interests: formData.interests,
    };

    try {
      const response = await fetch("/api/generate-itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Something went wrong generating your itinerary.");
      }

      const itinerary = await response.json();
      onItineraryGenerated(itinerary);
      navigate("/itinerary");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="planner">
      <p className="section-eyebrow">AI trip planner</p>
      <h1>Tell us about your trip</h1>

      <StepIndicator step={step} />

      <div className="card planner-card">
        {step === 1 && (
          <StepDestination value={formData.destination} onChange={(v) => updateField("destination", v)} />
        )}

        {step === 2 && (
          <StepDates
            startDate={formData.startDate}
            durationDays={formData.durationDays}
            onDateChange={(v) => updateField("startDate", v)}
            onDurationChange={(v) => updateField("durationDays", v)}
          />
        )}

        {step === 3 && (
          <StepBudget selected={formData.budgetTier} onSelect={(v) => updateField("budgetTier", v)} />
        )}

        {step === 4 && (
          <StepInterests selected={formData.interests} onToggle={toggleInterest} />
        )}

        {error && <p className="planner-error">{error}</p>}

        <div className="planner-actions">
          {step > 1 && (
            <button type="button" className="btn btn-ghost" onClick={goBack} disabled={isSubmitting}>
              Back
            </button>
          )}
          {step < TOTAL_STEPS && (
            <button type="button" className="btn btn-primary" onClick={goNext}>
              Continue
            </button>
          )}
          {step === TOTAL_STEPS && (
            <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Generating itinerary…" : "Generate my itinerary"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function StepIndicator({ step }) {
  const labels = ["Destination", "Dates", "Budget", "Interests"];
  return (
    <ol className="step-indicator" aria-label="Planner progress">
      {labels.map((label, i) => {
        const stepNum = i + 1;
        const state = stepNum < step ? "done" : stepNum === step ? "active" : "upcoming";
        return (
          <li key={label} className={`step-dot step-${state}`}>
            <span className="step-number">{stepNum}</span>
            <span className="step-label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function StepDestination({ value, onChange }) {
  return (
    <div className="planner-step">
      <label htmlFor="destination">Where are you headed?</label>
      <input
        id="destination"
        type="text"
        placeholder="e.g. Kyoto, Japan"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus
      />
      <p className="field-hint">City or country — the more specific, the better the plan.</p>
    </div>
  );
}

function StepDates({ startDate, durationDays, onDateChange, onDurationChange }) {
  return (
    <div className="planner-step">
      <label htmlFor="start-date">Start date (optional)</label>
      <input id="start-date" type="date" value={startDate} onChange={(e) => onDateChange(e.target.value)} />

      <label htmlFor="duration" style={{ marginTop: "20px" }}>
        Trip length: <strong>{durationDays} {durationDays == 1 ? "day" : "days"}</strong>
      </label>
      <input
        id="duration"
        type="range"
        min="1"
        max="14"
        value={durationDays}
        onChange={(e) => onDurationChange(e.target.value)}
      />
      <div className="range-scale">
        <span>1 day</span>
        <span>14 days</span>
      </div>
    </div>
  );
}

function StepBudget({ selected, onSelect }) {
  return (
    <div className="planner-step">
      <label>What's your budget tier?</label>
      <div className="option-grid">
        {BUDGET_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            className={`option-card ${selected === opt.key ? "selected" : ""}`}
            onClick={() => onSelect(opt.key)}
          >
            <span className="option-title">{opt.label}</span>
            <span className="option-hint">{opt.hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function StepInterests({ selected, onToggle }) {
  return (
    <div className="planner-step">
      <label>What's your travel style? (pick all that apply)</label>
      <div className="option-grid option-grid-interests">
        {INTEREST_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            className={`option-card ${selected.includes(opt.key) ? "selected" : ""}`}
            onClick={() => onToggle(opt.key)}
          >
            <span className="option-icon" aria-hidden="true">{opt.icon}</span>
            <span className="option-title">{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

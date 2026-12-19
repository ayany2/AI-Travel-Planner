"""
ai_service.py
--------------
Generates a structured travel itinerary using Google's Gemini API.

If GEMINI_API_KEY is not set, or the Gemini call fails for any reason
(network issue, quota, bad response), this falls back to a deterministic
mock generator so the app never hard-crashes for the user.

Docs: https://ai.google.dev/gemini-api/docs
SDK:  https://pypi.org/project/google-genai/  (the current, non-deprecated SDK)
"""

import os
import json
import random
from datetime import datetime, timedelta

from dotenv import load_dotenv

load_dotenv()  # reads GEMINI_API_KEY from a local .env file if present

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")

# ---------------------------------------------------------------------------
# JSON schema Gemini is required to follow. Using response_schema (rather than
# hoping the model "remembers" the shape) is what makes this reliable enough
# to parse directly, instead of regex-scraping free-form text.
# ---------------------------------------------------------------------------
ITINERARY_SCHEMA = {
    "type": "object",
    "properties": {
        "days": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "day": {"type": "integer"},
                    "activities": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "period": {"type": "string", "enum": ["morning", "afternoon", "evening"]},
                                "title": {"type": "string"},
                                "category": {"type": "string"},
                                "estimated_cost": {"type": "number"},
                            },
                            "required": ["period", "title", "category", "estimated_cost"],
                        },
                    },
                },
                "required": ["day", "activities"],
            },
        }
    },
    "required": ["days"],
}


def _build_prompt(destination, duration_days, budget_tier, interests):
    return f"""You are a travel-planning assistant. Create a {duration_days}-day itinerary for
a trip to {destination}.

Budget tier: {budget_tier} (economy = budget-friendly choices, mid-range = comfortable,
luxury = premium experiences — reflect this in the estimated_cost values, in USD).

Traveler interests: {", ".join(interests)}.

For each day, provide exactly 3 activities: one for "morning", one for "afternoon",
and one for "evening". Each activity needs:
- period: "morning" | "afternoon" | "evening"
- title: a short, specific activity name (real neighborhoods/landmarks/dishes where
  you're confident they exist in {destination}; otherwise a plausible, non-generic activity)
- category: which of these interests it best matches: {", ".join(interests)}
- estimated_cost: a realistic USD number for one person, matching the {budget_tier} tier

Respond with JSON only, matching the required schema exactly."""


def _call_gemini(destination, duration_days, budget_tier, interests):
    """Raises on any failure — caller is responsible for falling back to mock."""
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=GEMINI_API_KEY)

    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=_build_prompt(destination, duration_days, budget_tier, interests),
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=ITINERARY_SCHEMA,
            temperature=0.9,  # a bit of variety across regenerations
        ),
    )

    parsed = json.loads(response.text)
    return parsed["days"]


# ---------------------------------------------------------------------------
# Mock fallback (used if no API key is set, or the Gemini call fails)
# ---------------------------------------------------------------------------
ACTIVITY_POOL = {
    "adventure": {
        "morning": ["Guided hiking trail", "Ziplining through the canopy", "Sunrise kayak tour", "Rock climbing session"],
        "afternoon": ["Mountain biking excursion", "White-water rafting", "Off-road jeep safari", "Paragliding experience"],
        "evening": ["Bonfire & stargazing", "Night market exploration", "Adventure lodge dinner", "River cruise at sunset"],
    },
    "foodie": {
        "morning": ["Local market food tour", "Traditional breakfast tasting", "Coffee roastery visit", "Bakery crawl"],
        "afternoon": ["Hands-on cooking class", "Street food alley tasting", "Vineyard or brewery tour", "Farm-to-table lunch"],
        "evening": ["Chef's tasting menu dinner", "Rooftop dining experience", "Night food market", "Wine pairing dinner"],
    },
    "historical": {
        "morning": ["Old town walking tour", "Ancient ruins visit", "National museum tour", "Historic cathedral visit"],
        "afternoon": ["Castle or fortress exploration", "Guided heritage site tour", "Archive & archive-hall visit", "Traditional artisan workshop"],
        "evening": ["Sound & light history show", "Heritage district dinner", "Local folklore storytelling", "Historic quarter night walk"],
    },
    "relaxation": {
        "morning": ["Sunrise yoga session", "Spa & wellness morning", "Slow breakfast by the water", "Botanical garden stroll"],
        "afternoon": ["Beach or lakeside lounging", "Thermal spring soak", "Massage & spa treatment", "Scenic lookout picnic"],
        "evening": ["Sunset meditation", "Quiet lakeside dinner", "Rooftop lounge & views", "Evening spa ritual"],
    },
    "family-friendly": {
        "morning": ["Interactive science museum", "Zoo or aquarium visit", "Local park & playground", "Family bike rental tour"],
        "afternoon": ["Amusement or water park", "Kid-friendly cooking class", "Wildlife sanctuary visit", "City tour by tram"],
        "evening": ["Family-style dinner", "Outdoor movie night", "Puppet show or local performance", "Ice cream & boardwalk stroll"],
    },
}

BUDGET_MULTIPLIER = {"economy": 0.6, "mid-range": 1.0, "luxury": 2.2}
BASE_COST_PER_ACTIVITY = {"morning": 25, "afternoon": 40, "evening": 55}


def _mock_days(duration_days, budget_tier, interests):
    days = []
    for day_num in range(1, duration_days + 1):
        activities = []
        for period in ["morning", "afternoon", "evening"]:
            interest = random.choice(interests)
            title = random.choice(ACTIVITY_POOL[interest][period])
            multiplier = BUDGET_MULTIPLIER.get(budget_tier.lower(), 1.0)
            cost = round(BASE_COST_PER_ACTIVITY[period] * multiplier * random.uniform(0.9, 1.15), 2)
            activities.append({"period": period, "title": title, "category": interest, "estimated_cost": cost})
        days.append({"day": day_num, "activities": activities})
    return days


def _pick_interests(interests):
    valid = [i.lower() for i in interests if i.lower() in ACTIVITY_POOL]
    return valid if valid else ["relaxation"]


# ---------------------------------------------------------------------------
# Public entry point — same shape as before, so app.py doesn't need to change
# ---------------------------------------------------------------------------
def generate_itinerary(payload):
    destination = payload.get("destination", "Unknown Destination")
    duration_days = int(payload.get("duration_days", 3))
    budget_tier = payload.get("budget_tier", "mid-range")
    interests = _pick_interests(payload.get("interests", []))

    start_date_str = payload.get("start_date")
    try:
        start_date = datetime.strptime(start_date_str, "%Y-%m-%d") if start_date_str else datetime.today()
    except ValueError:
        start_date = datetime.today()

    used_gemini = False
    raw_days = None

    if GEMINI_API_KEY:
        try:
            raw_days = _call_gemini(destination, duration_days, budget_tier, interests)
            used_gemini = True
        except Exception as e:
            # Log and fall through to the mock generator so the request still succeeds.
            print(f"[ai_service] Gemini call failed, falling back to mock: {e}")

    if raw_days is None:
        raw_days = _mock_days(duration_days, budget_tier, interests)

    # Attach dates + map placeholders + running totals (kept in our own code so
    # these numbers are always well-formed regardless of what the model returns).
    days = []
    grand_total = 0.0
    for i, day in enumerate(raw_days):
        date_str = (start_date + timedelta(days=i)).strftime("%Y-%m-%d")
        activities = []
        day_total = 0.0
        for activity in day.get("activities", []):
            cost = round(float(activity.get("estimated_cost", 0)), 2)
            day_total += cost
            activities.append({
                **activity,
                "estimated_cost": cost,
                "map_placeholder": {
                    "lat": round(random.uniform(-60, 60), 4),
                    "lng": round(random.uniform(-179, 179), 4),
                },
            })
        grand_total += day_total
        days.append({
            "day": day.get("day", i + 1),
            "date": date_str,
            "activities": activities,
            "day_total_cost": round(day_total, 2),
        })

    return {
        "destination": destination,
        "budget_tier": budget_tier,
        "interests": interests,
        "duration_days": duration_days,
        "start_date": start_date.strftime("%Y-%m-%d"),
        "estimated_total_cost": round(grand_total, 2),
        "currency": "USD",
        "days": days,
        "generated_by": GEMINI_MODEL if used_gemini else "mock-llm-v1",
        "generated_at": datetime.utcnow().isoformat() + "Z",
    }

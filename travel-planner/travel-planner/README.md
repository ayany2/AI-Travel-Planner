# Waypoint — AI-Driven Travel Planner Platform

A full-stack boilerplate: React (Vite) frontend + Flask backend, with a mocked
AI itinerary-generation service ready to be swapped for a real LLM call
(Anthropic Claude, OpenAI, Gemini, etc.).

## Architecture

```
travel-planner/
├── backend/
│   ├── app.py                  # Flask app + REST routes
│   ├── requirements.txt
│   └── services/
│       └── ai_service.py       # Mocked "LLM call" — swap this for a real API integration
└── frontend/
    ├── package.json
    ├── vite.config.js          # Proxies /api -> Flask on :5000
    ├── public/index.html
    └── src/
        ├── main.jsx
        ├── App.jsx             # Routing + shared state
        ├── components/
        │   ├── Dashboard.jsx
        │   ├── PlannerForm.jsx
        │   └── ItineraryView.jsx
        └── styles/
            ├── global.css      # Design tokens (palette, type, spacing)
            ├── dashboard.css
            ├── planner.css
            └── itinerary.css
```

## Running locally

**Backend (Flask):**
```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py                 # runs on http://localhost:5000
```

**Frontend (React + Vite):**
```bash
cd frontend
npm install
npm run dev                   # runs on http://localhost:5173
```

Vite is configured to proxy `/api/*` requests to `http://localhost:5000`, so
the two servers work together in development without CORS issues (Flask-CORS
is also enabled server-side as a second layer of protection).

## API

### `GET /api/health`
Health check.

### `GET /api/trips`
Returns mock dashboard data (upcoming trips, past trips, saved destinations).

### `POST /api/generate-itinerary`
Request body:
```json
{
  "destination": "Kyoto, Japan",
  "start_date": "2026-09-10",
  "duration_days": 3,
  "budget_tier": "mid-range",
  "interests": ["foodie", "historical"]
}
```
Returns a structured, day-by-day itinerary JSON (see `services/ai_service.py`
for the exact shape).

## Wiring up a real LLM

Replace the body of `generate_itinerary()` in `backend/services/ai_service.py`
with a real API call. The rest of the app (routes, frontend rendering) doesn't
need to change as long as you shape the response into the same JSON structure:

```python
# Example: Anthropic Claude
import anthropic
client = anthropic.Anthropic(api_key="...")

def generate_itinerary(payload):
    prompt = build_prompt(payload)  # construct a prompt from destination/budget/interests
    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=2000,
        messages=[{"role": "user", "content": prompt}],
    )
    return parse_llm_response_into_itinerary_shape(response)
```

Tips:
- Ask the model to return **strict JSON only** (no prose) so parsing is reliable.
- Validate/sanitize the parsed JSON before sending it to the frontend.
- Consider a scoping/classification pass (see project chat history) to keep
  the assistant on-topic if you expose a chat-style interface alongside the form.

## Design system

Palette ("Waypoint"): deep ocean blue (`#0B3D5C`) + navy ink (`#0A2A3D`),
sandy neutrals (`#FAF6EE` / `#F2E9D8`), sunset coral accent (`#FF6B4A`), and a
teal accent (`#2CA6A4`) for tags/success states. Display type is Fraunces
(editorial serif, travel-journal feel); body/UI type is Work Sans.

The itinerary's signature visual is the **route timeline**: a dashed vertical
line connecting each day's activities like stops pinned along a paper map.

# AI-Travel-Planner
A full-stack web app that generates personalized day-by-day travel itineraries
using Google's Gemini API. Built with **React (Vite)** and **Flask**

## Features
- 4-step planning wizard: destination → dates/duration → budget → interests
- AI-generated itinerary (morning / afternoon / evening) with estimated costs
- Structured JSON output via Gemini `response_schema`
- Automatic fallback to a mock generator if no API key is set or the API fails
- Day-by-day timeline view with per-day and total cost
- Export to PDF (browser print) and share by email
- Dashboard with upcoming trips, past trips, and saved destinations (mock data)

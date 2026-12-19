import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from typing import List
from dotenv import load_dotenv

# Load your GEMINI_API_KEY from backend/.env
load_dotenv()

app = Flask(__name__)
CORS(app) # Allows your Vite frontend to securely call this endpoint

# Initialize the modern Gemini client
client = genai.Client()

# --- STEP 1: DEFINE STRUCTURED OUTPUT FOR THE ITINERARY ---
class Activity(BaseModel):
    time_of_day: str = Field(description="e.g., Morning, Afternoon, Evening")
    title: str = Field(description="Name of the activity or spot to visit")
    description: str = Field(description="Brief details about what to do there")
    estimated_cost: str = Field(description="Estimated cost or 'Free'")

class DailyItinerary(BaseModel):
    day_number: int = Field(description="Day 1, Day 2, etc.")
    theme: str = Field(description="Overall theme of the day, e.g., 'Historical Exploration'")
    activities: List[Activity]

class TravelReport(BaseModel):
    destination: str
    duration_days: int
    trip_summary: str = Field(description="An engaging overview of what makes this trip special.")
    top_packing_tips: List[str] = Field(description="3-5 critical items to pack specific to this trip.")
    itinerary: List[DailyItinerary]

# --- STEP 2: THE API ROUTE ---
@app.route('/api/plan-trip', methods=['POST'])
def plan_trip():
    data = request.json
    destination = data.get('destination', '')
    duration = data.get('duration', '')
    additional_notes = data.get('notes', '') # e.g., "budget friendly", "traveling with kids"

    if not destination or not duration:
        return jsonify({'error': 'Missing destination or duration details'}), 400

    # Build the prompt dynamically
    user_prompt = f"Create a travel itinerary for a trip to {destination} lasting {duration} days. Additional preferences: {additional_notes}"

    try:
        # Request content from the highly capable gemini-2.5-flash model
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are an elite, world-class AI Travel Guide. Your goal is to curate highly immersive, fun, and realistic travel reports tailored completely to the user's destination and timeline.",
                # Forces Gemini to output purely JSON fitting our schema
                response_mime_type="application/json",
                response_schema=TravelReport,
            )
        )
        
        # response.text is guaranteed to be a string formatted exactly as our Pydantic TravelReport JSON schema
        return response.text, 200, {'Content-Type': 'application/json'}

    except Exception as e:
        print(f"Error calling Gemini API: {str(e)}")
        return jsonify({'error': 'Failed to generate travel plan'}), 500

if __name__ == '__main__':
    app.run(debug=True)
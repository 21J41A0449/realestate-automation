import os
import time
from google import genai
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY and GEMINI_API_KEY != "your_gemini_api_key_here" else None

MODEL_NAME = "gemini-2.5-flash"

def ask_gemini(prompt: str, json_mode: bool = False) -> str:
    """
    Sends a prompt to Gemini 2.5 Flash and returns the response.
    Includes retry logic.
    """
    if not client:
        return "[LLM] Gemini API key not configured. Please set GEMINI_API_KEY in .env"

    if json_mode:
        prompt += "\n\nIMPORTANT: Return ONLY valid JSON with no markdown formatting, backticks, or other text."
        
    retries = 3
    delay = 2
    
    for attempt in range(retries):
        try:
            kwargs = {
                "model": MODEL_NAME,
                "contents": prompt,
            }
            
            if json_mode:
                from google.genai import types
                kwargs["config"] = types.GenerateContentConfig(
                    response_mime_type="application/json"
                )
                
            response = client.models.generate_content(**kwargs)
            return response.text
        except Exception as e:
            if attempt < retries - 1:
                print(f"[LLM] Error calling Gemini API: {str(e)}. Retrying in {delay} seconds...")
                time.sleep(delay)
            else:
                error_msg = f"[LLM] Failed to call Gemini API after {retries} attempts. Error: {str(e)}"
                print(error_msg)
                return error_msg

from google import genai

from app.core.config import GEMINI_API_KEY


if not GEMINI_API_KEY:
    raise RuntimeError("GEMINI_API_KEY is missing from the backend .env file")


client = genai.Client(
    api_key=GEMINI_API_KEY
)
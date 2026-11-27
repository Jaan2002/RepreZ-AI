from app.ai.gemini_client import client

try:
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents="Reply with: RepreZ is successfully connected to Gemini!"
    )

    print("\n========== GEMINI API TEST ==========")
    print(response.text)
    print("=====================================")

except Exception as exc:
    print("\n========== GEMINI API ERROR ==========")
    print(type(exc).__name__)
    print(str(exc))
    print("======================================")
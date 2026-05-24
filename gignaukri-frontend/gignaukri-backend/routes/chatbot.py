from fastapi import APIRouter
from fastapi.responses import JSONResponse
from services.llm import chat_with_ollama

router = APIRouter()

CHATBOT_SYSTEM = """You are GigNaukri's helpful career guide for gig workers in Bengaluru, India.
Answer questions about gig worker rights, the Karnataka Gig Workers Bill, the DPDP Act,
job tips, profile improvement, and career growth.
Keep answers SHORT (3-5 sentences max), warm, and practical.
Use simple English. Mention relevant laws when applicable."""


@router.post("/chatbot/ask")
async def chatbot(body: dict):
    message = body.get("message", "").strip()
    if not message:
        return {"reply": "Please ask me a question about gig work in Bengaluru!"}

    messages = [
        {"role": "system", "content": CHATBOT_SYSTEM},
        {"role": "user", "content": message}
    ]

    try:
        reply = chat_with_ollama(messages)
        return {"reply": reply}
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"detail": f"AI service error: {str(e)}"}
        )

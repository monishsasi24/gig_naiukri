from fastapi import APIRouter, HTTPException
from models.schemas import InterviewRequest, InterviewResponse
from services.llm import run_interview_turn, extract_profile_from_conversation
from services.vector_store import save_worker_profile

router = APIRouter()

OPENING_SEED = "Hello, I'd like to register as a gig worker on GigNaukri."

@router.post("/interview/start")
async def start_interview():
    """Kick off the interview — seed with a synthetic first user message so the LLM has context."""
    try:
        seed_history = [{"role": "user", "content": OPENING_SEED}]
        reply, _ = run_interview_turn(seed_history)
        if not reply:
            reply = "Hi! Welcome to GigNaukri. Let's build your profile. What's your full name?"
        return {"message": reply}
    except Exception as e:
        # Return a safe fallback so the frontend doesn't break
        return {
            "message": "Hi! Welcome to GigNaukri. I'm your AI profile assistant. Let's get started — what's your full name?"
        }


@router.post("/interview/chat", response_model=InterviewResponse)
async def interview_chat(request: InterviewRequest):
    try:
        history = [m.dict() for m in request.conversation_history]
        reply, is_complete = run_interview_turn(history)

        extracted_profile = None

        if is_complete:
            extracted_profile = extract_profile_from_conversation(history)
            extracted_profile["session_id"] = request.session_id
            try:
                save_worker_profile(extracted_profile)
            except Exception:
                pass  # Vector store failure should not break the response

        return InterviewResponse(
            reply=reply,
            is_complete=is_complete,
            extracted_profile=extracted_profile
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

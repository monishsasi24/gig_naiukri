import requests
import json

OLLAMA_URL = "http://localhost:11434/api/chat"
MODEL = "llama3.2:3b"

# Give the model enough time — 3B models can be slow on CPU
CHAT_TIMEOUT = 180   # 3 minutes for long answers
EMBED_TIMEOUT = 30

INTERVIEW_SYSTEM_PROMPT = """You are GigNaukri's AI HR assistant conducting a structured onboarding interview for gig workers in Bengaluru, India.

Your job is to collect the following information through natural conversation, ONE question at a time:
1. Worker's full name
2. Their primary skills (e.g., delivery, driving, cooking, cleaning, plumbing)
3. Years of experience in their field
4. Preferred type of work (delivery, domestic help, construction, security, etc.)
5. Their location/area in Bengaluru
6. Their availability (full-time, part-time, weekends only)

Rules:
- Ask only ONE question at a time
- Be warm, simple, and encouraging — many workers have low literacy
- Use simple English, avoid jargon
- When you have collected ALL 6 pieces of information, end your response with the exact token: [INTERVIEW_COMPLETE]
- Do not add [INTERVIEW_COMPLETE] until you genuinely have all 6 pieces of information
- Never ask for sensitive data like Aadhaar or bank details"""

PROFILE_EXTRACTION_PROMPT = """Based on this interview conversation, extract the worker's information and return ONLY a valid JSON object with no extra text, no markdown, no explanation.

The JSON must have exactly these keys:
{{
  "name": "worker's full name",
  "skills": ["skill1", "skill2"],
  "experience_years": 0,
  "preferred_role": "their preferred job type",
  "location": "their area in Bengaluru",
  "availability": "full-time/part-time/weekends"
}}

Conversation:
{conversation}"""


def chat_with_ollama(messages: list, timeout: int = CHAT_TIMEOUT) -> str:
    payload = {
        "model": MODEL,
        "messages": messages,
        "stream": False,
        "options": {
            "temperature": 0.7,
            "num_predict": 512,   # cap output length so responses are concise
        }
    }
    response = requests.post(OLLAMA_URL, json=payload, timeout=timeout)
    response.raise_for_status()
    return response.json()["message"]["content"]


def run_interview_turn(conversation_history: list) -> tuple[str, bool]:
    messages = [{"role": "system", "content": INTERVIEW_SYSTEM_PROMPT}]
    messages += [
        {"role": m["role"], "content": m["content"]}
        for m in conversation_history
    ]

    reply = chat_with_ollama(messages)
    is_complete = "[INTERVIEW_COMPLETE]" in reply
    clean_reply = reply.replace("[INTERVIEW_COMPLETE]", "").strip()

    return clean_reply, is_complete


def extract_profile_from_conversation(conversation_history: list) -> dict:
    conversation_text = "\n".join(
        [f"{m['role'].upper()}: {m['content']}" for m in conversation_history]
    )

    messages = [{
        "role": "user",
        "content": PROFILE_EXTRACTION_PROMPT.format(conversation=conversation_text)
    }]

    raw = chat_with_ollama(messages, timeout=60)

    # Strip markdown code fences the model sometimes adds
    raw = raw.strip()
    if raw.startswith("```"):
        parts = raw.split("```")
        raw = parts[1] if len(parts) > 1 else raw
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip()

    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {
            "name": "Unknown",
            "skills": [],
            "experience_years": 0,
            "preferred_role": "General",
            "location": "Bengaluru",
            "availability": "full-time"
        }

from pydantic import BaseModel
from typing import List, Optional

class Message(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class InterviewRequest(BaseModel):
    conversation_history: List[Message]
    session_id: str

class InterviewResponse(BaseModel):
    reply: str
    is_complete: bool
    extracted_profile: Optional[dict] = None

class JobPosting(BaseModel):
    title: str
    description: str
    location: str
    pay_per_day: int

class WorkerProfile(BaseModel):
    session_id: str
    name: str
    skills: List[str]
    experience_years: int
    preferred_role: str
    location: str
    availability: str
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import interview, jobs, chatbot

app = FastAPI(
    title="GigNaukri API",
    description="AI Gig Worker Guidance Platform",
    version="1.0.0"
)

# This solves the CORS issue I warned you about
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(interview.router, prefix="/api", tags=["Interview"])
app.include_router(jobs.router, prefix="/api", tags=["Jobs"])
app.include_router(chatbot.router, prefix="/api", tags=["Chatbot"])

@app.get("/")
def root():
    return {"status": "GigNaukri backend running"}
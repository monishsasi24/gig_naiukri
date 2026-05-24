from fastapi import APIRouter
from models.schemas import JobPosting
from services.vector_store import match_workers_to_job

router = APIRouter()

@router.post("/jobs/match")
async def match_job_to_workers(job: JobPosting):
    job_text = f"{job.title} in {job.location}. {job.description}"
    matches = match_workers_to_job(job_text)
    return {
        "job": job.dict(),
        "matched_workers": matches,
        "total_matches": len(matches)
    }
import chromadb
import requests
import json

client = chromadb.PersistentClient(path="./chroma_data")
workers_collection = client.get_or_create_collection(
    name="worker_profiles",
    metadata={"hnsw:space": "cosine"}
)

def get_embedding(text: str) -> list:
    response = requests.post(
        "http://localhost:11434/api/embeddings",
        json={"model": "nomic-embed-text", "prompt": text},
        timeout=30
    )
    return response.json()["embedding"]


def save_worker_profile(profile: dict):
    # Create a text representation for embedding
    profile_text = f"""
    Name: {profile.get('name')}
    Skills: {', '.join(profile.get('skills', []))}
    Experience: {profile.get('experience_years')} years
    Role: {profile.get('preferred_role')}
    Location: {profile.get('location')}
    Availability: {profile.get('availability')}
    """.strip()
    
    embedding = get_embedding(profile_text)
    session_id = profile.get("session_id", "unknown")
    
    workers_collection.upsert(
        ids=[session_id],
        embeddings=[embedding],
        documents=[profile_text],
        metadatas=[profile]
    )
    return True


def match_workers_to_job(job_description: str, n_results: int = 5) -> list:
    embedding = get_embedding(job_description)
    
    results = workers_collection.query(
        query_embeddings=[embedding],
        n_results=min(n_results, workers_collection.count() or 1)
    )
    
    matched = []
    for i, doc in enumerate(results["documents"][0]):
        matched.append({
            "profile_text": doc,
            "metadata": results["metadatas"][0][i],
            "similarity_score": round(
                1 - results["distances"][0][i], 3
            )
        })
    return matched
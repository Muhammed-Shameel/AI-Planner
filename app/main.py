from fastapi import FastAPI
from app.routes import api
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="AI Study Planner",
    version="1.0.0"
)

app.include_router(api.router, prefix="/api")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "ok"}


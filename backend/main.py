from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from database import engine
from routers import ai_suggestions, auth, fixed_blocks, scheduling, tasks

app = FastAPI(title="Task Automation Manager")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8081", "http://127.0.0.1:8081"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "API is running"}

@app.get("/health/db")
def check_database():
    with engine.connect() as connection:
        database_name = connection.execute(
            text("SELECT current_database()")
        ).scalar_one()

    return {"status": "connected", "database": database_name}

app.include_router(tasks.router)
app.include_router(ai_suggestions.router)
app.include_router(fixed_blocks.router)
app.include_router(scheduling.router)
app.include_router(auth.router)

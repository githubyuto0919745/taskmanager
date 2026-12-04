from fastapi import FastAPI
from sqlalchemy import text

from database import engine
from routers import fixed_blocks, scheduling, tasks

app = FastAPI(title="Task Automation Manager")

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
app.include_router(fixed_blocks.router)
app.include_router(scheduling.router)

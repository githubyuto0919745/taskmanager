# Task Automation Manager

A task manager that helps users plan work around deadlines and existing commitments. It combines task management, a weekly calendar, automatic scheduling, and AI-generated task ideas.

## Features

- Create, edit, complete, and delete tasks with categories, priorities, deadlines, and estimated durations.
- Add fixed calendar events, including daily or weekly repeats.
- Generate work sessions around fixed events and existing planned sessions.
- View tasks, deadlines, and schedules in a weekly calendar; filter tasks by category and status.
- Get up to two OpenAI task suggestions from a goal and target deadline. Suggestions are drafts until the user saves a task.
- Register and sign in with credential-based authentication.

## Database ERD

![Entity relationship diagram for the current database schema](TaskManager.png)

## Technology

- **Frontend:** React Native, Expo, Expo Router, TypeScript, and React Native Web
- **Backend:** Python and FastAPI
- **Database:** PostgreSQL
- **AI:** OpenAI API, called from the backend

```text
Browser -> Expo frontend -> FastAPI -> PostgreSQL
                             FastAPI -> OpenAI API for suggestions
```

## Automatic scheduling

The scheduler uses deterministic backend logic, not AI. It finds gaps between fixed events and already accepted sessions during the daily **9 a.m. to 9 p.m.** work window. It orders tasks by deadline, then priority, and places up to **60 minutes** of work in each gap without scheduling past a task's deadline. Any work that cannot fit is reported as unscheduled.

## AI suggestions

The user submits a goal and target deadline. The backend asks OpenAI for up to two task ideas and validates the response. The user reviews a suggestion before it is saved. Suggestions do not check the user's existing tasks or calendar; the scheduler checks availability afterward.

## Run locally

After installing the dependencies, with PostgreSQL running, the database initialized from `schema.sql`, and the root `.env` configured, start the backend and frontend in separate terminals. Activate the project's Python virtual environment before starting the backend.

```powershell
.\.venv\Scripts\Activate.ps1
cd backend
python -m uvicorn main:app --reload
```

```powershell
cd frontend
npm run web
```

Open the local URL printed by Expo. Keep both terminals open while using the app.

## Database and next steps

The complete schema for a new database is in `schema.sql`; incremental updates are in `backend/migrations/`. Possible future improvements include configurable work hours, calendar-aware AI suggestions, overnight recurring blocks, and external calendar synchronization.

# TaskAutomatedManager

## Purpose
Managing tasks and schedules can take time, especially when users need to consider deadlines, priorities, estimated work time, and existing commitments. This project helps users organize tasks and automatically schedules work into available calendar time.


## Goal
Build a task management system that lets users create and manage tasks, record busy times, and see work sessions on the calendar. The scheduler uses each task’s priority, deadline, and estimated duration to find available time, avoids fixed schedules, and splits longer work into sessions of up to 60 minutes.

## Current ERD

![Entity relationship diagram for the current database schema](TaskManager.png)

## System Design

The application will use React Native for the frontend, Python with FastAPI for the backend, and PostgreSQL for the database.

Architecture: User → React Native → FastAPI → PostgreSQL

The frontend will send requests to the FastAPI backend. The backend will manage tasks and fixed blocks, calculate available time gaps, generate planned blocks, and save the results in PostgreSQL.

### Technologies

Frontend: React Native with JavaScript

Backend: Python with FastAPI

Database: PostgreSQL

Communication: REST API


## Initial Daily Goals

### Day 1 — Setup and design (8 hours)

- Set up the project environment.

- Finalize the ERD.

- Configure PostgreSQL and FastAPI.

### Day 2 — Database and task APIs (8 hours)

- Create database tables.

- Build task management APIs.

- Implement task creation, editing, and deletion.

### Day 3 — Frontend task management (8 hours)

- Build the frontend.

- Create the task list and task forms.

- Connect the frontend to the backend.

### Day 4 — Calendar and scheduling (8 hours)

- Build the calendar view.

- Add fixed calendar events.

- Implement basic automatic scheduling.

### Day 5 — Integration and presentation (8 hours)

- Connect the task list and calendar.

- Check task management and scheduling.

- Fix bugs and prepare for deployment.

### Future Improvements

- Support real-time collaboration.

- Allow users to share schedules with others.

## Database migrations

For an existing database, apply `backend/migrations/002_task_categories.sql`,
`backend/migrations/003_fixed_block_recurrence.sql`, and then
`backend/migrations/004_fixed_block_categories.sql`, followed by
`backend/migrations/005_multi_session_planning.sql` and
`backend/migrations/006_recurring_tasks.sql`. New databases should use
`schema.sql`. Fixed schedules and tasks can repeat daily or on selected
weekdays. Repeating tasks create separate due-date occurrences; the app
materializes them 60 days ahead when tasks load or planning runs, with
generation capped at one year per request. AI task suggestions carry the goal
deadline into the repeat end-date field as an editable default. Repeating fixed
schedules use a start and end time on the same date; the optional last repeat
date controls how long the series continues.

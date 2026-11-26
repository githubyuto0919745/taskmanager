# TaskAutomatedManager

## Purpose
Managing tasks and schedules can take time, especially when users need to consider deadlines, priorities, estimated work time, and existing commitments. This project will help users organize tasks and automatically suggest when to work on them.


## Goal
Build a task management system that lets users create and manage tasks, record busy times, and generate an editable schedule. The system will use each task’s priority, deadline, and estimated duration to find suitable time slots.

## Initial ERD

![Initial ERD](TaskManager.png)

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

- Add AI-assisted task suggestions using the OpenAI API.

- Support real-time collaboration.

- Allow users to share schedules with others.
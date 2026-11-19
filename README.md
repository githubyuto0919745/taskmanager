# TaskAutomatedmanager

## Purpose
The purpose of this project is to reduce repetitive work involved in managing schedules. Automated task scheduling can save time by helping users prioritize tasks and determine the best time slots for each task.


## Goal
The main goal of this project is to build a system that automatically schedules tasks while allowing users to edit, delete, and manage them as needed.

## Initial ERD

![Initial ERD](schema.png)

System Design

The application will use React Native for the frontend, Python with FastAPI for the backend, and PostgreSQL for the database.

User → React Native → FastAPI → PostgreSQL

The backend will process tasks and automatically generate schedules based on deadlines, priorities, estimated durations, and available time.

Technologies

Frontend: JavaScript, React Native

Backend: Python, FastAPI

Database: PostgreSQL

API: REST API

## Initial Daily Goals

### Day 1 (8 Hours)

- Set up the project environment.

- Finalize the ERD.

- Configure PostgreSQL and FastAPI.

### Day 2 (8 hours)

- Create database tables.

- Build task management APIs.

- Implement task creation, editing, and deletion.

### Day 3 (8 hours)

- Build the frontend.

- Create the task list and task forms.

- Connect the frontend to the backend.

### Day 4 (8 hours)

- Build the calendar view.

- Add fixed calendar events.

- Implement basic automatic scheduling.

### Day 5 (8 hours)

- Connect the task list and calendar.

- Test scheduling and task management.

- Fix bugs and prepare for deployment.

- Future Improvements

- Add an AI assistant using the OpenAI API.

- Support real-time collaboration.

- Allow users to share schedules with others.
# Final Project Report: Task Automation Manager

## Summary

Task Automation Manager helps users organize tasks by category and status, track fixed calendar commitments, and automatically place work into available time before deadlines. It also uses OpenAI to suggest tasks from a user's goal and target deadline.

## Repository

[Task Automation Manager on GitHub](https://github.com/githubyuto0919745/taskmanager)

## Diagrams

### Database ERD

![Current database schema ERD](TaskManager.png)

### Application architecture

```mermaid
flowchart LR
    U[User in browser] --> F[Expo and React Native frontend]
    F -->|REST requests| B[FastAPI backend]
    B -->|Read and write| D[(PostgreSQL)]
    B -->|Task suggestions| A[OpenAI API]
```

## Demo video or GIF

[Watch the project demo](GIF.mp4)


## What I learned

1. I learned how to connect a FastAPI backend to PostgreSQL and build endpoints that validate requests and read and write persistent data.
2. I learned how to model fixed events as time intervals, find the open gaps between them, and schedule task work in sessions while respecting deadlines and priorities.
3. I learned why passwords should not be stored as plain text and how salted password hashes and expiring session tokens help protect user accounts.

## AI integration

The user enters a goal and deadline. The backend asks OpenAI for up to two task suggestions, validates them, and returns them as drafts. A suggestion is saved only after the user reviews and adds it. The scheduler separately checks actual calendar availability.

## How I used AI to build the project

I used AI as a design and coding assistant, especially for the frontend design and calendar. I also discussed the scheduling algorithm with AI and used its guidance while setting up the frontend, backend, and OpenAI integration.

## Why this project interests me

I have struggled to keep track of tasks and completed work in Google Calendar. I wanted one place to organize tasks, filter them, and find time for them around my commitments.

## Technical considerations

- **Failover:** This local prototype has no automatic database failover. If PostgreSQL is unavailable, database-backed features stop working; if OpenAI is unavailable, only AI suggestions are affected.
- **Scaling and performance:** The app has not been load-tested. It uses database indexes for planned blocks and recurring task occurrences, but has no production scaling setup.
- **Authentication:** Passwords use salted PBKDF2-HMAC-SHA256 hashes. The backend stores a hash of each expiring session token; the frontend sends the token as a Bearer token.
- **Concurrency:** Database writes use transactions. Accepting a planned session locks the related task and schedule rows and checks for conflicts. The app has not been stress-tested for concurrent users.

## Project time

The project log records **37 hours**: [`projectLog.md`](projectLog.md).

## Permission to share as a future example

No, don't share.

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

### 1. Backend development with FastAPI and PostgreSQL

I learned how to build a backend using FastAPI and connect it to a PostgreSQL database. In this project, I created API endpoints for different queries and functions, which allowed the frontend to communicate with the backend. Since I had previously used tRPC, working with FastAPI was a good opportunity to revisit how API requests work in a different environment. I gained a better understanding of how the backend validates incoming requests, processes data, and reads from and writes to persistent storage. It was especially valuable to see how the frontend and Python backend communicate and work together in an actual application.

### 2. Scheduling algorithms and database operations

One of the most interesting things I learned was how to develop the automatic scheduling algorithm. I learned how to represent calendar events as time intervals and use loops and conditional logic to find available time gaps between existing commitments. Then, I used those available time slots to schedule task sessions while considering deadlines and priorities. One of the most enjoyable challenges was figuring out how the algorithm should work step by step, including what information needed to be stored in the database, when to retrieve it, and how to use that information to calculate available time. This helped me understand how algorithm design, database operations, and application logic work together to create an automated system.

### 3. Authentication and account security

I learned why storing passwords as plain text is unsafe and how to protect user accounts using salted password hashes. I implemented PBKDF2-HMAC-SHA256 to hash passwords before storing them in the database. I also learned how expiring session tokens work and how the backend can verify a user's identity without storing the original session token. This gave me a better understanding of how authentication and security are implemented in a real application.

### 4. OpenAI API integration

I learned how to connect an application to the OpenAI API using an API key. In this project, users enter a goal and deadline, and the backend sends that information to OpenAI with a prompt asking it to generate relevant task suggestions. I also learned how to structure the prompt and handle the AI response so that the application receives suggestions in the expected format. This was a good introduction to integrating an external AI service into an application and using its responses as part of an actual workflow.

### 5. Frontend design and development challenges

I also gained experience designing and building the frontend, especially the calendar interface. I realized that creating a clean and easy-to-use interface is more challenging than I initially expected. Although I was able to implement the main functionality, I did not have enough time to explore other frontend frameworks or tools that might help create a more organized and maintainable UI. For example, I would like to explore Angular and other frontend development approaches in the future. This project helped me recognize that frontend design and user experience require as much consideration as backend functionality.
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

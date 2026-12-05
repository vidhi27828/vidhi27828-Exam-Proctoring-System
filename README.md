# ProctorAI 2.0

A three-role online examination and remote proctoring platform built with React, Vite, FastAPI, SQLAlchemy, and SQLite.

## Roles

- **Admin**: reviews sessions and violation evidence.
- **Faculty**: creates examinations, adds MCQ questions, and assigns exams to students.
- **Student**: views assigned exams, completes a pre-exam verification, and takes examinations.

## Run the application

From the project root:

```powershell
cd backend/app
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

- Frontend: http://localhost:5173
- FastAPI docs: http://127.0.0.1:8000/docs

## Faculty workflow

1. Open the login page.
2. Sign in with the `faculty` role.
3. Create an examination in the Faculty Console.
4. Select the created examination.
5. Add MCQ questions.
6. Enter comma-separated student usernames to assign the examination.

## Student workflow

1. Sign in with the `student` role.
2. Open the assigned examination card.
3. Complete the pre-exam camera and microphone verification.
4. Start the monitored examination.

## Admin workflow

1. Sign in with the `admin` role.
2. Open a student exam record.
3. Review the violation timeline.
4. Approve or reject each incident.

AI-generated incidents are presented as review evidence. They must not automatically determine student guilt.

## Validation

```powershell
cd frontend
npm run build
```

```powershell
cd backend/app
python -m compileall -q .
```

## Demonstration accounts

No accounts are pre-seeded except accounts created during local use. Use the registration page to create a student or faculty account. Sign in as `admin` by registering an account with the admin role where permitted, or use an existing admin account.

## Current implementation status

Implemented:

- Three-role registration and login routing
- Persisted password hashing and signed expiring login tokens
- Protected React role routes
- Faculty exam creation and question management APIs
- Student exam assignment and assigned-exam cards
- Pre-exam verification and full-screen monitoring
- Database-backed exam questions
- MCQ navigation, review flags, and local answer auto-save
- Automatic score, percentage, and grade calculation
- Result publishing APIs and student result history
- Timestamped violation records, severity, and webcam evidence
- Admin approve/reject review flow
- COCO-SSD person and mobile-phone detection in the browser
- Tab, full-screen, focus, and network monitoring events
- WebSocket violation notifications for admin dashboards
- Live faculty session and admin user management APIs

Production-hardening items:

- Move the development auth secret to an environment variable
- Validate signed bearer tokens on every protected backend API
- Add real MediaPipe gaze/head-pose verification
- Replace demo audio detection with measured Web Audio voice-activity thresholds
- Add CSV/Excel question import and descriptive-answer evaluation
- Add PDF report generation and evidence retention policies
- Replace SQLite with a managed database for deployment

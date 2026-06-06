from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import json
import datetime
import models
from database import engine, SessionLocal, Base

app = FastAPI(title='AegisEye API')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['http://localhost:5173'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

class LoginRequest(BaseModel):
    username: str
    role: str = 'student'

class LoginResponse(BaseModel):
    token: str
    username: str
    role: str

class StartExamRequest(BaseModel):
    username: str
    exam_id: Optional[int] = 1

class SubmitExamRequest(BaseModel):
    username: str
    exam_id: int
    warnings: int = 0
    answers: dict = {}

@app.on_event('startup')
def on_startup():
    Base.metadata.create_all(bind=engine)

@app.post('/api/auth/login', response_model=LoginResponse)
def login(payload: LoginRequest):
    if payload.role not in ('student', 'admin'):
        raise HTTPException(status_code=400, detail='Role must be student or admin')

    token = f'demo-token-{payload.username}'
    return LoginResponse(token=token, username=payload.username, role=payload.role)

@app.post('/api/exams/start')
def start_exam(payload: StartExamRequest):
    db = SessionLocal()
    try:
        student = db.query(models.User).filter(models.User.username == payload.username).first()
        if not student:
            student = models.User(
                username=payload.username,
                email=f'{payload.username}@example.com',
                hashed_password='demo',
                role='student',
            )
            db.add(student)
            db.commit()
            db.refresh(student)

        exam = db.query(models.Exam).filter(models.Exam.id == payload.exam_id).first()
        if not exam:
            exam = db.query(models.Exam).first()
        if not exam:
            exam = models.Exam(
                title='AI Ethics Assessment',
                description='Demo AI proctoring exam',
                duration_minutes=30,
            )
            db.add(exam)
            db.commit()
            db.refresh(exam)

        session = models.ExamSession(
            student_id=student.id,
            exam_id=exam.id,
            status='ONGOING',
        )
        db.add(session)
        db.commit()
        db.refresh(session)

        return {
            'id': session.id,
            'examId': exam.id,
            'examTitle': exam.title,
            'status': session.status,
            'startedAt': session.start_time.isoformat(),
        }
    finally:
        db.close()

@app.post('/api/exams/submit')
def submit_exam(payload: SubmitExamRequest):
    db = SessionLocal()
    try:
        student = db.query(models.User).filter(models.User.username == payload.username).first()
        if not student:
            raise HTTPException(status_code=404, detail='Student not found')

        session = (
            db.query(models.ExamSession)
            .filter(models.ExamSession.student_id == student.id)
            .filter(models.ExamSession.exam_id == payload.exam_id)
            .filter(models.ExamSession.status == 'ONGOING')
            .order_by(models.ExamSession.start_time.desc())
            .first()
        )
        if not session:
            raise HTTPException(status_code=404, detail='No active exam session found')

        session.end_time = datetime.datetime.utcnow()
        session.answers = json.dumps(payload.answers)
        session.integrity_score = max(0, 100 - payload.warnings * 10)
        session.status = 'SUSPICIOUS' if payload.warnings >= 5 else 'COMPLETED'
        db.commit()
        db.refresh(session)

        return {
            'id': session.id,
            'status': session.status,
            'integrityScore': session.integrity_score,
            'completedAt': session.end_time.isoformat(),
        }
    finally:
        db.close()

@app.get('/api/stats/student')
def student_stats(username: Optional[str] = None):
    if not username:
        return {
            'currentExam': 'AI Ethics Assessment',
            'timeRemaining': '29m 12s',
            'integrityScore': '100%',
            'proctorStatus': 'Ready',
        }

    db = SessionLocal()
    try:
        student = db.query(models.User).filter(models.User.username == username).first()
        if not student:
            raise HTTPException(status_code=404, detail='Student not found')

        sessions = (
            db.query(models.ExamSession)
            .filter(models.ExamSession.student_id == student.id)
            .order_by(models.ExamSession.start_time.desc())
            .all()
        )

        history = [
            {
                'id': session.id,
                'title': session.exam.title,
                'status': session.status,
                'integrityScore': session.integrity_score,
                'startedAt': session.start_time.isoformat(),
                'completedAt': session.end_time.isoformat() if session.end_time else None,
            }
            for session in sessions
        ]

        current_session = next((s for s in sessions if s.status == 'ONGOING'), sessions[0] if sessions else None)

        return {
            'currentExam': current_session.exam.title if current_session else 'No active exam',
            'timeRemaining': 'N/A' if not current_session else f'{current_session.exam.duration_minutes} minutes',
            'integrityScore': f'{current_session.integrity_score}%',
            'proctorStatus': current_session.status if current_session else 'Ready',
            'history': history,
        }
    finally:
        db.close()

@app.get('/api/stats/admin')
def admin_stats():
    return {
        'activeExams': 4,
        'studentsOnline': 128,
        'flaggedSessions': 2,
        'systemHealth': 'Normal',
    }

@app.get('/api/admin/sessions')
def admin_sessions():
    db = SessionLocal()
    try:
        sessions = (
            db.query(models.ExamSession)
            .order_by(models.ExamSession.start_time.desc())
            .all()
        )

        return [
            {
                'id': session.id,
                'student': session.student.username,
                'title': session.exam.title,
                'status': session.status,
                'integrityScore': session.integrity_score,
                'startedAt': session.start_time.isoformat(),
                'completedAt': session.end_time.isoformat() if session.end_time else None,
            }
            for session in sessions
        ]
    finally:
        db.close()

@app.get('/api/exams')
def list_exams():
    return [
        {'id': 1, 'title': 'AI Ethics Assessment', 'durationMinutes': 30},
        {'id': 2, 'title': 'Computer Vision Proctoring Demo', 'durationMinutes': 45},
    ]

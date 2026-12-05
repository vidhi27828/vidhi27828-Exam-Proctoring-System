from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import json
import datetime
import hashlib
import hmac
import secrets
import base64
import time
import models
from database import engine, SessionLocal, Base

app = FastAPI(title='AegisEye API')

class ProctorConnections:
    def __init__(self):
        self.active = set()

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active.add(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active.discard(websocket)

    async def broadcast(self, payload: dict):
        disconnected = []
        for websocket in list(self.active):
            try:
                await websocket.send_json(payload)
            except Exception:
                disconnected.append(websocket)
        for websocket in disconnected:
            self.disconnect(websocket)

proctor_connections = ProctorConnections()

@app.websocket('/ws/proctor')
async def proctor_socket(websocket: WebSocket):
    await proctor_connections.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        proctor_connections.disconnect(websocket)

AUTH_SECRET = 'proctorai-development-secret-change-in-production'

def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode(), salt=salt.encode(), n=2**14, r=8, p=1).hex()
    return f'scrypt:{salt}:{digest}'

def verify_password(password: str, stored: str) -> bool:
    try:
        algorithm, salt, digest = stored.split(':', 2)
        if algorithm != 'scrypt':
            return False
        candidate = hashlib.scrypt(password.encode(), salt=salt.encode(), n=2**14, r=8, p=1).hex()
        return hmac.compare_digest(candidate, digest)
    except (ValueError, TypeError):
        return False

def create_token(username: str, role: str) -> str:
    expires = int(time.time()) + 8 * 60 * 60
    payload = base64.urlsafe_b64encode(json.dumps({'sub': username, 'role': role, 'exp': expires}).encode()).decode().rstrip('=')
    signature = hmac.new(AUTH_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f'{payload}.{signature}'

app.add_middleware(
    CORSMiddleware,
    allow_origins=['http://localhost:5173'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

class LoginRequest(BaseModel):
    username: str
    password: str = 'demo123'
    role: str = 'student'

class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str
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

class ViolationRequest(BaseModel):
    session_id: int
    violation_type: str
    message: str
    severity: str = 'MEDIUM'
    confidence_score: float = 1.0
    duration_seconds: int = 0
    screenshot_base64: Optional[str] = None

class ViolationReviewRequest(BaseModel):
    review_status: str

class ExamRequest(BaseModel):
    title: str
    description: Optional[str] = None
    subject: str
    duration_minutes: int = 30
    total_marks: int = 100
    difficulty: str = 'Medium'
    status: str = 'DRAFT'
    scheduled_at: Optional[str] = None
    faculty_username: str

class QuestionRequest(BaseModel):
    exam_id: int
    text: str
    options: list[str]
    correct_option_index: int
    question_type: str = 'MCQ'
    marks: int = 1

class AssignmentRequest(BaseModel):
    exam_id: int
    student_usernames: list[str]

class ExamUpdateRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    subject: Optional[str] = None
    duration_minutes: Optional[int] = None
    total_marks: Optional[int] = None
    difficulty: Optional[str] = None
    status: Optional[str] = None
    scheduled_at: Optional[str] = None

class QuestionUpdateRequest(BaseModel):
    text: Optional[str] = None
    options: Optional[list[str]] = None
    correct_option_index: Optional[int] = None
    question_type: Optional[str] = None
    marks: Optional[int] = None

class UserRoleRequest(BaseModel):
    role: str

@app.on_event('startup')
def on_startup():
    Base.metadata.create_all(bind=engine)

    # Add columns for databases created before violation review fields existed.
    from sqlalchemy import text
    with engine.begin() as connection:
        columns = {
            row[1]
            for row in connection.execute(text('PRAGMA table_info(violation_logs)')).fetchall()
        }
        migrations = {
            'severity': "ALTER TABLE violation_logs ADD COLUMN severity VARCHAR DEFAULT 'MEDIUM' NOT NULL",
            'duration_seconds': 'ALTER TABLE violation_logs ADD COLUMN duration_seconds INTEGER DEFAULT 0',
            'evidence_reference': 'ALTER TABLE violation_logs ADD COLUMN evidence_reference VARCHAR',
            'review_status': "ALTER TABLE violation_logs ADD COLUMN review_status VARCHAR DEFAULT 'PENDING' NOT NULL",
        }
        for column, statement in migrations.items():
            if column not in columns:
                connection.execute(text(statement))

        exam_columns = {
            row[1]
            for row in connection.execute(text('PRAGMA table_info(exams)')).fetchall()
        }
        user_columns = {
            row[1]
            for row in connection.execute(text('PRAGMA table_info(users)')).fetchall()
        }
        if 'password_hash' not in user_columns:
            connection.execute(text('ALTER TABLE users ADD COLUMN password_hash VARCHAR'))

        session_columns = {
            row[1]
            for row in connection.execute(text('PRAGMA table_info(exam_sessions)')).fetchall()
        }
        session_migrations = {
            'score': 'ALTER TABLE exam_sessions ADD COLUMN score FLOAT DEFAULT 0',
            'percentage': 'ALTER TABLE exam_sessions ADD COLUMN percentage FLOAT DEFAULT 0',
            'grade': 'ALTER TABLE exam_sessions ADD COLUMN grade VARCHAR',
            'result_published': 'ALTER TABLE exam_sessions ADD COLUMN result_published BOOLEAN DEFAULT 0',
        }
        for column, statement in session_migrations.items():
            if column not in session_columns:
                connection.execute(text(statement))

        exam_migrations = {
            'subject': 'ALTER TABLE exams ADD COLUMN subject VARCHAR',
            'total_marks': 'ALTER TABLE exams ADD COLUMN total_marks INTEGER DEFAULT 100',
            'difficulty': "ALTER TABLE exams ADD COLUMN difficulty VARCHAR DEFAULT 'Medium'",
            'status': "ALTER TABLE exams ADD COLUMN status VARCHAR DEFAULT 'DRAFT'",
            'scheduled_at': 'ALTER TABLE exams ADD COLUMN scheduled_at DATETIME',
            'faculty_id': 'ALTER TABLE exams ADD COLUMN faculty_id INTEGER',
        }
        for column, statement in exam_migrations.items():
            if column not in exam_columns:
                connection.execute(text(statement))

        question_columns = {
            row[1]
            for row in connection.execute(text('PRAGMA table_info(questions)')).fetchall()
        }
        question_migrations = {
            'question_type': "ALTER TABLE questions ADD COLUMN question_type VARCHAR DEFAULT 'MCQ'",
            'marks': 'ALTER TABLE questions ADD COLUMN marks INTEGER DEFAULT 1',
        }
        for column, statement in question_migrations.items():
            if column not in question_columns:
                connection.execute(text(statement))

@app.post('/api/auth/register', response_model=LoginResponse)
def register(payload: RegisterRequest):
    if payload.role not in ('student', 'faculty', 'admin'):
        raise HTTPException(status_code=400, detail='Role must be student, faculty or admin')
    if len(payload.password) < 8:
        raise HTTPException(status_code=400, detail='Password must be at least 8 characters')

    db = SessionLocal()
    try:
        existing = db.query(models.User).filter(
            (models.User.username == payload.username) | (models.User.email == payload.email)
        ).first()
        if existing:
            raise HTTPException(status_code=409, detail='Username or email already exists')

        user = models.User(
            username=payload.username,
            email=payload.email,
            hashed_password='scrypt-managed',
            password_hash=hash_password(payload.password),
            role=payload.role,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return LoginResponse(token=create_token(user.username, user.role), username=user.username, role=user.role)
    finally:
        db.close()

@app.post('/api/auth/login', response_model=LoginResponse)
def login(payload: LoginRequest):
    if payload.role not in ('student', 'faculty', 'admin'):
        raise HTTPException(status_code=400, detail='Role must be student, faculty or admin')

    db = SessionLocal()
    try:
        user = db.query(models.User).filter(models.User.username == payload.username).first()
        if not user:
            raise HTTPException(status_code=401, detail='Invalid username or password')
        if user.password_hash:
            if not verify_password(payload.password, user.password_hash):
                raise HTTPException(status_code=401, detail='Invalid username or password')
        elif payload.password != 'demo123':
            raise HTTPException(status_code=401, detail='Invalid username or password')
        elif not user.password_hash:
            user.password_hash = hash_password(payload.password)
            db.commit()

        if user.role != payload.role:
            raise HTTPException(status_code=403, detail=f'This account is registered as {user.role}')

        return LoginResponse(token=create_token(user.username, user.role), username=user.username, role=user.role)
    finally:
        db.close()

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
            'questions': [
                {
                    'id': question.id,
                    'text': question.text,
                    'options': json.loads(question.options),
                    'marks': question.marks,
                    'questionType': question.question_type,
                }
                for question in exam.questions
            ],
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

        mcq_answers = payload.answers.get('mcqAnswers', {}) if isinstance(payload.answers, dict) else {}
        earned_marks = 0.0
        for question in session.exam.questions:
            selected = mcq_answers.get(str(question.id))
            if selected is not None and int(selected) == question.correct_option_index:
                earned_marks += question.marks

        session.score = earned_marks
        total_marks = sum(question.marks for question in session.exam.questions)
        if total_marks == 0:
            session.percentage = 0.0
        else:
            session.percentage = round((earned_marks / total_marks) * 100, 2)

        percentage = session.percentage
        session.grade = 'A+' if percentage >= 90 else 'A' if percentage >= 80 else 'B' if percentage >= 70 else 'C' if percentage >= 60 else 'D' if percentage >= 50 else 'F'
        db.commit()
        db.refresh(session)

        return {
            'id': session.id,
            'status': session.status,
            'integrityScore': session.integrity_score,
            'score': session.score,
            'percentage': session.percentage,
            'grade': session.grade,
            'completedAt': session.end_time.isoformat(),
        }
    finally:
        db.close()

@app.post('/api/violations')
async def record_violation(payload: ViolationRequest):
    db = SessionLocal()
    try:
        session = db.query(models.ExamSession).filter(models.ExamSession.id == payload.session_id).first()
        if not session:
            raise HTTPException(status_code=404, detail='Exam session not found')

        violation = models.ViolationLog(
            session_id=payload.session_id,
            violation_type=payload.violation_type,
            message=payload.message,
            severity=payload.severity.upper(),
            confidence_score=payload.confidence_score,
            duration_seconds=payload.duration_seconds,
            screenshot_base64=payload.screenshot_base64,
            evidence_reference=f'session-{payload.session_id}-webcam',
            review_status='PENDING',
        )
        db.add(violation)
        db.commit()
        db.refresh(violation)
        await proctor_connections.broadcast({
            'type': 'violation',
            'sessionId': payload.session_id,
            'violationId': violation.id,
            'severity': violation.severity,
            'message': violation.message,
        })
        return {
            'id': violation.id,
            'timestamp': violation.timestamp.isoformat(),
            'reviewStatus': violation.review_status,
        }
    finally:
        db.close()

@app.patch('/api/violations/{violation_id}/review')
def review_violation(violation_id: int, payload: ViolationReviewRequest):
    if payload.review_status not in ('PENDING', 'APPROVED', 'REJECTED'):
        raise HTTPException(status_code=400, detail='Review status must be PENDING, APPROVED or REJECTED')

    db = SessionLocal()
    try:
        violation = db.query(models.ViolationLog).filter(models.ViolationLog.id == violation_id).first()
        if not violation:
            raise HTTPException(status_code=404, detail='Violation not found')
        violation.review_status = payload.review_status
        db.commit()
        db.refresh(violation)
        return {'id': violation.id, 'reviewStatus': violation.review_status}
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
                'score': session.score,
                'percentage': session.percentage,
                'grade': session.grade,
                'published': session.result_published,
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
    db = SessionLocal()
    try:
        active = db.query(models.ExamSession).filter(models.ExamSession.status == 'ONGOING').count()
        published = db.query(models.ExamSession).filter(models.ExamSession.result_published == True).count()
        flagged = db.query(models.ViolationLog).filter(models.ViolationLog.review_status == 'APPROVED').count()
        students = db.query(models.User).filter(models.User.role == 'student').count()
        return {
            'activeExams': active,
            'studentsOnline': students,
            'publishedResults': published,
            'flaggedSessions': flagged,
            'systemHealth': 'Normal',
        }
    finally:
        db.close()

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
                'violations': [
                    {
                        'id': violation.id,
                        'timestamp': violation.timestamp.isoformat(),
                        'type': violation.violation_type,
                        'message': violation.message,
                        'severity': violation.severity,
                        'confidenceScore': violation.confidence_score,
                        'evidenceReference': violation.evidence_reference,
                        'screenshotBase64': violation.screenshot_base64,
                        'reviewStatus': violation.review_status,
                    }
                    for violation in sorted(session.violations, key=lambda item: item.timestamp, reverse=True)
                ],
            }
            for session in sessions
        ]
    finally:
        db.close()

@app.patch('/api/faculty/exams/{exam_id}')
def update_faculty_exam(exam_id: int, payload: ExamUpdateRequest):
    db = SessionLocal()
    try:
        exam = db.query(models.Exam).filter(models.Exam.id == exam_id).first()
        if not exam:
            raise HTTPException(status_code=404, detail='Exam not found')
        for field, value in payload.dict(exclude_unset=True).items():
            if field == 'scheduled_at' and value:
                try:
                    value = datetime.datetime.fromisoformat(value.replace('Z', '+00:00'))
                except ValueError:
                    raise HTTPException(status_code=400, detail='Invalid scheduled_at date')
            if field == 'status' and value:
                value = value.upper()
            setattr(exam, field, value)
        db.commit()
        db.refresh(exam)
        return {'id': exam.id, 'title': exam.title, 'status': exam.status}
    finally:
        db.close()

@app.delete('/api/faculty/exams/{exam_id}')
def delete_faculty_exam(exam_id: int):
    db = SessionLocal()
    try:
        exam = db.query(models.Exam).filter(models.Exam.id == exam_id).first()
        if not exam:
            raise HTTPException(status_code=404, detail='Exam not found')
        db.delete(exam)
        db.commit()
        return {'deleted': True, 'id': exam_id}
    finally:
        db.close()

@app.patch('/api/faculty/questions/{question_id}')
def update_faculty_question(question_id: int, payload: QuestionUpdateRequest):
    db = SessionLocal()
    try:
        question = db.query(models.Question).filter(models.Question.id == question_id).first()
        if not question:
            raise HTTPException(status_code=404, detail='Question not found')
        updates = payload.dict(exclude_unset=True)
        if 'options' in updates:
            question.options = json.dumps(updates.pop('options'))
        if 'correct_option_index' in updates:
            index = updates.pop('correct_option_index')
            options = json.loads(question.options)
            if index < 0 or index >= len(options):
                raise HTTPException(status_code=400, detail='Correct option index is outside the options list')
            question.correct_option_index = index
        for field, value in updates.items():
            setattr(question, field, value)
        db.commit()
        db.refresh(question)
        return {'id': question.id, 'text': question.text}
    finally:
        db.close()

@app.delete('/api/faculty/questions/{question_id}')
def delete_faculty_question(question_id: int):
    db = SessionLocal()
    try:
        question = db.query(models.Question).filter(models.Question.id == question_id).first()
        if not question:
            raise HTTPException(status_code=404, detail='Question not found')
        db.delete(question)
        db.commit()
        return {'deleted': True, 'id': question_id}
    finally:
        db.close()

@app.patch('/api/results/{session_id}/publish')
def publish_exam_result(session_id: int):
    db = SessionLocal()
    try:
        session = db.query(models.ExamSession).filter(models.ExamSession.id == session_id).first()
        if not session:
            raise HTTPException(status_code=404, detail='Exam session not found')
        session.result_published = True
        db.commit()
        db.refresh(session)
        return {'id': session.id, 'published': True, 'grade': session.grade, 'percentage': session.percentage}
    finally:
        db.close()

@app.get('/api/faculty/sessions')
def faculty_sessions():
    db = SessionLocal()
    try:
        sessions = db.query(models.ExamSession).order_by(models.ExamSession.start_time.desc()).all()
        return [
            {
                'id': session.id,
                'student': session.student.username,
                'exam': session.exam.title,
                'status': session.status,
                'integrityScore': session.integrity_score,
                'violationCount': len(session.violations),
                'startedAt': session.start_time.isoformat(),
            }
            for session in sessions
        ]
    finally:
        db.close()

@app.get('/api/admin/users')
def admin_users():
    db = SessionLocal()
    try:
        users = db.query(models.User).order_by(models.User.id.asc()).all()
        return [
            {'id': user.id, 'username': user.username, 'email': user.email, 'role': user.role}
            for user in users
        ]
    finally:
        db.close()

@app.patch('/api/admin/users/{user_id}/role')
def update_user_role(user_id: int, payload: UserRoleRequest):
    if payload.role not in ('student', 'faculty', 'admin'):
        raise HTTPException(status_code=400, detail='Role must be student, faculty or admin')
    db = SessionLocal()
    try:
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail='User not found')
        user.role = payload.role
        db.commit()
        db.refresh(user)
        return {'id': user.id, 'username': user.username, 'role': user.role}
    finally:
        db.close()

@app.get('/api/exams')
def list_exams():
    db = SessionLocal()
    try:
        exams = db.query(models.Exam).filter(models.Exam.status == 'PUBLISHED').order_by(models.Exam.id.asc()).all()
        if not exams:
            return []
        return [
            {
                'id': exam.id,
                'title': exam.title,
                'subject': exam.subject,
                'description': exam.description,
                'durationMinutes': exam.duration_minutes,
                'totalMarks': exam.total_marks,
                'difficulty': exam.difficulty,
                'status': exam.status,
                'scheduledAt': exam.scheduled_at.isoformat() if exam.scheduled_at else None,
                'questionCount': len(exam.questions),
            }
            for exam in exams
        ]
    finally:
        db.close()

@app.get('/api/faculty/exams')
def faculty_exams(faculty_username: str):
    db = SessionLocal()
    try:
        faculty = db.query(models.User).filter(models.User.username == faculty_username).first()
        exams = db.query(models.Exam).filter(models.Exam.faculty_id == faculty.id).all() if faculty else []
        return [
            {
                'id': exam.id,
                'title': exam.title,
                'subject': exam.subject,
                'description': exam.description,
                'durationMinutes': exam.duration_minutes,
                'totalMarks': exam.total_marks,
                'difficulty': exam.difficulty,
                'status': exam.status,
                'scheduledAt': exam.scheduled_at.isoformat() if exam.scheduled_at else None,
                'questionCount': len(exam.questions),
                'assignmentCount': len(exam.assignments),
            }
            for exam in exams
        ]
    finally:
        db.close()

@app.post('/api/faculty/exams')
def create_faculty_exam(payload: ExamRequest):
    db = SessionLocal()
    try:
        faculty = db.query(models.User).filter(models.User.username == payload.faculty_username).first()
        if not faculty:
            faculty = models.User(
                username=payload.faculty_username,
                email=f'{payload.faculty_username}@example.com',
                hashed_password='demo',
                role='faculty',
            )
            db.add(faculty)
            db.commit()
            db.refresh(faculty)

        scheduled_at = None
        if payload.scheduled_at:
            try:
                scheduled_at = datetime.datetime.fromisoformat(payload.scheduled_at.replace('Z', '+00:00'))
            except ValueError:
                raise HTTPException(status_code=400, detail='Invalid scheduled_at date')

        exam = models.Exam(
            title=payload.title,
            description=payload.description,
            subject=payload.subject,
            duration_minutes=payload.duration_minutes,
            total_marks=payload.total_marks,
            difficulty=payload.difficulty,
            status=payload.status.upper(),
            scheduled_at=scheduled_at,
            faculty_id=faculty.id,
        )
        db.add(exam)
        db.commit()
        db.refresh(exam)
        return {'id': exam.id, 'title': exam.title, 'status': exam.status}
    finally:
        db.close()

@app.post('/api/faculty/questions')
def add_faculty_question(payload: QuestionRequest):
    db = SessionLocal()
    try:
        exam = db.query(models.Exam).filter(models.Exam.id == payload.exam_id).first()
        if not exam:
            raise HTTPException(status_code=404, detail='Exam not found')
        if payload.correct_option_index < 0 or payload.correct_option_index >= len(payload.options):
            raise HTTPException(status_code=400, detail='Correct option index is outside the options list')

        question = models.Question(
            exam_id=payload.exam_id,
            text=payload.text,
            options=json.dumps(payload.options),
            correct_option_index=payload.correct_option_index,
            question_type=payload.question_type.upper(),
            marks=payload.marks,
        )
        db.add(question)
        db.commit()
        db.refresh(question)
        return {'id': question.id, 'text': question.text, 'marks': question.marks}
    finally:
        db.close()

@app.post('/api/faculty/exams/assign')
def assign_exam(payload: AssignmentRequest):
    db = SessionLocal()
    try:
        exam = db.query(models.Exam).filter(models.Exam.id == payload.exam_id).first()
        if not exam:
            raise HTTPException(status_code=404, detail='Exam not found')

        assigned = []
        for username in payload.student_usernames:
            student = db.query(models.User).filter(models.User.username == username).first()
            if not student:
                student = models.User(
                    username=username,
                    email=f'{username}@example.com',
                    hashed_password='demo',
                    role='student',
                )
                db.add(student)
                db.flush()

            existing = db.query(models.ExamAssignment).filter(
                models.ExamAssignment.exam_id == exam.id,
                models.ExamAssignment.student_id == student.id,
            ).first()
            if not existing:
                db.add(models.ExamAssignment(exam_id=exam.id, student_id=student.id))
            assigned.append(username)

        db.commit()
        return {'examId': exam.id, 'assignedStudents': assigned}
    finally:
        db.close()

@app.get('/api/student/exams')
def student_exams(username: str):
    db = SessionLocal()
    try:
        student = db.query(models.User).filter(models.User.username == username).first()
        if not student:
            return []
        assignments = db.query(models.ExamAssignment).filter(models.ExamAssignment.student_id == student.id).all()
        return [
            {
                'id': assignment.exam.id,
                'title': assignment.exam.title,
                'subject': assignment.exam.subject,
                'description': assignment.exam.description,
                'durationMinutes': assignment.exam.duration_minutes,
                'totalMarks': assignment.exam.total_marks,
                'difficulty': assignment.exam.difficulty,
                'status': assignment.exam.status,
                'scheduledAt': assignment.exam.scheduled_at.isoformat() if assignment.exam.scheduled_at else None,
                'questionCount': len(assignment.exam.questions),
            }
            for assignment in assignments
        ]
    finally:
        db.close()

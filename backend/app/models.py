from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Float, Text
from sqlalchemy.orm import relationship
import datetime
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="student")  # 'student' or 'admin'
    profile_photo = Column(Text, nullable=True)  # Base64 verification photo

    sessions = relationship("ExamSession", back_populates="student")

class Exam(Base):
    __tablename__ = "exams"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)
    description = Column(Text, nullable=True)
    duration_minutes = Column(Integer, default=30)
    random_questions = Column(Boolean, default=False)
    
    questions = relationship("Question", back_populates="exam", cascade="all, delete-orphan")
    sessions = relationship("ExamSession", back_populates="exam")

class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    exam_id = Column(Integer, ForeignKey("exams.id"), nullable=False)
    text = Column(Text, nullable=False)
    options = Column(Text, nullable=False)  # JSON-encoded list of options
    correct_option_index = Column(Integer, nullable=False)

    exam = relationship("Exam", back_populates="questions")

class ExamSession(Base):
    __tablename__ = "exam_sessions"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    exam_id = Column(Integer, ForeignKey("exams.id"), nullable=False)
    start_time = Column(DateTime, default=datetime.datetime.utcnow)
    end_time = Column(DateTime, nullable=True)
    integrity_score = Column(Integer, default=100)
    status = Column(String, default="ONGOING")  # ONGOING, COMPLETED, SUSPICIOUS, INVALIDATED
    answers = Column(Text, default="{}")  # JSON string of question_index: selected_option_index

    student = relationship("User", back_populates="sessions")
    exam = relationship("Exam", back_populates="sessions")
    violations = relationship("ViolationLog", back_populates="session", cascade="all, delete-orphan")

class ViolationLog(Base):
    __tablename__ = "violation_logs"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("exam_sessions.id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    violation_type = Column(String, nullable=False)  # NO_FACE, MULTI_FACE, LOOK_AWAY, TAB_SWITCH, AUDIO_SPIKE, PHONE_DETECTED
    message = Column(String, nullable=False)
    confidence_score = Column(Float, default=1.0)
    screenshot_base64 = Column(Text, nullable=True)  # Saved proof snapshot

    session = relationship("ExamSession", back_populates="violations")

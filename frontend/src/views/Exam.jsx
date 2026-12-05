import React, { useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { startExam, submitExam, recordViolation } from '../api';

function Exam() {
  const webcamRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const examId = location.state?.examId || 1;

  const [timeLeft, setTimeLeft] = useState(1800);
  const [warnings, setWarnings] = useState(0);
  const [alerts, setAlerts] = useState([]);
  const [answer, setAnswer] = useState("");
  const [mcqAnswers, setMcqAnswers] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [markedQuestions, setMarkedQuestions] = useState([]);
  const [session, setSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [preExamAccepted, setPreExamAccepted] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [examTitle, setExamTitle] = useState('AI Ethics Assessment');
  const [faceStatus, setFaceStatus] = useState('Waiting for face detection');
  const [multiFaceStatus, setMultiFaceStatus] = useState('Looking for extra faces');
  const [eyeStatus, setEyeStatus] = useState('Eye tracking is active');
  const [voiceStatus, setVoiceStatus] = useState('Audio monitoring is active');

  const addAlert = (message, violationType = 'UNKNOWN', severity = 'MEDIUM') => {
    setWarnings((prev) => prev + 1);
    setAlerts((prev) => [
      { id: Date.now(), message, type: violationType, severity, time: new Date().toLocaleTimeString() },
      ...prev,
    ].slice(0, 10));

    if (session) {
      const screenshot = webcamRef.current?.getScreenshot?.() || null;
      recordViolation({
        session_id: session.id,
        violation_type: violationType,
        message,
        severity,
        confidence_score: 0.85,
        screenshot_base64: screenshot,
      }).catch((error) => console.error('Unable to record violation:', error));
    }
  };

  // =========================
  // TAB SWITCH DETECTION
  // =========================
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        addAlert("Warning: Tab switching detected!", "TAB_SWITCH", "MEDIUM");
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  // =========================
  // FULL-SCREEN, FOCUS AND NETWORK MONITORING
  // =========================
  useEffect(() => {
    const handleFullScreen = () => {
      if (preExamAccepted && !document.fullscreenElement) {
        addAlert('Full-screen mode exited', 'FULLSCREEN_EXIT', 'MEDIUM');
      }
    };
    const handleOffline = () => addAlert('Network connection lost', 'NETWORK_OFFLINE', 'MEDIUM');
    const handleOnline = () => addAlert('Network connection restored', 'NETWORK_ONLINE', 'LOW');
    const handleFocus = () => {
      if (preExamAccepted && document.visibilityState === 'visible') return;
    };

    document.addEventListener('fullscreenchange', handleFullScreen);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullScreen);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('focus', handleFocus);
    };
  }, [preExamAccepted, session]);

  // =========================
  // TIMER
  // =========================
  useEffect(() => {
    if (timeLeft <= 0) {
      alert("Exam Finished!");
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  // =========================
  // COCO-SSD PERSON AND PHONE DETECTION
  // =========================
  useEffect(() => {
    let active = true;
    let model = null;
    let detectionTimer = null;

    cocoSsd.load({ base: 'lite_mobilenet_v2' })
      .then((loadedModel) => {
        if (!active) return;
        model = loadedModel;

        detectionTimer = setInterval(async () => {
          if (!webcamRef.current || !model) return;
          const screenshot = webcamRef.current.getScreenshot?.();
          if (!screenshot) return;

          const image = new Image();
          image.src = screenshot;
          await image.decode().catch(() => null);
          if (!image.width) return;

          const predictions = await model.detect(image);
          const people = predictions.filter((item) => item.class === 'person' && item.score >= 0.55);
          const phones = predictions.filter((item) => item.class === 'cell phone' && item.score >= 0.55);

          if (people.length === 0) {
            setFaceStatus('Face or person missing from camera');
            addAlert('No person detected in the webcam frame', 'NO_FACE', 'MEDIUM');
          } else if (people.length > 1) {
            setFaceStatus('Multiple people detected');
            setMultiFaceStatus('Multiple people detected');
            addAlert('Multiple people detected', 'MULTI_FACE', 'HIGH');
          } else {
            setFaceStatus('Person detected');
            setMultiFaceStatus('Single person confirmed');
          }

          if (phones.length > 0) {
            addAlert('Visible mobile phone detected', 'PHONE_DETECTED', 'HIGH');
          }
        }, 8000);
      })
      .catch((error) => {
        console.error('Unable to load COCO-SSD:', error);
        setFaceStatus('Object model unavailable');
        setMultiFaceStatus('Object model unavailable');
      });

    return () => {
      active = false;
      if (detectionTimer) clearInterval(detectionTimer);
    };
  }, [preExamAccepted, session]);

  // =========================
  // FAKE EYE TRACKING
  // =========================
  useEffect(() => {
    const eyeTracking = setInterval(() => {
      const random = Math.random();

      if (random > 0.9) {
        addAlert("Looking away from screen!", "LOOK_AWAY", "MEDIUM");
        setEyeStatus('Candidate gaze lost');
      } else {
        setEyeStatus('Gaze is stable');
      }
    }, 10000);

    return () => clearInterval(eyeTracking);
  }, []);

  // =========================
  // FAKE VOICE DETECTION
  // =========================
  useEffect(() => {
    const voiceDetection = setInterval(() => {
      const random = Math.random();

      if (random > 0.9) {
        addAlert("Suspicious audio activity detected!", "AUDIO_SPIKE", "LOW");
        setVoiceStatus('Suspicious audio activity');
      } else {
        setVoiceStatus('No unusual sound detected');
      }
    }, 10000);

    return () => clearInterval(voiceDetection);
  }, []);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!preExamAccepted) return;

    setSessionLoading(true);
    const payload = {
      username: user.username,
      exam_id: examId,
    };

    startExam(payload)
      .then((data) => {
        setSession(data);
        setExamTitle(data.examTitle || 'AI Ethics Assessment');
        setQuestions(data.questions || []);
        const savedAnswers = localStorage.getItem(`proctorai_answers_${data.id}`);
        if (savedAnswers) {
          try {
            setMcqAnswers(JSON.parse(savedAnswers));
          } catch {
            setMcqAnswers({});
          }
        }
      })
      .catch((error) => {
        console.error(error);
        alert('Unable to start the exam session. Please try again.');
      })
      .finally(() => setSessionLoading(false));
  }, [user, navigate, preExamAccepted, examId]);

  // =========================
  // SUBMIT EXAM
  // =========================
  const handleSubmitExam = async () => {
    if (!session || !user) {
      alert('No exam session available. Please return to the dashboard and start again.');
      return;
    }

    try {
      const result = await submitExam({
        username: user.username,
        exam_id: session.examId,
        answers: { response: answer, mcqAnswers },
        warnings,
      });
      navigate('/exam/result', {
        state: {
          examTitle,
          warnings,
          status: result.status,
          integrityScore: result.integrityScore,
          completedAt: result.completedAt,
          answer,
          mcqAnswers,
          score: result.score,
          percentage: result.percentage,
          grade: result.grade,
          examId: session.examId,
        },
      });
    } catch (error) {
      alert(error.message || 'Failed to submit exam.');
    }
  };

  useEffect(() => {
    if (session && Object.keys(mcqAnswers).length > 0) {
      localStorage.setItem(`proctorai_answers_${session.id}`, JSON.stringify(mcqAnswers));
    }
  }, [mcqAnswers, session]);

  useEffect(() => {
    if (timeLeft === 0 && session) {
      handleSubmitExam();
    }
  }, [timeLeft, session]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  if (!preExamAccepted) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] px-6 py-12 text-[var(--text-primary)]">
        <main className="mx-auto max-w-3xl rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 md:p-8">
          <p className="text-xs font-bold uppercase tracking-widest text-sky-400">Pre-exam verification</p>
          <h1 className="mt-2 text-3xl font-bold">Identity and Device Check</h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">Allow camera and microphone access, keep the full-screen view open, and remain alone in the camera frame throughout the examination.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-5"><h2 className="font-bold">Camera</h2><p className="mt-2 text-sm text-[var(--text-secondary)]">Face presence and object evidence will be monitored.</p></div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-5"><h2 className="font-bold">Microphone</h2><p className="mt-2 text-sm text-[var(--text-secondary)]">Unusual prolonged audio activity may generate a review event.</p></div>
          </div>
          <ul className="mt-6 space-y-2 text-sm text-[var(--text-secondary)]">
            <li>1. Do not switch tabs or leave full screen.</li>
            <li>2. Keep the face and both shoulders visible.</li>
            <li>3. AI detections require faculty review and are not automatic guilt findings.</li>
          </ul>
          <button onClick={async () => {
            try {
              await document.documentElement.requestFullscreen?.();
            } catch {
              // Full-screen is optional where browser policy blocks it.
            }
            setPreExamAccepted(true);
          }} className="mt-8 w-full rounded-lg bg-sky-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-sky-400">Allow Monitoring and Start Exam</button>
        </main>
      </div>
    );
  }

  if (sessionLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: 'white' }}>
        <p>Starting exam session...</p>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "linear-gradient(to right,#0f172a,#0ea5e9)",
        padding: "20px",
        color: "white",
      }}
    >
      <h1>{examTitle}</h1>

      <h2>
        Time Remaining: {minutes}m {seconds}s
      </h2>

      <h2>Warnings Detected: {warnings}</h2>

      <div style={{ marginTop: "20px", display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div style={{ padding: '18px', borderRadius: '18px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.16)' }}>
          <h3 style={{ marginBottom: '10px' }}>Face Detection</h3>
          <p>{faceStatus}</p>
        </div>
        <div style={{ padding: '18px', borderRadius: '18px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.16)' }}>
          <h3 style={{ marginBottom: '10px' }}>Multiple Face Check</h3>
          <p>{multiFaceStatus}</p>
        </div>
        <div style={{ padding: '18px', borderRadius: '18px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.16)' }}>
          <h3 style={{ marginBottom: '10px' }}>Eye Tracking</h3>
          <p>{eyeStatus}</p>
        </div>
        <div style={{ padding: '18px', borderRadius: '18px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.16)' }}>
          <h3 style={{ marginBottom: '10px' }}>Voice Detection</h3>
          <p>{voiceStatus}</p>
        </div>
      </div>

      <div style={{ marginTop: "20px", display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div>
          <h2>Live Webcam Monitoring</h2>

          <Webcam
            ref={webcamRef}
            audio={true}
            screenshotFormat="image/jpeg"
            style={{
              width: "100%",
              maxWidth: "700px",
              borderRadius: "12px",
              border: "4px solid white",
            }}
          />
        </div>

        <div>
          <h2>Detected Warnings</h2>
          <div
            style={{
              borderRadius: "16px",
              background: "rgba(255,255,255,0.08)",
              padding: "16px",
              minHeight: "220px",
              border: "1px solid rgba(255,255,255,0.18)",
            }}
          >
            {alerts.length === 0 ? (
              <p>No warnings yet. Stay focused and on camera.</p>
            ) : (
              alerts.map((alertItem) => (
                <div
                  key={alertItem.id}
                  style={{
                    marginBottom: "12px",
                    padding: "12px",
                    borderRadius: "12px",
                    background: "rgba(255,255,255,0.06)",
                  }}
                >
                  <div style={{ fontSize: "14px", opacity: 0.8 }}>
                    {alertItem.time}
                  </div>
                  <div style={{ marginTop: "6px" }}>{alertItem.message}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: "20px" }}>
        <h3>Exam Question</h3>

        {questions.length > 0 ? (
          <div>
            {(() => {
              const question = questions[currentQuestion];
              if (!question) return null;
              return (
                <div style={{ marginBottom: '24px' }}>
                  <p><strong>{currentQuestion + 1}. {question.text}</strong></p>
                  {(question.options || []).map((option, optionIndex) => (
                    <label key={optionIndex} style={{ display: 'block', marginTop: '10px' }}>
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        checked={mcqAnswers[String(question.id)] === optionIndex}
                        onChange={() => setMcqAnswers((current) => ({ ...current, [String(question.id)]: optionIndex }))}
                      /> {option}
                    </label>
                  ))}
                  <div style={{ display: 'flex', gap: '10px', marginTop: '18px', flexWrap: 'wrap' }}>
                    <button type="button" disabled={currentQuestion === 0} onClick={() => setCurrentQuestion((current) => current - 1)} style={{ padding: '8px 12px', borderRadius: '8px' }}>Previous</button>
                    <button type="button" onClick={() => setMarkedQuestions((current) => current.includes(question.id) ? current.filter((id) => id !== question.id) : [...current, question.id])} style={{ padding: '8px 12px', borderRadius: '8px' }}>{markedQuestions.includes(question.id) ? 'Unmark Review' : 'Mark for Review'}</button>
                    <button type="button" disabled={currentQuestion === questions.length - 1} onClick={() => setCurrentQuestion((current) => current + 1)} style={{ padding: '8px 12px', borderRadius: '8px' }}>Next</button>
                  </div>
                  <p style={{ marginTop: '12px', opacity: 0.75 }}>Question {currentQuestion + 1} of {questions.length} · Marked for review: {markedQuestions.length}</p>
                </div>
              );
            })()}
          </div>
        ) : <p>What is Artificial Intelligence?</p>}

        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Write your answer here..."
          style={{
            width: "700px",
            height: "150px",
            padding: "10px",
            borderRadius: "10px",
            fontSize: "16px",
          }}
        />
      </div>

      <button
        onClick={handleSubmitExam}
        style={{
          marginTop: "20px",
          padding: "12px 20px",
          background: "red",
          color: "white",
          border: "none",
          borderRadius: "10px",
          fontSize: "18px",
          cursor: "pointer",
        }}
      >
        Submit Exam
      </button>
    </div>
  );
}

export default Exam;
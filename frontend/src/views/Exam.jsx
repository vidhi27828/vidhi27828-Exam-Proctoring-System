import React, { useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { startExam, submitExam } from '../api';

function Exam() {
  const webcamRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [timeLeft, setTimeLeft] = useState(1800);
  const [warnings, setWarnings] = useState(0);
  const [alerts, setAlerts] = useState([]);
  const [answer, setAnswer] = useState("");
  const [session, setSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [examTitle, setExamTitle] = useState('AI Ethics Assessment');
  const [faceStatus, setFaceStatus] = useState('Waiting for face detection');
  const [multiFaceStatus, setMultiFaceStatus] = useState('Looking for extra faces');
  const [eyeStatus, setEyeStatus] = useState('Eye tracking is active');
  const [voiceStatus, setVoiceStatus] = useState('Audio monitoring is active');

  const addAlert = (message) => {
    setWarnings((prev) => prev + 1);
    setAlerts((prev) => [
      { id: Date.now(), message, time: new Date().toLocaleTimeString() },
      ...prev,
    ].slice(0, 10));
    alert(message);
  };

  // =========================
  // TAB SWITCH DETECTION
  // =========================
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        addAlert("⚠ Warning: Tab switching detected!");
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
  // FAKE FACE DETECTION
  // =========================
  useEffect(() => {
    const faceDetection = setInterval(() => {
      const random = Math.random();

      if (random > 0.9) {
        addAlert("⚠ Face not detected!");
        setFaceStatus('Face missing from camera');
      } else {
        setFaceStatus('Face detected');
      }
    }, 10000);

    return () => clearInterval(faceDetection);
  }, []);

  // =========================
  // FAKE MULTIPLE FACE DETECTION
  // =========================
  useEffect(() => {
    const multiFaceDetection = setInterval(() => {
      const random = Math.random();

      if (random > 0.94) {
        addAlert("⚠ Multiple faces detected!");
        setMultiFaceStatus('Multiple faces detected');
      } else {
        setMultiFaceStatus('Single face confirmed');
      }
    }, 12000);

    return () => clearInterval(multiFaceDetection);
  }, []);

  // =========================
  // FAKE EYE TRACKING
  // =========================
  useEffect(() => {
    const eyeTracking = setInterval(() => {
      const random = Math.random();

      if (random > 0.9) {
        addAlert("⚠ Looking away from screen!");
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
        addAlert("⚠ Suspicious voice detected!");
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

    const payload = {
      username: user.username,
      exam_id: 1,
    };

    startExam(payload)
      .then((data) => {
        setSession(data);
        setExamTitle(data.examTitle || 'AI Ethics Assessment');
      })
      .catch((error) => {
        console.error(error);
        alert('Unable to start the exam session. Please try again.');
      })
      .finally(() => setSessionLoading(false));
  }, [user, navigate]);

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
        answers: { response: answer },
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
          examId: session.examId,
        },
      });
    } catch (error) {
      alert(error.message || 'Failed to submit exam.');
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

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

        <p>What is Artificial Intelligence?</p>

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
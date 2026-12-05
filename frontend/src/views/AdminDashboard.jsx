import React, { useEffect, useState } from "react";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchAdminStats, fetchAdminSessions, reviewViolation } from '../api';

function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSession, setSelectedSession] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (user.role !== 'admin') {
      navigate('/');
      return;
    }

    Promise.all([fetchAdminStats(), fetchAdminSessions()])
      .then(([statsData, sessionsData]) => {
        setStats(statsData);
        setSessions(sessionsData);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user, navigate]);

  useEffect(() => {
    if (user?.role !== 'admin') return undefined;

    const socket = new WebSocket('ws://127.0.0.1:8000/ws/proctor');
    socket.onmessage = () => {
      Promise.all([fetchAdminStats(), fetchAdminSessions()])
        .then(([statsData, sessionsData]) => {
          setStats(statsData);
          setSessions(sessionsData);
        })
        .catch((err) => setError(err.message));
    };

    return () => socket.close();
  }, [user]);

  const handleReview = async (violationId, reviewStatus) => {
    try {
      await reviewViolation(violationId, { review_status: reviewStatus });
      setSessions((currentSessions) => currentSessions.map((session) => ({
        ...session,
        violations: session.violations?.map((violation) =>
          violation.id === violationId ? { ...violation, reviewStatus } : violation
        ),
      })));
      setSelectedSession((current) => current ? {
        ...current,
        violations: current.violations?.map((violation) =>
          violation.id === violationId ? { ...violation, reviewStatus } : violation
        ),
      } : current);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div
      style={{
        background: "#0f172a",
        minHeight: "100vh",
        color: "white",
        padding: "30px",
      }}
    >
      <h1>Admin Dashboard</h1>

      {loading && <p>Loading admin data...</p>}
      {error && <p style={{ color: 'salmon' }}>{error}</p>}

      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginTop: '20px' }}>
          <div style={{ background: '#1e293b', padding: '20px', borderRadius: '10px' }}>
            <h2>Active Exams</h2>
            <p>{stats.activeExams}</p>
          </div>
          <div style={{ background: '#1e293b', padding: '20px', borderRadius: '10px' }}>
            <h2>Students Online</h2>
            <p>{stats.studentsOnline}</p>
          </div>
          <div style={{ background: '#1e293b', padding: '20px', borderRadius: '10px' }}>
            <h2>Flagged Sessions</h2>
            <p>{stats.flaggedSessions}</p>
          </div>
          <div style={{ background: '#1e293b', padding: '20px', borderRadius: '10px' }}>
            <h2>System Health</h2>
            <p>{stats.systemHealth}</p>
          </div>
        </div>
      )}

      {sessions.length > 0 && (
        <div style={{ marginTop: '30px' }}>
          <h2>Recent Student Exam Records</h2>
          <div style={{ marginTop: '16px', borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white' }}>
              <thead style={{ background: '#111827' }}>
                <tr>
                  <th style={{ padding: '14px', textAlign: 'left' }}>Student</th>
                  <th style={{ padding: '14px', textAlign: 'left' }}>Exam</th>
                  <th style={{ padding: '14px', textAlign: 'left' }}>Status</th>
                  <th style={{ padding: '14px', textAlign: 'left' }}>Score</th>
                  <th style={{ padding: '14px', textAlign: 'left' }}>Started</th>
                  <th style={{ padding: '14px', textAlign: 'left' }}>Completed</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => (
                  <tr
                    key={session.id}
                    onClick={() => setSelectedSession(session)}
                    style={{ borderTop: '1px solid rgba(255,255,255,0.08)', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '14px' }}>{session.student}</td>
                    <td style={{ padding: '14px' }}>{session.title}</td>
                    <td style={{ padding: '14px' }}>{session.status}</td>
                    <td style={{ padding: '14px' }}>{session.integrityScore}%</td>
                    <td style={{ padding: '14px' }}>{session.startedAt}</td>
                    <td style={{ padding: '14px' }}>{session.completedAt ?? 'Ongoing'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedSession && (
        <section style={{ marginTop: '30px', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '14px', padding: '20px', background: '#111827' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ margin: 0 }}>Violation Timeline</h2>
              <p style={{ color: '#94a3b8', marginTop: '6px' }}>{selectedSession.student} - {selectedSession.title}</p>
            </div>
            <button onClick={() => setSelectedSession(null)} style={{ alignSelf: 'start', background: 'transparent', color: '#cbd5e1', border: '1px solid rgba(255,255,255,0.18)', borderRadius: '8px', padding: '8px 12px', cursor: 'pointer' }}>Close</button>
          </div>

          {(!selectedSession.violations || selectedSession.violations.length === 0) ? (
            <p style={{ marginTop: '20px', color: '#94a3b8' }}>No violation evidence recorded for this session.</p>
          ) : (
            <div style={{ marginTop: '18px', display: 'grid', gap: '12px' }}>
              {selectedSession.violations.map((violation) => (
                <article key={violation.id} style={{ borderLeft: `4px solid ${violation.severity === 'HIGH' ? '#f87171' : violation.severity === 'LOW' ? '#38bdf8' : '#fbbf24'}`, background: '#1e293b', borderRadius: '10px', padding: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '16px' }}>
                    <div>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <strong>{violation.type}</strong>
                        <span style={{ color: '#94a3b8', fontSize: '13px' }}>{new Date(violation.timestamp).toLocaleString()}</span>
                        <span style={{ fontSize: '12px', border: '1px solid rgba(255,255,255,0.16)', borderRadius: '999px', padding: '3px 8px' }}>{violation.severity}</span>
                        <span style={{ fontSize: '12px', color: '#cbd5e1' }}>{violation.reviewStatus}</span>
                      </div>
                      <p style={{ margin: '10px 0 0' }}>{violation.message}</p>
                      <p style={{ margin: '8px 0 0', color: '#94a3b8', fontSize: '12px' }}>Confidence: {Math.round((violation.confidenceScore || 0) * 100)}%</p>
                    </div>
                    {violation.screenshotBase64 && (
                      <img src={violation.screenshotBase64} alt="Violation evidence" style={{ width: '160px', height: '90px', objectFit: 'cover', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)' }} />
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
                    <button onClick={() => handleReview(violation.id, 'APPROVED')} style={{ background: '#059669', color: 'white', border: 0, borderRadius: '8px', padding: '8px 12px', cursor: 'pointer' }}>Approve</button>
                    <button onClick={() => handleReview(violation.id, 'REJECTED')} style={{ background: '#475569', color: 'white', border: 0, borderRadius: '8px', padding: '8px 12px', cursor: 'pointer' }}>Reject</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default AdminDashboard;
import React, { useEffect, useState } from "react";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchAdminStats, fetchAdminSessions } from '../api';

function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
                  <tr key={session.id} style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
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
    </div>
  );
}

export default AdminDashboard;
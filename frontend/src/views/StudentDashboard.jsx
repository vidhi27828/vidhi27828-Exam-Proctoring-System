import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchStudentStats } from '../api';

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    fetchStudentStats(user.username)
      .then((data) => setStats(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user, navigate]);

  const items = loading
    ? []
    : !stats
    ? []
    : [
        { title: 'Current Exam', value: stats.currentExam ?? '-' },
        { title: 'Time Remaining', value: stats.timeRemaining ?? '-' },
        { title: 'Integrity Score', value: stats.integrityScore ?? '-' },
        { title: 'Proctor Status', value: stats.proctorStatus ?? '-' },
      ];

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-6 py-12 text-[var(--text-primary)]">
      <div className="mx-auto max-w-4xl rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-8 shadow-[var(--glow-shadow)]">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Student Dashboard</h1>
            <p className="text-sm text-[var(--text-secondary)]">Welcome back, {user?.username || 'Student'}.</p>
          </div>
          <button
            onClick={() => { signOut(); navigate('/'); }}
            className="rounded-2xl border border-[var(--border-color)] px-4 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
          >
            Sign Out
          </button>
        </div>

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div className="flex-1 md:max-w-xl">
            <h2 className="text-xl font-semibold">Current Exam</h2>
            <p className="text-sm text-[var(--text-secondary)]">{stats?.currentExam ?? 'No active exam'}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/exam')}
              className="rounded-2xl bg-gradient-to-r from-sky-500 to-[#00f2fe] px-5 py-3 text-sm font-semibold text-[#090a0f] transition hover:scale-[1.01]"
            >
              Start Exam
            </button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {loading && <p className="text-sm text-[var(--text-secondary)]">Loading stats...</p>}
          {error && <p className="text-sm text-red-400">{error}</p>}
          {!loading && !error && items.map((item) => (
            <div key={item.title} className="rounded-3xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-6">
              <p className="text-sm uppercase tracking-[0.2em] text-[var(--text-muted)]">{item.title}</p>
              <p className="mt-3 text-2xl font-bold text-[var(--text-primary)]">{item.value}</p>
            </div>
          ))}
        </div>

        {!loading && !error && stats?.history && stats.history.length > 0 && (
          <div className="mt-10">
            <h2 className="text-2xl font-bold mb-4">Exam History</h2>
            <div className="space-y-4">
              {stats.history.map((session) => (
                <div key={session.id} className="rounded-3xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-6">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-secondary)]">{session.title}</p>
                      <p className="mt-2 text-lg text-[var(--text-primary)]">Status: {session.status}</p>
                    </div>
                    <p className="text-sm text-[var(--text-secondary)]">Score: {session.integrityScore}%</p>
                  </div>
                  <div className="mt-4 text-sm text-[var(--text-muted)]">
                    Started: {session.startedAt} · Completed: {session.completedAt ?? 'Ongoing'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;

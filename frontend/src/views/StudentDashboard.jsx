import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchStudentStats, fetchStudentExams, fetchExams } from '../api';
import { BookOpen, CalendarClock, ClipboardCheck, Clock3, LogOut, ShieldCheck, Trophy } from 'lucide-react';

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [assignedExams, setAssignedExams] = useState([]);
  const [publishedExams, setPublishedExams] = useState([]);
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('All subjects');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    Promise.all([fetchStudentStats(user.username), fetchStudentExams(user.username), fetchExams()])
      .then(([statsData, examsData, catalogData]) => {
        setStats(statsData);
        setAssignedExams(examsData);
        setPublishedExams(catalogData);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user, navigate]);

  const subjects = ['All subjects', ...new Set(publishedExams.map((exam) => exam.subject).filter(Boolean))];
  const visibleExams = publishedExams.filter((exam) => {
    const matchesSubject = subject === 'All subjects' || exam.subject === subject;
    const matchesSearch = exam.title.toLowerCase().includes(search.toLowerCase()) || (exam.subject || '').toLowerCase().includes(search.toLowerCase());
    return matchesSubject && matchesSearch;
  });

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
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="dashboard-header">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-sky-400">Student workspace</p>
          <h1 className="mt-1 text-2xl font-bold">Welcome, {user?.username || 'Student'}</h1>
        </div>
        <button onClick={() => { signOut(); navigate('/'); }} className="icon-action" aria-label="Sign out">
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </header>

      <main className="dashboard-main">
        <section className="welcome-band">
          <div>
            <p className="text-sm font-semibold text-sky-300">Examination center</p>
            <h2 className="mt-2 text-3xl font-bold">Ready for your next assessment?</h2>
            <p className="mt-2 max-w-xl text-sm text-slate-300">Choose a published exam or continue with an exam assigned by your faculty.</p>
          </div>
          <button onClick={() => document.getElementById('exam-catalog')?.scrollIntoView({ behavior: 'smooth' })} className="primary-action">
            <ClipboardCheck className="h-4 w-4" /> Browse exams
          </button>
        </section>

        <section className="summary-grid">
          {loading ? <div className="metric-card">Loading your overview...</div> : items.map((item) => (
            <article className="metric-card" key={item.title}>
              <div className="metric-icon">
                {item.title === 'Integrity Score' ? <ShieldCheck className="h-5 w-5" /> : item.title === 'Time Remaining' ? <Clock3 className="h-5 w-5" /> : <Trophy className="h-5 w-5" />}
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">{item.title}</p>
              <p className="mt-2 text-xl font-bold">{item.value}</p>
            </article>
          ))}
        </section>

        {error && <div className="error-banner">{error}</div>}

        <section id="exam-catalog" className="dashboard-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">Open catalog</p>
              <h2>Choose an examination</h2>
            </div>
            <div className="catalog-controls">
              <select value={subject} onChange={(event) => setSubject(event.target.value)} aria-label="Filter by subject">
                {subjects.map((item) => <option key={item}>{item}</option>)}
              </select>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search exams" aria-label="Search exams" />
            </div>
          </div>

          {visibleExams.length === 0 ? (
            <div className="empty-state"><BookOpen className="h-6 w-6 text-sky-400" /><p>No published examinations match this view.</p></div>
          ) : (
            <div className="exam-grid">
              {visibleExams.map((exam) => (
                <article className="exam-card" key={exam.id}>
                  <div className="exam-card-top">
                    <span className="subject-chip">{exam.subject || 'General'}</span>
                    <span className="difficulty-chip">{exam.difficulty}</span>
                  </div>
                  <h3>{exam.title}</h3>
                  <p className="exam-description">{exam.description || 'Complete this assessment under remote proctoring.'}</p>
                  <div className="exam-facts">
                    <span><Clock3 /> {exam.durationMinutes} min</span>
                    <span><BookOpen /> {exam.questionCount} questions</span>
                    <span><Trophy /> {exam.totalMarks} marks</span>
                  </div>
                  <button onClick={() => navigate('/exam', { state: { examId: exam.id } })} className="card-action">Start examination</button>
                </article>
              ))}
            </div>
          )}
        </section>

        {assignedExams.length > 0 && (
          <section className="dashboard-section">
            <div className="section-heading"><div><p className="section-kicker">Faculty assigned</p><h2>My assigned exams</h2></div></div>
            <div className="exam-grid">
              {assignedExams.map((exam) => (
                <article className="exam-card compact" key={`assigned-${exam.id}`}>
                  <div className="exam-card-top"><span className="subject-chip">{exam.subject || 'General'}</span><span className="difficulty-chip">Assigned</span></div>
                  <h3>{exam.title}</h3>
                  <p className="exam-description">{exam.description || 'Faculty-assigned examination.'}</p>
                  <button onClick={() => navigate('/exam', { state: { examId: exam.id } })} className="card-action">Open instructions</button>
                </article>
              ))}
            </div>
          </section>
        )}

        {stats?.history?.length > 0 && (
          <section className="dashboard-section">
            <div className="section-heading"><div><p className="section-kicker">Performance</p><h2>Recent results</h2></div></div>
            <div className="history-list">
              {stats.history.map((session) => (
                <article className="history-row" key={session.id}>
                  <div className="history-result"><CalendarClock className="h-5 w-5" /><div><h3>{session.title}</h3><p>{session.completedAt ? new Date(session.completedAt).toLocaleString() : 'In progress'}</p></div></div>
                  <div className="history-metrics"><span>{session.status}</span><strong>{session.percentage ?? 0}%</strong></div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default StudentDashboard;

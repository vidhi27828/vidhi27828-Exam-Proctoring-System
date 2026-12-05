import { useLocation, useNavigate } from 'react-router-dom';

const ExamResult = () => {
  const navigate = useNavigate();
  const { state } = useLocation();

  if (!state) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] px-6 py-12 text-[var(--text-primary)]">
        <div className="mx-auto max-w-4xl rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-8 shadow-[var(--glow-shadow)]">
          <h1 className="text-3xl font-bold mb-4">Exam Result</h1>
          <p className="text-sm text-[var(--text-secondary)] mb-6">No exam result available. Please return to your dashboard and start the exam again.</p>
          <button
            onClick={() => navigate('/student')}
            className="rounded-2xl bg-gradient-to-r from-sky-500 to-[#00f2fe] px-5 py-3 text-sm font-semibold text-[#090a0f]"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const {
    examTitle,
    status,
    integrityScore,
    warnings,
    completedAt,
    answer,
    score,
    percentage,
    grade,
  } = state;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-6 py-12 text-[var(--text-primary)]">
      <div className="mx-auto max-w-4xl rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-8 shadow-[var(--glow-shadow)]">
        <h1 className="text-3xl font-bold mb-2">Exam Results</h1>
        <p className="text-sm text-[var(--text-secondary)] mb-8">Review your exam outcome and return to the student dashboard.</p>

        <div className="grid gap-6 md:grid-cols-2 mb-8">
          <div className="rounded-3xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-[var(--text-muted)]">Exam</p>
            <p className="mt-3 text-2xl font-bold text-[var(--text-primary)]">{examTitle}</p>
          </div>
          <div className="rounded-3xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-[var(--text-muted)]">Status</p>
            <p className="mt-3 text-2xl font-bold text-[var(--text-primary)]">{status}</p>
          </div>
          <div className="rounded-3xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-[var(--text-muted)]">Integrity Score</p>
            <p className="mt-3 text-2xl font-bold text-[var(--text-primary)]">{integrityScore}%</p>
          </div>
          <div className="rounded-3xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-[var(--text-muted)]">Warnings</p>
            <p className="mt-3 text-2xl font-bold text-[var(--text-primary)]">{warnings}</p>
          </div>
          <div className="rounded-3xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-[var(--text-muted)]">Score</p>
            <p className="mt-3 text-2xl font-bold text-[var(--text-primary)]">{score ?? 0}</p>
          </div>
          <div className="rounded-3xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-[var(--text-muted)]">Percentage / Grade</p>
            <p className="mt-3 text-2xl font-bold text-[var(--text-primary)]">{percentage ?? 0}% · {grade ?? 'Pending'}</p>
          </div>
        </div>

        <div className="rounded-3xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-6 mb-8">
          <p className="text-sm uppercase tracking-[0.2em] text-[var(--text-muted)]">Completed At</p>
          <p className="mt-3 text-base text-[var(--text-primary)]">{completedAt ?? 'N/A'}</p>
        </div>

        <div className="rounded-3xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-6 mb-8">
          <p className="text-sm uppercase tracking-[0.2em] text-[var(--text-muted)]">Submitted Answer</p>
          <pre className="mt-3 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">{answer || 'No answer submitted.'}</pre>
        </div>

        <button
          onClick={() => navigate('/student')}
          className="rounded-2xl bg-gradient-to-r from-sky-500 to-[#00f2fe] px-5 py-3 text-sm font-semibold text-[#090a0f]"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
};

export default ExamResult;

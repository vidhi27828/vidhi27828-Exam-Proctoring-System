import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  assignExam,
  createFacultyExam,
  addFacultyQuestion,
  fetchFacultyExams,
} from '../api';

const emptyExam = {
  title: '',
  subject: '',
  description: '',
  duration_minutes: 30,
  total_marks: 100,
  difficulty: 'Medium',
  status: 'DRAFT',
  scheduled_at: '',
};

const emptyQuestion = {
  text: '',
  options: ['', '', '', ''],
  correctOption: 0,
  marks: 1,
};

function FacultyDashboard() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [exams, setExams] = useState([]);
  const [exam, setExam] = useState(emptyExam);
  const [question, setQuestion] = useState(emptyQuestion);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [studentNames, setStudentNames] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadExams = async () => {
    if (!user) return;
    setLoading(true);
    try {
      setExams(await fetchFacultyExams(user.username));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'faculty') {
      navigate(user.role === 'admin' ? '/admin' : '/student');
      return;
    }
    loadExams();
  }, [user, navigate]);

  const handleCreateExam = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const created = await createFacultyExam({
        ...exam,
        faculty_username: user.username,
        duration_minutes: Number(exam.duration_minutes),
        total_marks: Number(exam.total_marks),
        scheduled_at: exam.scheduled_at || null,
      });
      setExam(emptyExam);
      setSelectedExamId(String(created.id));
      setMessage(`Exam created: ${created.title}`);
      await loadExams();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddQuestion = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!selectedExamId) {
      setError('Select or create an exam first.');
      return;
    }
    try {
      await addFacultyQuestion({
        exam_id: Number(selectedExamId),
        text: question.text,
        options: question.options,
        correct_option_index: Number(question.correctOption),
        question_type: 'MCQ',
        marks: Number(question.marks),
      });
      setQuestion(emptyQuestion);
      setMessage('Question added successfully.');
      await loadExams();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAssign = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!selectedExamId) {
      setError('Select an exam to assign.');
      return;
    }
    const usernames = studentNames.split(',').map((name) => name.trim()).filter(Boolean);
    if (usernames.length === 0) {
      setError('Enter at least one student username.');
      return;
    }
    try {
      await assignExam({ exam_id: Number(selectedExamId), student_usernames: usernames });
      setStudentNames('');
      setMessage(`Exam assigned to ${usernames.length} student(s).`);
      await loadExams();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 text-[var(--text-primary)] md:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-[var(--border-color)] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-sky-400">Faculty Console</p>
            <h1 className="mt-2 text-3xl font-bold">Examination Management</h1>
          </div>
          <button onClick={() => { signOut(); navigate('/'); }} className="rounded-lg border border-[var(--border-color)] px-4 py-2 text-sm hover:border-sky-400">
            Sign Out
          </button>
        </header>

        {(message || error) && (
          <div className={`mb-6 rounded-lg border px-4 py-3 text-sm ${error ? 'border-red-400/40 bg-red-400/10 text-red-300' : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'}`}>
            {error || message}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
            <h2 className="mb-5 text-lg font-bold">Create Examination</h2>
            <form onSubmit={handleCreateExam} className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-[var(--text-secondary)]">Title
                <input required value={exam.title} onChange={(event) => setExam({ ...exam, title: event.target.value })} className="mt-2 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5 outline-none focus:border-sky-400" />
              </label>
              <label className="text-sm text-[var(--text-secondary)]">Subject
                <input required value={exam.subject} onChange={(event) => setExam({ ...exam, subject: event.target.value })} className="mt-2 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5 outline-none focus:border-sky-400" />
              </label>
              <label className="text-sm text-[var(--text-secondary)] sm:col-span-2">Description
                <textarea value={exam.description} onChange={(event) => setExam({ ...exam, description: event.target.value })} className="mt-2 min-h-20 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5 outline-none focus:border-sky-400" />
              </label>
              <label className="text-sm text-[var(--text-secondary)]">Duration (minutes)
                <input type="number" min="1" value={exam.duration_minutes} onChange={(event) => setExam({ ...exam, duration_minutes: event.target.value })} className="mt-2 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5 outline-none focus:border-sky-400" />
              </label>
              <label className="text-sm text-[var(--text-secondary)]">Total marks
                <input type="number" min="1" value={exam.total_marks} onChange={(event) => setExam({ ...exam, total_marks: event.target.value })} className="mt-2 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5 outline-none focus:border-sky-400" />
              </label>
              <label className="text-sm text-[var(--text-secondary)]">Difficulty
                <select value={exam.difficulty} onChange={(event) => setExam({ ...exam, difficulty: event.target.value })} className="mt-2 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5 outline-none focus:border-sky-400">
                  <option>Easy</option><option>Medium</option><option>Hard</option>
                </select>
              </label>
              <label className="text-sm text-[var(--text-secondary)]">Schedule
                <input type="datetime-local" value={exam.scheduled_at} onChange={(event) => setExam({ ...exam, scheduled_at: event.target.value })} className="mt-2 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5 outline-none focus:border-sky-400" />
              </label>
              <label className="text-sm text-[var(--text-secondary)] sm:col-span-2">Status
                <select value={exam.status} onChange={(event) => setExam({ ...exam, status: event.target.value })} className="mt-2 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5 outline-none focus:border-sky-400">
                  <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option>
                </select>
              </label>
              <button type="submit" className="sm:col-span-2 rounded-lg bg-sky-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-sky-400">Create Examination</button>
            </form>
          </section>

          <div className="grid gap-6 content-start">
            <section className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
              <h2 className="mb-4 text-lg font-bold">Add MCQ Question</h2>
              <label className="mb-3 block text-sm text-[var(--text-secondary)]">Target exam
                <select value={selectedExamId} onChange={(event) => setSelectedExamId(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5">
                  <option value="">Select an exam</option>
                  {exams.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
              </label>
              <form onSubmit={handleAddQuestion} className="grid gap-3">
                <textarea required placeholder="Question text" value={question.text} onChange={(event) => setQuestion({ ...question, text: event.target.value })} className="min-h-20 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5" />
                {question.options.map((option, index) => (
                  <input key={index} required placeholder={`Option ${index + 1}`} value={option} onChange={(event) => setQuestion({ ...question, options: question.options.map((item, optionIndex) => optionIndex === index ? event.target.value : item) })} className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5" />
                ))}
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs text-[var(--text-secondary)]">Correct option
                    <select value={question.correctOption} onChange={(event) => setQuestion({ ...question, correctOption: event.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5">
                      {[0, 1, 2, 3].map((index) => <option key={index} value={index}>{index + 1}</option>)}
                    </select>
                  </label>
                  <label className="text-xs text-[var(--text-secondary)]">Marks
                    <input type="number" min="1" value={question.marks} onChange={(event) => setQuestion({ ...question, marks: event.target.value })} className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5" />
                  </label>
                </div>
                <button type="submit" className="rounded-lg border border-sky-400 px-4 py-2.5 text-sm font-bold text-sky-300 hover:bg-sky-400/10">Add Question</button>
              </form>
            </section>

            <section className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
              <h2 className="mb-4 text-lg font-bold">Assign to Students</h2>
              <form onSubmit={handleAssign} className="grid gap-3">
                <textarea required placeholder="student1, student2, student3" value={studentNames} onChange={(event) => setStudentNames(event.target.value)} className="min-h-24 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2.5" />
                <button type="submit" className="rounded-lg border border-[var(--border-color)] px-4 py-2.5 text-sm font-bold hover:border-sky-400">Assign Selected Exam</button>
              </form>
            </section>
          </div>
        </div>

        <section className="mt-6 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
          <h2 className="mb-4 text-lg font-bold">My Examinations</h2>
          {loading ? <p className="text-sm text-[var(--text-muted)]">Loading examinations...</p> : exams.length === 0 ? <p className="text-sm text-[var(--text-muted)]">No examinations created yet.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-3 py-3">Exam</th><th className="px-3 py-3">Subject</th><th className="px-3 py-3">Questions</th><th className="px-3 py-3">Assigned</th><th className="px-3 py-3">Duration</th><th className="px-3 py-3">Status</th></tr></thead>
                <tbody>{exams.map((item) => <tr key={item.id} className="border-t border-[var(--border-color)]"><td className="px-3 py-4 font-semibold">{item.title}</td><td className="px-3 py-4">{item.subject}</td><td className="px-3 py-4">{item.questionCount}</td><td className="px-3 py-4">{item.assignmentCount}</td><td className="px-3 py-4">{item.durationMinutes} min</td><td className="px-3 py-4"><span className="rounded-full border border-[var(--border-color)] px-2 py-1 text-xs">{item.status}</span></td></tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default FacultyDashboard;

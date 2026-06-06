import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [username, setUsername] = useState('student');
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signIn({ username, role });
      navigate(role === 'admin' ? '/admin' : '/student');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] px-6 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-8 shadow-[var(--glow-shadow)]">
        <h1 className="text-3xl font-bold text-[var(--text-primary)] mb-4">Sign In</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm text-[var(--text-secondary)]">
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-4 py-3 text-[var(--text-primary)] outline-none focus:border-sky-400"
            />
          </label>

          <label className="block text-sm text-[var(--text-secondary)]">
            Role
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-4 py-3 text-[var(--text-primary)] outline-none focus:border-sky-400"
            >
              <option value="student">Student</option>
              <option value="admin">Admin</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-gradient-to-r from-sky-500 to-[#00f2fe] px-5 py-3 text-sm font-semibold text-[#090a0f] transition hover:scale-[1.01] disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Continue'}
          </button>
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        </form>
      </div>
    </div>
  );
};

export default Login;

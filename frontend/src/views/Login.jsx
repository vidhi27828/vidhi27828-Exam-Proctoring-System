import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, GraduationCap, ShieldCheck, UserRound } from 'lucide-react';

const Login = () => {
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('student');
  const [email, setEmail] = useState('student@example.com');
  const [password, setPassword] = useState('demo123');
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'register') {
        await signUp({ username, email, password, role });
      } else {
        await signIn({ username, password, role });
      }
      navigate(role === 'admin' ? '/admin' : role === 'faculty' ? '/faculty' : '/student');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="auth-brand-panel">
        <button type="button" onClick={() => navigate('/')} className="auth-back"><ArrowLeft className="h-4 w-4" /> Back to AegisEye</button>
        <div className="auth-brand-copy">
          <div className="auth-mark"><ShieldCheck className="h-7 w-7" /></div>
          <p className="auth-eyebrow">Secure examination workspace</p>
          <h1>Assess with confidence.</h1>
          <p>Access student examinations, faculty tools, and administrative monitoring from one protected platform.</p>
        </div>
        <div className="auth-proof">
          <div><UserRound /><span><strong>Role-based access</strong><small>Student, faculty and admin</small></span></div>
          <div><GraduationCap /><span><strong>Exam-first workflow</strong><small>Assigned and open assessments</small></span></div>
        </div>
      </section>

      <main className="auth-form-panel">
        <div className="auth-form-wrap">
          <p className="auth-eyebrow">AegisEye account</p>
          <h2>{mode === 'register' ? 'Create your account' : 'Welcome back'}</h2>
          <p className="auth-form-subtitle">{mode === 'register' ? 'Choose a role and set up secure access.' : 'Sign in to continue to your workspace.'}</p>

          <div className="auth-tabs">
            <button type="button" onClick={() => setMode('login')} className={mode === 'login' ? 'active' : ''}>Sign in</button>
            <button type="button" onClick={() => setMode('register')} className={mode === 'register' ? 'active' : ''}>Register</button>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <label>Username<input required type="text" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Enter username" /></label>
            {mode === 'register' && <label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" /></label>}
            <label>Password<input required type="password" minLength={mode === 'register' ? 8 : 1} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'} /></label>
            <label>Role
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                {mode === 'login' && <><option value="student">Student</option><option value="faculty">Faculty</option><option value="admin">Admin</option></>}
                {mode === 'register' && <><option value="student">Student</option><option value="faculty">Faculty</option></>}
              </select>
            </label>
            {error && <p className="auth-error">{error}</p>}
            <button type="submit" disabled={loading} className="auth-submit">{loading ? 'Please wait...' : mode === 'register' ? 'Create account' : 'Continue to workspace'}</button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Login;

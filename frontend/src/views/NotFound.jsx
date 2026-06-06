import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] px-6 py-12 text-[var(--text-primary)]">
    <div className="max-w-xl rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-8 text-center shadow-[var(--glow-shadow)]">
      <h1 className="text-5xl font-bold mb-4">404</h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">Page not found. The exam gateway is still under construction.</p>
      <Link
        to="/"
        className="inline-flex rounded-2xl bg-gradient-to-r from-sky-500 to-[#00f2fe] px-6 py-3 text-sm font-semibold text-[#090a0f]"
      >
        Return Home
      </Link>
    </div>
  </div>
);

export default NotFound;

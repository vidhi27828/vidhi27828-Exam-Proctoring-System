import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  Eye,
  Video,
  Mic,
  Smartphone,
  Monitor,
  ArrowRight,
  Award,
  Code2,
  ScanFace,
  Crosshair,
  TriangleAlert,
  LayoutDashboard,
  Database,
  ChartNoAxesCombined,
  FlaskConical,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Landing = () => {
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const handleStartDemo = () => {
    if (token) {
      if (user?.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/student');
      }
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden">
      {/* Glow backgrounds */}
      <div className="bg-gradient-glow top-left"></div>
      <div className="bg-gradient-glow bottom-right"></div>

      {/* Navigation Header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-4 flex items-center justify-between border-b border-[var(--border-color)]">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-[#38bdf8] to-[#00f2fe] rounded-xl flex items-center justify-center text-[#090a0f] shadow-lg">
            <Shield className="w-5.5 h-5.5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight m-0 text-[var(--text-primary)]">AegisEye</h1>
            <p className="text-[10px] text-[var(--text-muted)] m-0 uppercase tracking-widest font-semibold">AI Proctor Node</p>
          </div>
        </div>
        <div className="flex items-space-x-4">
          <button 
            onClick={handleStartDemo}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--color-primary)] hover:shadow-sm transition-all"
          >
            {token ? 'Enter Dashboard' : 'Sign In'}
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="w-full max-w-5xl mx-auto px-6 py-12 flex-grow flex flex-col items-center justify-center text-center">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[var(--color-accent-glow)] border border-[#0284c7]/30 text-sky-500 text-xs font-semibold uppercase tracking-wider mb-6 animate-pulse">
          <Shield className="w-3.5 h-3.5" />
          <span>AI-Empowered Academic Integrity</span>
        </div>
        
        <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight text-[var(--text-primary)] max-w-3xl leading-tight mb-6">
          Next-Gen Intelligent Online <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-[#00f2fe]">Exam Monitoring</span>
        </h2>
        
        <p className="text-base md:text-lg text-[var(--text-secondary)] max-w-2xl mb-8 leading-relaxed">
          Secure online examinations with fully-automated, edge-level browser restrictions and computer vision AI proctoring that prevents cheating in real-time.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mb-16 justify-center">
          <button
            onClick={handleStartDemo}
            className="px-6 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-sky-500 to-[#00f2fe] text-[#090a0f] shadow-lg shadow-sky-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center space-x-2"
          >
            <span>Start Proctor Demo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('/login')}
            className="px-6 py-3.5 rounded-xl font-semibold bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] hover:border-sky-500 hover:shadow-md transition-all flex items-center justify-center"
          >
            Enter Admin Console
          </button>
        </div>

        {/* Telemetry Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full mb-20">
          {[
            { val: "99.8%", lbl: "Detection Accuracy" },
            { val: "< 1.2s", lbl: "Warning Latency" },
            { val: "25k+", lbl: "Exams Guarded" },
            { val: "95%", lbl: "Proctor Reduction" }
          ].map((stat, idx) => (
            <div key={idx} className="p-6 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-[var(--glow-shadow)]">
              <h3 className="text-2xl md:text-3xl font-extrabold text-[var(--color-primary)] mb-1">{stat.val}</h3>
              <p className="text-xs text-[var(--text-secondary)] uppercase tracking-wider font-semibold">{stat.lbl}</p>
            </div>
          ))}
        </div>

        {/* Features list */}
        <div className="text-left w-full mb-12">
          <div className="text-center mb-10">
            <h3 className="text-2xl md:text-3xl font-bold text-[var(--text-primary)]">Core Detection Engine</h3>
            <p className="text-sm text-[var(--text-secondary)]">Multiple AI sensory inputs analyzed locally to safeguard examinations.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { icon: Eye, title: "Eye & Gaze Tracking", desc: "Monitors eye iris vectors to detect when candidate looks away from the screen towards external cheat sheets." },
              { icon: Video, title: "Face Verification & Count", desc: "Verifies candidate identity prior to launch and issues immediate warnings if no face or multiple people appear in frame." },
              { icon: Mic, title: "Acoustic Noise Detection", desc: "Uses the microphone to track ambient room sound spikes and detect potential verbal instructions or voice helpers." },
              { icon: Monitor, title: "Lockdown Browser Environment", desc: "Tracks window focus events and tab switching, automatically locking clipboard cut/copy/paste and mouse right-clicks." },
              { icon: Smartphone, title: "Object Detection", desc: "OpenCV algorithms automatically search for cellular phone rectangles and suspicious electronics inside the frame." },
              { icon: Award, title: "Real-time Audits & Screenshots", desc: "Saves high-resolution webcam snapshots in the database with timestamps whenever integrity score anomalies trigger warnings." }
            ].map((feat, idx) => (
              <div key={idx} className="flex gap-4 p-6 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-sky-500/50 transition-all">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-[var(--bg-tertiary)] flex items-center justify-center text-sky-500 border border-[var(--border-color)]">
                  <feat.icon className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-[var(--text-primary)] mb-1">{feat.title}</h4>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Implementation Roadmap */}
        <section className="text-left w-full mb-12" aria-labelledby="roadmap-heading">
          <div className="text-center mb-10">
            <p className="text-xs text-sky-500 uppercase tracking-widest font-bold mb-2">Planned implementation milestones</p>
            <h3 id="roadmap-heading" className="text-2xl md:text-3xl font-bold text-[var(--text-primary)]">8-Module Development Roadmap</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { number: '01', title: 'Project analysis and code cleanup', desc: 'Understand current frontend and backend', icon: Code2 },
              { number: '02', title: 'Advanced AI face monitoring', desc: 'Face presence, multiple faces and head pose', icon: ScanFace },
              { number: '03', title: 'Eye tracking and object detection', desc: 'Gaze estimation and mobile phone detection', icon: Crosshair },
              { number: '04', title: 'Smart violation management', desc: 'Event logs, evidence and severity levels', icon: TriangleAlert },
              { number: '05', title: 'Real-time admin dashboard', desc: 'Live student monitoring and alerts', icon: LayoutDashboard },
              { number: '06', title: 'Backend and database', desc: 'Authentication, APIs and MongoDB', icon: Database },
              { number: '07', title: 'AI reports and analytics', desc: 'Exam summaries and PDF reports', icon: ChartNoAxesCombined },
              { number: '08', title: 'Testing and deployment', desc: 'Security, performance and live hosting', icon: FlaskConical },
            ].map((module) => (
              <article
                key={module.number}
                className="min-h-52 p-5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-sky-500/50 transition-all flex flex-col"
              >
                <div className="flex items-start justify-between mb-5">
                  <div className="w-10 h-10 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] flex items-center justify-center text-sky-500">
                    <module.icon className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-bold text-[var(--text-muted)]">{module.number}</span>
                </div>
                <h4 className="text-sm font-bold text-[var(--text-primary)] leading-snug mb-2">{module.title}</h4>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)] mb-5">{module.desc}</p>
                <div className="mt-auto flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--text-muted)]">Planned</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Global Footer */}
      <footer className="w-full max-w-6xl mx-auto px-6 py-6 border-t border-[var(--border-color)] flex flex-col md:flex-row items-center justify-between text-xs text-[var(--text-muted)]">
        <div className="flex space-x-6 mb-4 md:mb-0">
          <a href="#about" className="hover:text-[var(--text-primary)]">About System</a>
          <a href="#privacy" className="hover:text-[var(--text-primary)]">Privacy Standards (Edge AI)</a>
          <a href="#docs" className="hover:text-[var(--text-primary)]">API Integration docs</a>
        </div>
        <p>&copy; 2026 AegisEye AI Corporation. All academic rights reserved.</p>
      </footer>
    </div>
  );
};

export default Landing;

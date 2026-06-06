const API_BASE = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || 'API request failed');
  }

  return response.json();
}

export const login = (payload) => request('/auth/login', {
  method: 'POST',
  body: JSON.stringify(payload),
});

export const fetchStudentStats = (username) => {
  const query = username ? `?username=${encodeURIComponent(username)}` : '';
  return request(`/stats/student${query}`);
};

export const startExam = (payload) => request('/exams/start', {
  method: 'POST',
  body: JSON.stringify(payload),
});

export const submitExam = (payload) => request('/exams/submit', {
  method: 'POST',
  body: JSON.stringify(payload),
});

export const fetchAdminStats = () => request('/stats/admin');
export const fetchAdminSessions = () => request('/admin/sessions');
export const fetchExams = () => request('/exams');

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

export const register = (payload) => request('/auth/register', {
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
export const fetchFacultyExams = (username) => request(`/faculty/exams?faculty_username=${encodeURIComponent(username)}`);
export const createFacultyExam = (payload) => request('/faculty/exams', {
  method: 'POST',
  body: JSON.stringify(payload),
});
export const addFacultyQuestion = (payload) => request('/faculty/questions', {
  method: 'POST',
  body: JSON.stringify(payload),
});
export const assignExam = (payload) => request('/faculty/exams/assign', {
  method: 'POST',
  body: JSON.stringify(payload),
});
export const fetchStudentExams = (username) => request(`/student/exams?username=${encodeURIComponent(username)}`);

export const recordViolation = (payload) => request('/violations', {
  method: 'POST',
  body: JSON.stringify(payload),
});

export const reviewViolation = (violationId, payload) => request(`/violations/${violationId}/review`, {
  method: 'PATCH',
  body: JSON.stringify(payload),
});

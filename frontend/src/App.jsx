import React from "react";
import { Routes, Route } from "react-router-dom";

import Landing from "./views/Landing";
import StudentDashboard from "./views/StudentDashboard";
import AdminDashboard from "./views/AdminDashboard";
import Exam from "./views/Exam";
import ExamResult from "./views/ExamResult";
import Login from "./views/Login";
import FacultyDashboard from "./views/FacultyDashboard";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />

        <Route
          path="/student"
          element={<ProtectedRoute roles={["student"]}><StudentDashboard /></ProtectedRoute>}
        />

        <Route
          path="/admin"
          element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>}
        />

        <Route
          path="/faculty"
          element={<ProtectedRoute roles={["faculty"]}><FacultyDashboard /></ProtectedRoute>}
        />

        <Route
          path="/exam"
          element={<ProtectedRoute roles={["student"]}><Exam /></ProtectedRoute>}
        />
        <Route
          path="/exam/result"
          element={<ProtectedRoute roles={["student"]}><ExamResult /></ProtectedRoute>}
        />
      </Routes>
    </>
  );
}

export default App;
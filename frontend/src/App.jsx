import React from "react";
import { Routes, Route } from "react-router-dom";

import Landing from "./views/Landing";
import StudentDashboard from "./views/StudentDashboard";
import AdminDashboard from "./views/AdminDashboard";
import Exam from "./views/Exam";
import ExamResult from "./views/ExamResult";
import Login from "./views/Login";

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />

        <Route
          path="/student"
          element={<StudentDashboard />}
        />

        <Route
          path="/admin"
          element={<AdminDashboard />}
        />

        <Route
          path="/exam"
          element={<Exam />}
        />
        <Route
          path="/exam/result"
          element={<ExamResult />}
        />
      </Routes>
    </>
  );
}

export default App;
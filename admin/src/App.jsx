import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './Components/Navbar/Navbar'
import Admin from './Pages/Admin/Admin'
import DangNhap from './Pages/DangNhap/DangNhap'

const App = () => {
  // Kiểm tra đăng nhập
  const isAuthenticated = () => {
    const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
    return !!token
  }

  // Protected Route Component
  const ProtectedRoute = ({ children }) => {
    if (!isAuthenticated()) {
      return <Navigate to="/dang-nhap" replace />
    }
    return (
      <div>
        <Navbar />
        {children}
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/dang-nhap" element={<DangNhap />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Admin />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App
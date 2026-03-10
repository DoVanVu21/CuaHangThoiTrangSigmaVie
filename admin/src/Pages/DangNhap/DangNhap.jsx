import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './DangNhap.css'

const DangNhap = () => {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!email || !password) {
            setError('Vui lòng nhập email và mật khẩu')
            return
        }

        try {
            setLoading(true)
            const response = await fetch('http://localhost:4000/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            })

            const data = await response.json()

            if (!response.ok || !data.success) {
                setError(data.message || 'Đăng nhập thất bại')
                return
            }

            // Lưu token
            localStorage.setItem('token', data.token)
            localStorage.setItem('auto-token', data.token)

            // Chuyển đến dashboard
            navigate('/dashboard')
        } catch (err) {
            setError('Lỗi kết nối tới server. Vui lòng kiểm tra backend đã chạy chưa.')
            console.error('Login error:', err)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="admin-login-container">
            <div className="admin-login-box">
                <div className="admin-login-header">
                    <h1>Admin Panel</h1>
                    <p>Đăng nhập để tiếp tục</p>
                </div>

                <form onSubmit={handleSubmit} className="admin-login-form">
                    {error && (
                        <div className="admin-login-error">
                            {error}
                        </div>
                    )}

                    <div className="admin-form-group">
                        <label>Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Nhập email của bạn"
                            required
                        />
                    </div>

                    <div className="admin-form-group">
                        <label>Mật khẩu</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Nhập mật khẩu"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="admin-login-btn"
                        disabled={loading}
                    >
                        {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                    </button>
                </form>

                <div className="admin-login-footer">
                    <p>Chưa có tài khoản? Đăng ký từ <a href="http://localhost:3000/dang-nhap-dang-ky" target="_blank" rel="noopener noreferrer">trang chủ</a></p>
                </div>
            </div>
        </div>
    )
}

export default DangNhap



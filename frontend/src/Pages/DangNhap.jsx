import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './CSS/DangNhapDangKy.css'

const DangNhap = () => {
    const navigate = useNavigate()
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!email || !password) {
            alert('Vui lòng nhập email và mật khẩu')
            return
        }
        try {
            setLoading(true)
            console.log('Login Function Executed', { username, email, password })
            const res = await fetch('http://localhost:4000/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            })
            const data = await res.json()
            if (!res.ok || !data.success) {
                alert(data.message || 'Đăng nhập thất bại')
                return
            }
            localStorage.setItem('token', data.token)
            localStorage.setItem('auto-token', data.token)
            // Lưu thông tin hiển thị
            if (username) localStorage.setItem('username', username)
            if (email) localStorage.setItem('email', email)
            // Dispatch event để ShopContext reload cart
            window.dispatchEvent(new Event('login-success'))
            alert('Đăng nhập thành công')
            navigate('/')
        } catch (err) {
            alert('Lỗi kết nối tới server')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="dang-nhap-dang-ky">
            <div className="dang-nhap-dang-ky-container">
                <h1>Đăng Nhập</h1>
                <form onSubmit={handleSubmit} className="dang-nhap-dang-ky-form">
                    <input
                        type="text"
                        name="username"
                        placeholder="Tên người dùng"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />
                    <input
                        type="email"
                        name="email"
                        placeholder="Địa chỉ Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                    <input
                        type="password"
                        name="password"
                        placeholder="Mật khẩu"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    <div className="button-wrapper">
                        <button type="submit" disabled={loading} className="dang-ky-submit">
                            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                        </button>
                    </div>
                    <div className="forgot-password-text">Quên mật khẩu</div>
                </form>
                <div className="login-link-section">
                    <span>Bạn chưa có tài khoản? </span>
                    <Link to="/Đăng nhập" className="login-link">Đăng ký</Link>
                </div>
            </div>
        </div>
    )
}

export default DangNhap



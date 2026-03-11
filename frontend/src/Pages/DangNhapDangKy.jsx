import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import './CSS/DangNhapDangKy.css'

const DangNhapDangKy = () => {

  const [state, setState] = useState("DangNhapDangKy");
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
  })
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [showTermsModal, setShowTermsModal] = useState(false)
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (showTermsModal || showPrivacyModal) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    // Cleanup function to restore scroll when component unmounts
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [showTermsModal, showPrivacyModal])

  const changeHandler = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  }

  const DangNhap = async () => {
    console.log("Dang Nhap Thanh Cong");
    let responseData;
    await fetch('http://localhost:4000/DangNhapDangKy', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData),
    }).then(response => response.json()).then(data => {
      responseData = data;
    })
    if (responseData.success) {
      localStorage.setItem('auto-token', responseData.token);
      // Dispatch event để ShopContext reload cart (trước khi reload trang)
      window.dispatchEvent(new Event('login-success'));
      window.location.replace('/');
    }
    else {
      alert(responseData.errors)
    }


  }

  const DangKy = async () => {
    console.log('Login Function Executed', formData);
    if (!formData.username || !formData.email || !formData.password) {
      alert('Vui lòng điền đầy đủ thông tin');
      return;
    }
    if (formData.password !== confirmPassword) {
      alert('Mật khẩu xác nhận không khớp với mật khẩu');
      return;
    }
    try {
      const response = await fetch('http://localhost:4000/DangNhapDangKy', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (data.success) {
        localStorage.setItem('auto-token', data.token);
        if (formData.username) localStorage.setItem('username', formData.username);
        if (formData.email) localStorage.setItem('email', formData.email);
        // Dispatch event để ShopContext reload cart (trước khi reload trang)
        window.dispatchEvent(new Event('login-success'));
        alert('Đăng ký thành công!');
        window.location.replace('/');
      } else {
        alert(data.message || 'Đăng ký thất bại');
      }
    } catch (err) {
      console.error('Error:', err);
      alert('Lỗi kết nối tới server');
    }
  }

  return (
    <div className="dang-nhap-dang-ky">
      <div className="dang-nhap-dang-ky-container">
        <h1>Đăng Ký</h1>
        <div className="dang-nhap-dang-ky-form">
          <input type="text" name="username" value={formData.username} onChange={changeHandler} placeholder="Tên người dùng" />
          <input type="email" name="email" value={formData.email} onChange={changeHandler} placeholder="Địa chỉ Email" />
          <div className="password-input-wrapper">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={formData.password}
              onChange={changeHandler}
              placeholder="Mật khẩu"
            />
            <span
              className="password-toggle-icon"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                  <line x1="1" y1="1" x2="23" y2="23"></line>
                </svg>
              )}
            </span>
          </div>
          <div className="password-input-wrapper">
            <input
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu"
            />
            <span
              className="password-toggle-icon"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                  <line x1="1" y1="1" x2="23" y2="23"></line>
                </svg>
              )}
            </span>
          </div>
        </div>
        <div className="button-wrapper">
          <button className="dang-ky-submit" onClick={DangKy}>Tiếp tục</button>
        </div>

        <div className="login-link-section">
          <span>Bạn đã có tài khoản? </span>
          <Link to="/dang-nhap" className="login-link">Đăng nhập</Link>
        </div>

        <div className="terms-checkbox-section">
          <div className="terms-checkbox-row">
            <label className="terms-label">
              Bằng cách nhấn Đăng Ký Ngay, bạn đồng ý với
            </label>
          </div>
          <div className="terms-links">
            <button
              type="button"
              className="terms-link"
              onClick={() => setShowTermsModal(true)}
            >
              Điều Khoản Dịch Vụ
            </button>
            <span className="terms-and"> và </span>
            <button
              type="button"
              className="terms-link"
              onClick={() => setShowPrivacyModal(true)}
            >
              Chính Sách Bảo Mật
            </button>
          </div>
        </div>
      </div>

      {/* Terms Modal */}
      {showTermsModal && (
        <div className="modal-overlay" onClick={() => setShowTermsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Chính Sách Thanh Toán</h2>
              <button className="close-btn" onClick={() => setShowTermsModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="terms-content">
                <p><strong>Chính sách thanh toán được áp dụng cho tất cả các khách hàng mua sắm tại website Sigma Vie</strong></p>

                <p>Chúng tôi hiện đang cung cấp phương thức thanh toán sau:</p>

                <h3>1. Thanh toán khi nhận hàng (COD - Cash On Delivery)</h3>
                <p>Đây là hình thức thanh toán bằng tiền mặt trực tiếp cho nhân viên giao hàng ngay khi quý khách nhận được sản phẩm.</p>

                <h3>2. Quy trình thanh toán COD:</h3>
                <ul>
                  <li><strong>Bước 1:</strong> Quý khách chọn sản phẩm và tiến hành đặt hàng trên website.</li>
                  <li><strong>Bước 2:</strong> Tại trang thanh toán, quý khách chọn phương thức "Thanh toán khi nhận hàng (COD)".</li>
                  <li><strong>Bước 3:</strong> Sau khi nhân viên chăm sóc khách hàng liên hệ xác nhận đơn hàng, Sigma Vie sẽ tiến hành giao hàng.</li>
                  <li><strong>Bước 4:</strong> Quý khách kiểm tra sản phẩm (theo chính sách đồng kiểm) và thanh toán bằng tiền mặt trực tiếp cho nhân viên giao hàng.</li>
                </ul>

                <p>Chúng tôi cam kết mang lại trải nghiệm mua sắm thuận tiện và an toàn cho quý khách hàng.</p>

                <h3>3. Liên hệ hỗ trợ:</h3>
                <p>Nếu có bất kỳ thắc mắc nào liên quan đến chính sách thanh toán, quý khách vui lòng liên hệ với bộ phận Chăm sóc khách hàng của Sigma Vie:</p>
                <ul>
                  <li><strong>Hotline mua hàng:</strong> 0384985984</li>
                  <li><strong>Email:</strong> sigmavie@gmail.com</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Modal */}
      {showPrivacyModal && (
        <div className="modal-overlay" onClick={() => setShowPrivacyModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Chính Sách Bảo Mật</h2>
              <button className="close-btn" onClick={() => setShowPrivacyModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="terms-content">
                <p><strong>Chính sách bảo mật thông tin khách hàng tại Sigma Vie</strong></p>

                <h3>1. Thu thập thông tin</h3>
                <p>Chúng tôi chỉ thu thập những thông tin cần thiết để xử lý đơn hàng và cung cấp dịch vụ tốt nhất cho khách hàng.</p>

                <h3>2. Sử dụng thông tin</h3>
                <p>Thông tin khách hàng chỉ được sử dụng cho mục đích:</p>
                <ul>
                  <li>Xử lý và giao hàng đơn hàng</li>
                  <li>Chăm sóc khách hàng</li>
                  <li>Thông báo về sản phẩm và khuyến mãi</li>
                </ul>

                <h3>3. Bảo mật thông tin</h3>
                <p>Sigma Vie cam kết bảo mật tuyệt đối thông tin cá nhân của khách hàng và không chia sẻ với bên thứ ba khi chưa có sự đồng ý.</p>

                <h3>4. Liên hệ</h3>
                <p>Mọi thắc mắc về chính sách bảo mật, vui lòng liên hệ:</p>
                <ul>
                  <li><strong>Hotline:</strong> 0384985984</li>
                  <li><strong>Email:</strong> sigmavie@gmail.com</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DangNhapDangKy

import React, { useEffect, useState, useContext } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { ShopContext } from '../Context/ShopContext'
import './CSS/Payment.css'

const VNPayReturn = () => {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const { clearCart, loadCartFromDB } = useContext(ShopContext)
    const [loading, setLoading] = useState(true)
    const success = searchParams.get('success') === 'true'
    const message = searchParams.get('message')
    const orderId = searchParams.get('orderId')
    const orderNumber = searchParams.get('orderNumber')

    useEffect(() => {
        // Set loading false sau khi component mount
        setLoading(false)

        // Nếu thanh toán thành công, clear cart và reload từ DB
        if (success) {
            const clearAndReloadCart = async () => {
                clearCart()
                await loadCartFromDB()
            }
            clearAndReloadCart()

            // Tự động chuyển hướng sau 3 giây nếu thành công
            const timer = setTimeout(() => {
                navigate('/don-hang-da-dat')
            }, 3000)
            return () => clearTimeout(timer)
        }
    }, [success, navigate, clearCart, loadCartFromDB])

    if (loading) {
        return (
            <div className="payment-page">
                <div className="payment-container">
                    <div className="payment-loading">Đang xử lý...</div>
                </div>
            </div>
        )
    }

    return (
        <div className="payment-page">
            <div className="payment-container">
                {success ? (
                    <div className="payment-success">
                        <h2>✓ Thanh toán thành công!</h2>
                        {orderNumber && (
                            <p>Mã đơn hàng: {orderNumber}</p>
                        )}
                        <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '8px' }}>
                            Đơn hàng của bạn đã được xác nhận và sẽ được xử lý sớm nhất.
                        </p>
                        <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '8px' }}>
                            Đang chuyển hướng về trang đơn hàng...
                        </p>
                        <button
                            onClick={() => navigate('/don-hang-da-dat')}
                            className="btn-primary"
                            style={{ marginTop: '20px' }}
                        >
                            Xem đơn hàng ngay
                        </button>
                    </div>
                ) : (
                    <div className="payment-error">
                        <h2>✗ Thanh toán thất bại</h2>
                        {message && (
                            <p style={{ color: '#ef4444', marginTop: '10px' }}>
                                {decodeURIComponent(message)}
                            </p>
                        )}
                        {orderId && (
                            <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '10px' }}>
                                Mã đơn hàng: {orderId}
                            </p>
                        )}
                        <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                            <button
                                onClick={() => navigate('/don-hang-da-dat')}
                                className="btn-secondary"
                            >
                                Xem đơn hàng
                            </button>
                            {orderId && (
                                <button
                                    onClick={() => navigate(`/payment/${orderId}`)}
                                    className="btn-primary"
                                >
                                    Thử lại thanh toán
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default VNPayReturn




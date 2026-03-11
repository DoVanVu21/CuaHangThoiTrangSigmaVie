import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import './CSS/Payment.css'

const Payment = () => {
    const { orderId } = useParams()
    const navigate = useNavigate()
    const [order, setOrder] = useState(null)
    const [loading, setLoading] = useState(true)
    const [processing, setProcessing] = useState(false)

    useEffect(() => {
        fetchOrderData()
    }, [orderId])

    const fetchOrderData = async () => {
        try {
            const response = await fetch(`http://localhost:4000/payment/order/${orderId}`)
            const data = await response.json()

            if (data.success) {
                setOrder(data.data)
            } else {
                alert('Không tìm thấy đơn hàng')
                navigate('/don-hang-da-dat')
            }
        } catch (error) {
            console.error('Error fetching order:', error)
            alert('Lỗi khi tải thông tin đơn hàng')
        } finally {
            setLoading(false)
        }
    }

    const handleVNPayPayment = async () => {
        if (!order) return

        setProcessing(true)

        try {
            const response = await fetch('http://localhost:4000/payment/vnpay/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    orderId: orderId
                })
            })

            const data = await response.json()
            if (data.success) {
                // Redirect đến VNPay
                window.location.href = data.data.paymentUrl
            } else {
                alert('Lỗi khi tạo thanh toán VNPay: ' + (data.message || 'Lỗi không xác định'))
                setProcessing(false)
            }
        } catch (error) {
            console.error('Error creating VNPay payment:', error)
            alert('Lỗi khi tạo thanh toán VNPay')
            setProcessing(false)
        }
    }

    const formatPrice = (price) => {
        return new Intl.NumberFormat('vi-VN').format(price) + '₫'
    }

    if (loading) {
        return (
            <div className="payment-page">
                <div className="payment-container">
                    <div className="payment-loading">Đang tải...</div>
                </div>
            </div>
        )
    }

    if (!order) {
        return null
    }

    if (order.paymentStatus === 'paid') {
        return (
            <div className="payment-page">
                <div className="payment-container">
                    <div className="payment-success">
                        <h2>✓ Đơn hàng đã được thanh toán</h2>
                        <p>Mã đơn hàng: {order.orderNumber}</p>
                        <button onClick={() => navigate('/don-hang-da-dat')} className="btn-primary">
                            Xem đơn hàng
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="payment-page">
            <div className="payment-container">
                <div className="payment-header">
                    <h1>Thanh Toán Đơn Hàng</h1>
                    <p className="order-number">Mã đơn: {order.orderNumber}</p>
                </div>

                <div className="payment-content">
                    {/* Thông tin đơn hàng */}
                    <div className="payment-order-info">
                        <h2>Thông tin đơn hàng</h2>
                        <div className="order-summary">
                            <div className="summary-row">
                                <span>Tổng tiền:</span>
                                <span className="total-amount">{formatPrice(order.total)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Phương thức thanh toán */}
                    <div className="payment-methods-section">
                        <h2>Thanh toán đơn hàng</h2>

                        <div className="payment-method-content">
                            <div className="vnpay-payment-container">
                                <h3>Thanh toán qua VNPay</h3>
                                <p className="payment-description">
                                    Bạn sẽ được chuyển đến trang thanh toán VNPay để hoàn tất giao dịch.
                                    VNPay hỗ trợ thanh toán qua thẻ ATM, thẻ tín dụng, ví điện tử và Internet Banking.
                                </p>

                                <div className="payment-info">
                                    <div className="info-item">
                                        <span className="info-label">Mã đơn hàng:</span>
                                        <span className="info-value">{order.orderNumber}</span>
                                    </div>
                                    <div className="info-item highlight">
                                        <span className="info-label">Số tiền:</span>
                                        <span className="info-value">{formatPrice(order.total)}</span>
                                    </div>
                                </div>

                                <button
                                    onClick={handleVNPayPayment}
                                    disabled={processing}
                                    className="btn-pay"
                                >
                                    {processing ? 'Đang xử lý...' : 'Thanh toán qua VNPay'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="payment-footer">
                    <button onClick={() => navigate('/don-hang-da-dat')} className="btn-secondary">
                        Quay lại đơn hàng
                    </button>
                </div>
            </div>
        </div>
    )
}

export default Payment
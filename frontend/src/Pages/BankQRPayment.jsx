import React, { useState, useEffect, useContext } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ShopContext } from '../Context/ShopContext'
import './CSS/BankQRPayment.css'

const BankQRPayment = () => {
    const { orderId } = useParams()
    const navigate = useNavigate()
    const { clearCart, loadCartFromDB } = useContext(ShopContext)
    const [order, setOrder] = useState(null)
    const [bankInfo, setBankInfo] = useState(null)
    const [loading, setLoading] = useState(true)
    const [timeLeft, setTimeLeft] = useState(600) // 10 phút = 600 giây
    const [transactionId, setTransactionId] = useState('')

    useEffect(() => {
        fetchOrderData()
        fetchBankInfo()
    }, [orderId])

    // Bộ đếm ngược 10 phút
    useEffect(() => {
        if (!order || order.paymentStatus === 'paid') return

        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer)
                    alert('Thời gian thanh toán đã hết!')
                    navigate('/don-hang-da-dat')
                    return 0
                }
                return prev - 1
            })
        }, 1000)

        return () => clearInterval(timer)
    }, [order, navigate])

    // Tự động chuyển hướng khi thanh toán thành công
    useEffect(() => {
        if (order && order.paymentStatus === 'paid') {
            // Xóa giỏ hàng và tải lại từ DB khi thanh toán thành công
            const clearAndReloadCart = async () => {
                clearCart()
                await loadCartFromDB()
            }
            clearAndReloadCart()

            // Đã thanh toán thành công, tự động chuyển về trang chủ
            const timer = setTimeout(() => {
                navigate('/', { replace: true })
            }, 2000)
            return () => clearTimeout(timer)
        }
    }, [order?.paymentStatus, navigate, clearCart, loadCartFromDB])

    // Tự động kiểm tra trạng thái thanh toán mỗi 3 giây
    useEffect(() => {
        if (!order || !orderId || order.paymentStatus === 'paid') return

        let isMounted = true
        let intervalId = null

        const checkPaymentStatus = async () => {
            try {
                const response = await fetch(`http://localhost:4000/payment/status/${orderId}`)
                const data = await response.json()

                if (!isMounted) return

                if (data.success && data.data) {
                    const currentPaymentStatus = data.data.paymentStatus
                    console.log('Checking payment status:', currentPaymentStatus, 'Current order status:', order?.paymentStatus)

                    if (currentPaymentStatus === 'paid') {
                        console.log('Payment confirmed! Updating order state...')
                        // Xóa giỏ hàng và tải lại từ DB khi thanh toán thành công
                        clearCart()
                        loadCartFromDB()

                        // Cập nhật trạng thái đơn hàng để kích hoạt useEffect chuyển hướng
                        setOrder(prev => {
                            if (prev && prev.paymentStatus !== 'paid') {
                                console.log('Updating order paymentStatus to paid')
                                // Gửi thông báo cho admin
                                fetch('http://localhost:4000/admin/notify-payment', {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json'
                                    },
                                    body: JSON.stringify({
                                        orderId: orderId,
                                        orderNumber: prev.orderNumber,
                                        total: prev.total
                                    })
                                }).catch(err => console.error('Error notifying admin:', err))

                                return { ...prev, paymentStatus: 'paid' }
                            }
                            return prev
                        })
                        // Dừng kiểm tra định kỳ khi đã thanh toán
                        if (intervalId) {
                            clearInterval(intervalId)
                        }
                    } else if (currentPaymentStatus !== order?.paymentStatus) {
                        // Cập nhật trạng thái đơn hàng nếu có thay đổi
                        setOrder(prev => prev ? { ...prev, paymentStatus: currentPaymentStatus } : null)
                    }
                }
            } catch (error) {
                console.error('Error checking payment status:', error)
            }
        }

        // Kiểm tra ngay lập tức
        checkPaymentStatus()

        // Kiểm tra mỗi 3 giây
        intervalId = setInterval(checkPaymentStatus, 3000)

        return () => {
            isMounted = false
            if (intervalId) {
                clearInterval(intervalId)
            }
        }
    }, [orderId])

    const fetchOrderData = async () => {
        try {
            const response = await fetch(`http://localhost:4000/payment/order/${orderId}`)
            const data = await response.json()

            if (data.success) {
                setOrder(data.data)
                // Tạo mã giao dịch nếu chưa có
                if (data.data.transactionId) {
                    setTransactionId(data.data.transactionId)
                } else {
                    // Tạo mã giao dịch từ orderId và timestamp
                    const txId = `${Date.now()}_${orderId.toString().slice(-8)}`
                    setTransactionId(txId)
                }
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

    const fetchBankInfo = async () => {
        try {
            const response = await fetch('http://localhost:4000/api/bank-info')
            const data = await response.json()
            if (data.success && data.data) {
                setBankInfo(data.data)
            }
        } catch (error) {
            console.error('Error fetching bank info:', error)
        }
    }

    // Lấy URL QR code - chỉ dùng QR code từ admin
    const getQRCodeUrl = () => {
        // Chỉ dùng hình ảnh QR code từ admin
        if (bankInfo && bankInfo.qrCodeImage) {
            return bankInfo.qrCodeImage
        }
        return ''
    }

    const formatPrice = (price) => {
        return new Intl.NumberFormat('vi-VN').format(price) + '₫'
    }

    const formatTime = (seconds) => {
        const minutes = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${minutes.toString().padStart(2, '0')} : ${secs.toString().padStart(2, '0')}`
    }


    if (loading || !order || !bankInfo) {
        return (
            <div className="bank-qr-payment-page">
                <div className="bank-qr-payment-container">
                    <div className="loading">Đang tải...</div>
                </div>
            </div>
        )
    }

    if (order.paymentStatus === 'paid') {
        return (
            <div className="bank-qr-payment-page">
                <div className="bank-qr-payment-container">
                    <div className="payment-success">
                        <h2>✓ Thanh toán thành công!</h2>
                        <p>Mã đơn hàng: {order.orderNumber}</p>
                        <p style={{ fontSize: '14px', color: '#6b7280', marginTop: '8px' }}>
                            Đang chuyển về trang chủ...
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="bank-qr-payment-page">
            <div className="bank-qr-payment-container">
                <div className="payment-header">
                    <h1>Thanh Toán Qua QR Code</h1>
                    <p className="order-number">Mã đơn: {order.orderNumber}</p>
                </div>

                <div className="payment-content">
                    {/* Thông tin đơn hàng */}
                    <div className="order-info-section">
                        <h2>Thông tin đơn hàng</h2>
                        <div className="payment-details">
                            <div className="payment-detail-row">
                                <span className="detail-label">Giá trị đơn hàng:</span>
                                <span className="detail-value">{formatPrice(order.total)}</span>
                            </div>
                            <div className="payment-detail-row">
                                <span className="detail-label">Số tiền thanh toán:</span>
                                <span className="detail-value amount">{formatPrice(order.total)}</span>
                            </div>
                            <div className="payment-detail-row">
                                <span className="detail-label">Mã giao dịch:</span>
                                <div className="detail-value-group">
                                    <span className="detail-value">{transactionId}</span>
                                    <button
                                        className="copy-btn-small"
                                        onClick={() => {
                                            navigator.clipboard.writeText(transactionId)
                                            alert('Đã sao chép mã giao dịch!')
                                        }}
                                    >
                                        Sao chép
                                    </button>
                                </div>
                            </div>
                            <div className="payment-detail-row">
                                <span className="detail-label">Nội dung:</span>
                                <div className="detail-value-group">
                                    <span className="detail-value">{`Sigma Vie - thanh toán đơn hàng:${order.orderNumber}`}</span>
                                    <button
                                        className="copy-btn-small"
                                        onClick={() => {
                                            navigator.clipboard.writeText(`Sigma Vie - thanh toán đơn hàng:${order.orderNumber}`)
                                            alert('Đã sao chép nội dung!')
                                        }}
                                    >
                                        Sao chép
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="countdown-section">
                            <span className="countdown-label">Giao dịch kết thúc trong</span>
                            <span className="countdown-timer">{formatTime(timeLeft)}</span>
                        </div>
                    </div>

                    {/* Mã QR */}
                    {bankInfo && bankInfo.qrCodeImage && (
                        <div className="qr-code-section">
                            <h2>Quét mã QR để thanh toán</h2>
                            <div className="qr-code-wrapper">
                                <img src={getQRCodeUrl()} alt="QR Code" className="qr-code" />
                            </div>
                            <p className="qr-instruction">
                                <strong>Hướng dẫn:</strong> Mở ứng dụng ngân hàng (Vietcombank, BIDV, Techcombank, VPBank...) và quét mã QR này để thanh toán. Sau khi thanh toán thành công, đơn hàng sẽ được xử lý tự động.
                            </p>
                        </div>
                    )}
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

export default BankQRPayment
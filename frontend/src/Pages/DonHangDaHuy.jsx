import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import './CSS/DonHangDaDat.css'

const DonHangDaHuy = () => {
    const navigate = useNavigate()
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchCancelledOrders()
    }, [])

    const fetchCancelledOrders = async () => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            if (!token) {
                navigate('/dang-nhap')
                return
            }

            const response = await fetch('http://localhost:4000/orders', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })

            const data = await response.json()
            if (data.success) {
                // Chỉ lấy các đơn hàng đã hủy
                const cancelledOrders = data.data.filter(order => order.status === 'cancelled')
                setOrders(cancelledOrders)
            }
        } catch (error) {
            console.error('Error fetching cancelled orders:', error)
        } finally {
            setLoading(false)
        }
    }

    const getStatusText = (status) => {
        const statusMap = {
            'pending': 'Chờ xử lý',
            'confirmed': 'Đã xác nhận',
            'processing': 'Đang xử lý',
            'shipped': 'Đang giao hàng',
            'delivered': 'Đã giao hàng',
            'cancelled': 'Đã hủy'
        }
        return statusMap[status] || status
    }

    const getStatusClass = (status) => {
        const classMap = {
            'pending': 'status-pending',
            'confirmed': 'status-confirmed',
            'processing': 'status-processing',
            'shipped': 'status-shipped',
            'delivered': 'status-delivered',
            'cancelled': 'status-cancelled'
        }
        return classMap[status] || ''
    }

    if (loading) {
        return (
            <div className="orders-page">
                <div className="orders-container">
                    <h2 className="orders-title">Đơn hàng đã hủy</h2>
                    <div className="orders-card">
                        <div className="orders-loading">Đang tải...</div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="orders-page">
            <div className="orders-container">
                <h2 className="orders-title">Đơn hàng đã hủy</h2>

                {orders.length === 0 ? (
                    <div className="orders-card">
                        <div className="orders-empty-title">Chưa có đơn hàng nào đã hủy</div>
                        <div className="orders-empty-desc">Các đơn hàng bạn đã hủy sẽ hiển thị ở đây.</div>
                    </div>
                ) : (
                    <div className="orders-list">
                        {orders.map((order) => (
                            <div key={order._id} className="order-card">
                                <div className="order-header">
                                    <div className="order-info">
                                        <h3 className="order-number">Đơn hàng: {order.orderNumber}</h3>
                                        <p className="order-date">
                                            Ngày đặt: {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                                        </p>
                                        {order.updatedAt && (
                                            <p className="order-date" style={{ fontSize: '12px', color: '#991b1b' }}>
                                                Ngày hủy: {new Date(order.updatedAt).toLocaleDateString('vi-VN')}
                                            </p>
                                        )}
                                    </div>
                                    <div className={`order-status ${getStatusClass(order.status)}`}>
                                        {getStatusText(order.status)}
                                    </div>
                                </div>

                                <div className="order-items">
                                    {order.items.map((item, index) => (
                                        <div key={index} className="order-item">
                                            <img src={item.image} alt={item.name} className="order-item-image" />
                                            <div className="order-item-info">
                                                <p className="order-item-name">{item.name}</p>
                                                <p className="order-item-details">
                                                    {item.price.toLocaleString('vi-VN')}₫ x {item.quantity}
                                                </p>
                                            </div>
                                            <p className="order-item-total">
                                                {(item.price * item.quantity).toLocaleString('vi-VN')}₫
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                <div className="order-footer">
                                    <div className="order-address">
                                        <p><strong>Giao đến:</strong> {order.shippingAddress.fullName}</p>
                                        <p>{order.shippingAddress.address}, {order.shippingAddress.city}</p>
                                        <p>SĐT: {order.shippingAddress.phone}</p>
                                    </div>
                                    <div className="order-footer-right">
                                        <div className="order-total">
                                            <p className="order-total-label">Tổng cộng:</p>
                                            <p className="order-total-amount">{order.total.toLocaleString('vi-VN')}₫</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default DonHangDaHuy


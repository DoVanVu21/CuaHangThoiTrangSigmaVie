import React, { useState, useEffect } from 'react'
import './QuanLyDonHang.css'

const QuanLyDonHang = () => {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [selectedOrder, setSelectedOrder] = useState(null)
    const [showModal, setShowModal] = useState(false)
    const [filters, setFilters] = useState({
        status: 'all',
        search: '',
        page: 1
    })
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1
    })
    const [updateStatus, setUpdateStatus] = useState({
        status: '',
        trackingNumber: ''
    })

    useEffect(() => {
        fetchOrders()
        checkPaymentNotifications()

        // Kiểm tra thanh toán mới mỗi 5 giây
        const checkNewPayments = setInterval(() => {
            fetchOrders()
            checkPaymentNotifications()
        }, 5000)

        return () => clearInterval(checkNewPayments)
    }, [filters])

    const checkPaymentNotifications = async () => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch('http://localhost:4000/admin/payment-notifications', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            const data = await response.json()
            if (data.success && data.data) {
                const notification = data.data
                // Kiểm tra xem có phải thông báo mới không (trong vòng 2 phút)
                const notificationTime = new Date(notification.timestamp)
                const now = new Date()
                const diffSeconds = (now - notificationTime) / 1000

                if (diffSeconds < 120 && (!paymentNotification || paymentNotification.orderId !== notification.orderId)) {
                    setPaymentNotification(notification)
                    alert(`💰 Thanh toán mới!\n\nMã đơn: ${notification.orderNumber}\nSố tiền: ${formatPrice(notification.total)}\n\nVui lòng kiểm tra và xác nhận đơn hàng.`)
                }
            }
        } catch (error) {
            console.error('Error checking payment notifications:', error)
        }
    }

    const fetchOrders = async () => {
        try {
            setLoading(true)
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const queryParams = new URLSearchParams({
                status: filters.status,
                search: filters.search,
                page: filters.page,
                limit: '20'
            }).toString()

            const response = await fetch(`http://localhost:4000/admin/orders?${queryParams}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })

            const data = await response.json()
            if (data.success) {
                setOrders(data.data || [])
                setPagination(data.pagination || {})
            }
        } catch (error) {
            console.error('Error fetching orders:', error)
            alert('Lỗi khi tải danh sách đơn hàng')
        } finally {
            setLoading(false)
        }
    }

    const handleFilterChange = (key, value) => {
        setFilters(prev => {
            // Nếu thay đổi status hoặc search thì reset về trang 1
            // Nếu thay đổi page thì giữ nguyên giá trị mới
            if (key === 'page') {
                return {
                    ...prev,
                    [key]: value
                }
            } else {
                return {
                    ...prev,
                    [key]: value,
                    page: 1 // Reset về trang 1 khi filter
                }
            }
        })
    }

    const handleViewOrder = async (orderId) => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch(`http://localhost:4000/orders/${orderId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })

            const data = await response.json()
            if (data.success) {
                setSelectedOrder(data.data)
                setUpdateStatus({
                    status: data.data.status,
                    trackingNumber: data.data.trackingNumber || ''
                })
                setShowModal(true)
            }
        } catch (error) {
            console.error('Error fetching order details:', error)
            alert('Lỗi khi tải chi tiết đơn hàng')
        }
    }

    const handleUpdateStatus = async () => {
        if (!selectedOrder) return

        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch(`http://localhost:4000/orders/${selectedOrder._id}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    status: updateStatus.status,
                    trackingNumber: updateStatus.trackingNumber
                })
            })

            const data = await response.json()
            if (data.success) {
                alert('Cập nhật trạng thái đơn hàng thành công!')
                setShowModal(false)
                fetchOrders() // Refresh danh sách
            } else {
                alert(data.message || 'Cập nhật thất bại')
            }
        } catch (error) {
            console.error('Error updating order status:', error)
            alert('Lỗi khi cập nhật trạng thái đơn hàng')
        }
    }

    const handleConfirmPayment = async () => {
        if (!selectedOrder) return

        if (!window.confirm('Bạn có chắc chắn muốn xác nhận đơn hàng này đã được thanh toán?')) {
            return
        }

        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch(`http://localhost:4000/payment/confirm/${selectedOrder._id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    status: 'success',
                    paymentMethod: selectedOrder.paymentMethod || 'zalopay'
                })
            })

            const data = await response.json()
            if (data.success) {
                alert('Xác nhận thanh toán thành công!')
                setShowModal(false)
                fetchOrders() // Refresh danh sách
            } else {
                alert(data.message || 'Xác nhận thanh toán thất bại')
            }
        } catch (error) {
            console.error('Error confirming payment:', error)
            alert('Lỗi khi xác nhận thanh toán')
        }
    }

    const formatPrice = (price) => {
        return new Intl.NumberFormat('vi-VN').format(price) + '₫'
    }

    const formatDate = (date) => {
        const d = new Date(date)
        const day = String(d.getDate()).padStart(2, '0')
        const month = String(d.getMonth() + 1).padStart(2, '0')
        const year = d.getFullYear()
        const hours = String(d.getHours()).padStart(2, '0')
        const minutes = String(d.getMinutes()).padStart(2, '0')
        return `${day}/${month}/${year} ${hours}:${minutes}`
    }

    const getStatusBadge = (status) => {
        const statusMap = {
            'pending': { text: 'Chờ xử lý', class: 'status-pending' },
            'confirmed': { text: 'Đã xác nhận', class: 'status-confirmed' },
            'processing': { text: 'Đang xử lý', class: 'status-processing' },
            'shipped': { text: 'Đang vận chuyển', class: 'status-shipped' },
            'delivered': { text: 'Giao hàng thành công', class: 'status-delivered' },
            'cancelled': { text: 'Đơn hàng bị hủy', class: 'status-cancelled' }
        }
        const statusInfo = statusMap[status] || { text: status, class: 'status-default' }
        return <span className={`status-badge ${statusInfo.class}`}>{statusInfo.text}</span>
    }

    const getPaymentStatusBadge = (status) => {
        const statusMap = {
            'unpaid': { text: 'Chưa thanh toán', class: 'payment-unpaid' },
            'paid': { text: 'Đã thanh toán', class: 'payment-paid' },
            'refunded': { text: 'Đã hoàn tiền', class: 'payment-refunded' }
        }
        const statusInfo = statusMap[status] || { text: status, class: 'payment-default' }
        return <span className={`payment-badge ${statusInfo.class}`}>{statusInfo.text}</span>
    }

    return (
        <div className='quan-ly-don-hang'>
            <div className='quan-ly-don-hang-header'>
                <h1>Quản Lý Đơn Hàng</h1>
            </div>

            {/* Filters */}
            <div className='quan-ly-don-hang-filters'>
                <div className='filter-group'>
                    <label>Trạng thái:</label>
                    <select
                        value={filters.status}
                        onChange={(e) => handleFilterChange('status', e.target.value)}
                    >
                        <option value="all">Tất cả</option>
                        <option value="pending">Chờ xử lý</option>
                        <option value="confirmed">Đã xác nhận</option>
                        <option value="processing">Đang xử lý</option>
                        <option value="shipped">Đang vận chuyển</option>
                        <option value="delivered">Giao hàng thành công</option>
                        <option value="cancelled">Đã hủy</option>
                    </select>
                </div>

                <div className='filter-group'>
                    <label>Tìm kiếm:</label>
                    <input
                        type="text"
                        placeholder="Mã đơn, tên khách hàng, SĐT..."
                        value={filters.search}
                        onChange={(e) => handleFilterChange('search', e.target.value)}
                    />
                </div>

                <button onClick={fetchOrders} className='refresh-btn'>
                    Làm mới
                </button>
            </div>

            {/* Orders Table */}
            {loading ? (
                <div className='loading'>Đang tải...</div>
            ) : (
                <>
                    <div className='quan-ly-don-hang-table-container'>
                        <table className='quan-ly-don-hang-table'>
                            <thead>
                                <tr>
                                    <th>Mã đơn</th>
                                    <th>Khách hàng</th>
                                    <th>Số điện thoại</th>
                                    <th>Tổng tiền</th>
                                    <th>Trạng thái</th>
                                    <th>Thanh toán</th>
                                    <th>Ngày đặt</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.length > 0 ? (
                                    orders.map((order) => (
                                        <tr key={order._id}>
                                            <td>#{order.orderNumber}</td>
                                            <td>{order.shippingAddress?.fullName || 'N/A'}</td>
                                            <td>{order.shippingAddress?.phone || 'N/A'}</td>
                                            <td>{formatPrice(order.total)}</td>
                                            <td>{getStatusBadge(order.status)}</td>
                                            <td>{getPaymentStatusBadge(order.paymentStatus)}</td>
                                            <td>{formatDate(order.createdAt)}</td>
                                            <td>
                                                <button
                                                    className='view-btn'
                                                    onClick={() => handleViewOrder(order._id)}
                                                >
                                                    Xem chi tiết
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="8" className='no-data'>
                                            Không có đơn hàng nào
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {pagination.totalPages > 1 && (
                        <div className='pagination'>
                            <button
                                onClick={() => handleFilterChange('page', pagination.page - 1)}
                                disabled={pagination.page === 1}
                                className='pagination-btn'
                            >
                                ← Trước
                            </button>
                            <span className='pagination-info'>
                                Trang {pagination.page} / {pagination.totalPages}
                                ({pagination.total} đơn hàng)
                            </span>
                            <button
                                onClick={() => handleFilterChange('page', pagination.page + 1)}
                                disabled={pagination.page >= pagination.totalPages}
                                className='pagination-btn'
                            >
                                Sau →
                            </button>
                        </div>
                    )}
                </>
            )}

            {/* Order Detail Modal */}
            {showModal && selectedOrder && (
                <div className='modal-overlay' onClick={() => setShowModal(false)}>
                    <div className='modal-content' onClick={(e) => e.stopPropagation()}>
                        <div className='modal-header'>
                            <h2>Chi tiết đơn hàng #{selectedOrder.orderNumber}</h2>
                            <button className='close-btn' onClick={() => setShowModal(false)}>
                                ✕
                            </button>
                        </div>

                        <div className='modal-body'>
                            {/* Order Info */}
                            <div className='order-section'>
                                <h3>Thông tin đơn hàng</h3>
                                <div className='info-grid'>
                                    <div>
                                        <strong>Trạng thái:</strong> {getStatusBadge(selectedOrder.status)}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                                        <div>
                                            <strong>Thanh toán:</strong> {getPaymentStatusBadge(selectedOrder.paymentStatus)}
                                        </div>
                                        {selectedOrder.paymentStatus === 'unpaid' && selectedOrder.paymentMethod === 'zalopay' && (
                                            <button
                                                onClick={handleConfirmPayment}
                                                style={{
                                                    padding: '6px 12px',
                                                    background: '#28a745',
                                                    color: 'white',
                                                    border: 'none',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer',
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    transition: 'background 0.2s'
                                                }}
                                                onMouseOver={(e) => e.target.style.background = '#218838'}
                                                onMouseOut={(e) => e.target.style.background = '#28a745'}
                                            >
                                                ✓ Xác nhận thanh toán
                                            </button>
                                        )}
                                    </div>
                                    <div>
                                        <strong>Phương thức:</strong> {
                                            selectedOrder.paymentMethod === 'cod' ? 'COD' :
                                                selectedOrder.paymentMethod === 'bank_transfer' ? 'Chuyển khoản' :
                                                    selectedOrder.paymentMethod === 'zalopay' ? 'ZaloPay (Chuyển khoản)' :
                                                        selectedOrder.paymentMethod === 'e_wallet' ? 'Ví điện tử' :
                                                            selectedOrder.paymentMethod === 'credit_card' ? 'Thẻ tín dụng' :
                                                                selectedOrder.paymentMethod
                                        }
                                    </div>
                                    <div>
                                        <strong>Ngày đặt:</strong> {formatDate(selectedOrder.createdAt)}
                                    </div>
                                </div>
                            </div>

                            {/* Shipping Address */}
                            <div className='order-section'>
                                <h3>Địa chỉ giao hàng</h3>
                                <div className='address-info'>
                                    <p><strong>Họ tên:</strong> {selectedOrder.shippingAddress?.fullName}</p>
                                    <p><strong>SĐT:</strong> {selectedOrder.shippingAddress?.phone}</p>
                                    <p><strong>Địa chỉ:</strong> {selectedOrder.shippingAddress?.address}</p>
                                    <p>
                                        <strong>Phường/Xã:</strong> {selectedOrder.shippingAddress?.ward || 'N/A'}
                                    </p>
                                    <p>
                                        <strong>Quận/Huyện:</strong> {selectedOrder.shippingAddress?.district || 'N/A'}
                                    </p>
                                    <p><strong>Thành phố:</strong> {selectedOrder.shippingAddress?.city}</p>
                                    {selectedOrder.shippingAddress?.note && (
                                        <p><strong>Ghi chú:</strong> {selectedOrder.shippingAddress.note}</p>
                                    )}
                                </div>
                            </div>

                            {/* Order Items */}
                            <div className='order-section'>
                                <h3>Sản phẩm</h3>
                                <div className='order-items'>
                                    {selectedOrder.items?.map((item, idx) => (
                                        <div key={idx} className='order-item'>
                                            <img src={item.image} alt={item.name} className='item-image' />
                                            <div className='item-info'>
                                                <p className='item-name'>{item.name}</p>
                                                <p className='item-details'>
                                                    Số lượng: {item.quantity} |
                                                    Giá: {formatPrice(item.price)} |
                                                    Size: {item.size || 'M'}
                                                </p>
                                            </div>
                                            <div className='item-total'>
                                                {formatPrice(item.price * item.quantity)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Order Summary */}
                            <div className='order-section'>
                                <h3>Tổng kết</h3>
                                <div className='order-summary'>
                                    <div className='summary-row'>
                                        <span>Tạm tính:</span>
                                        <span>{formatPrice(selectedOrder.subtotal)}</span>
                                    </div>
                                    <div className='summary-row'>
                                        <span>Phí vận chuyển:</span>
                                        <span>{formatPrice(selectedOrder.shippingFee)}</span>
                                    </div>
                                    {selectedOrder.discount > 0 && (
                                        <div className='summary-row'>
                                            <span>Giảm giá:</span>
                                            <span>-{formatPrice(selectedOrder.discount)}</span>
                                        </div>
                                    )}
                                    <div className='summary-row total'>
                                        <span>Tổng cộng:</span>
                                        <span>{formatPrice(selectedOrder.total)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Bank Transfer Info */}
                            {selectedOrder.paymentMethod === 'zalopay' && selectedOrder.bankTransferInfo && (
                                <div className='order-section'>
                                    <h3>Thông tin chuyển khoản</h3>
                                    <div className='bank-transfer-info'>
                                        {selectedOrder.bankTransferInfo.imageUrl && (
                                            <div className='transfer-image'>
                                                <strong>Ảnh chứng từ:</strong>
                                                <img
                                                    src={selectedOrder.bankTransferInfo.imageUrl}
                                                    alt="Chứng từ chuyển khoản"
                                                    style={{ maxWidth: '100%', marginTop: '8px', borderRadius: '8px' }}
                                                />
                                            </div>
                                        )}
                                        {selectedOrder.bankTransferInfo.note && (
                                            <div className='transfer-note' style={{ marginTop: '12px' }}>
                                                <strong>Ghi chú:</strong>
                                                <p style={{ marginTop: '4px', color: '#6b7280' }}>
                                                    {selectedOrder.bankTransferInfo.note}
                                                </p>
                                            </div>
                                        )}
                                        {selectedOrder.bankTransferInfo.submittedAt && (
                                            <div style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
                                                <strong>Thời gian gửi:</strong> {formatDate(selectedOrder.bankTransferInfo.submittedAt)}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Update Status */}
                            <div className='order-section'>
                                <h3>Cập nhật trạng thái</h3>
                                <div className='update-status-form'>
                                    <div className='form-group'>
                                        <label>Trạng thái:</label>
                                        <select
                                            value={updateStatus.status}
                                            onChange={(e) => setUpdateStatus(prev => ({
                                                ...prev,
                                                status: e.target.value
                                            }))}
                                        >
                                            <option value="pending">Chờ xử lý</option>
                                            <option value="confirmed">Đã xác nhận</option>
                                            <option value="processing">Đang xử lý</option>
                                            <option value="shipped">Đang vận chuyển</option>
                                            <option value="delivered">Giao hàng thành công</option>
                                            <option value="cancelled">Đã hủy</option>
                                        </select>
                                    </div>
                                    <div className='form-group'>
                                        <label>Mã vận đơn:</label>
                                        <input
                                            type="text"
                                            placeholder="Nhập mã vận đơn..."
                                            value={updateStatus.trackingNumber}
                                            onChange={(e) => setUpdateStatus(prev => ({
                                                ...prev,
                                                trackingNumber: e.target.value
                                            }))}
                                        />
                                    </div>
                                    {selectedOrder.trackingNumber && (
                                        <div className='tracking-info'>
                                            <strong>Mã vận đơn hiện tại:</strong> {selectedOrder.trackingNumber}
                                        </div>
                                    )}
                                    <button onClick={handleUpdateStatus} className='update-btn'>
                                        Cập nhật
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default QuanLyDonHang


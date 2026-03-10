import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import './QuanLyKhachHang.css'

const QuanLyKhachHang = () => {
    const navigate = useNavigate()
    const [customers, setCustomers] = useState([])
    const [loading, setLoading] = useState(true)
    const [selectedCustomer, setSelectedCustomer] = useState(null)
    const [showModal, setShowModal] = useState(false)
    const [filters, setFilters] = useState({
        search: '',
        page: 1
    })
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1
    })

    useEffect(() => {
        fetchCustomers()
    }, [filters])

    const fetchCustomers = async () => {
        try {
            setLoading(true)
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')

            if (!token) {
                alert('Vui lòng đăng nhập để xem danh sách khách hàng')
                return
            }

            const queryParams = new URLSearchParams({
                search: filters.search,
                page: filters.page,
                limit: '20'
            }).toString()

            console.log('Fetching customers from:', `http://localhost:4000/admin/customers?${queryParams}`)

            const response = await fetch(`http://localhost:4000/admin/customers?${queryParams}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            })

            console.log('Response status:', response.status)

            if (!response.ok) {
                // Nếu lỗi 401 (Unauthorized), token không hợp lệ hoặc đã hết hạn
                if (response.status === 401) {
                    // Xóa token cũ
                    localStorage.removeItem('token')
                    localStorage.removeItem('auto-token')
                    // Chuyển về trang đăng nhập
                    alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
                    navigate('/dang-nhap')
                    return
                }

                const errorData = await response.json().catch(() => ({ message: 'Lỗi không xác định' }))
                console.error('Error response:', errorData)
                throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
            }

            const data = await response.json()
            console.log('Customers data:', data)

            if (data.success) {
                setCustomers(data.data || [])
                setPagination(data.pagination || {})
            } else {
                throw new Error(data.message || 'Lỗi khi tải dữ liệu')
            }
        } catch (error) {
            console.error('Error fetching customers:', error)

            // Kiểm tra nếu lỗi là do kết nối (network error)
            if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                alert(`Lỗi kết nối tới server!\n\nVui lòng kiểm tra:\n1. Backend server đã chạy chưa? (http://localhost:4000)\n2. Mở Console (F12) để xem lỗi chi tiết`)
            } else {
                alert(`Lỗi khi tải danh sách khách hàng: ${error.message}\n\nVui lòng kiểm tra:\n1. Backend server đã chạy chưa?\n2. Đã đăng nhập vào admin panel chưa?\n3. Mở Console (F12) để xem lỗi chi tiết`)
            }
        } finally {
            setLoading(false)
        }
    }

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({
            ...prev,
            [key]: value,
            page: 1 // Reset về trang 1 khi filter
        }))
    }

    const handleViewCustomer = async (customerId) => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch(`http://localhost:4000/admin/customers/${customerId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })

            if (!response.ok) {
                if (response.status === 401) {
                    localStorage.removeItem('token')
                    localStorage.removeItem('auto-token')
                    alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
                    navigate('/dang-nhap')
                    return
                }
            }

            const data = await response.json()
            if (data.success) {
                setSelectedCustomer(data.data)
                setShowModal(true)
            }
        } catch (error) {
            console.error('Error fetching customer details:', error)
            alert('Lỗi khi tải chi tiết khách hàng')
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
        return `${day}/${month}/${year}`
    }

    const getStatusBadge = (status) => {
        const statusMap = {
            'pending': { text: 'Chờ xử lý', class: 'status-pending' },
            'confirmed': { text: 'Đã xác nhận', class: 'status-confirmed' },
            'processing': { text: 'Đang xử lý', class: 'status-processing' },
            'shipped': { text: 'Đang vận chuyển', class: 'status-shipped' },
            'delivered': { text: 'Giao hàng thành công', class: 'status-delivered' },
            'cancelled': { text: 'Đã hủy', class: 'status-cancelled' }
        }
        const statusInfo = statusMap[status] || { text: status, class: 'status-default' }
        return <span className={`status-badge ${statusInfo.class}`}>{statusInfo.text}</span>
    }

    return (
        <div className='quan-ly-khach-hang'>
            <div className='quan-ly-khach-hang-header'>
                <h1>Quản Lý Khách Hàng</h1>
            </div>

            {/* Filters */}
            <div className='quan-ly-khach-hang-filters'>
                <div className='filter-group'>
                    <label>Tìm kiếm:</label>
                    <input
                        type="text"
                        placeholder="Tên, email khách hàng..."
                        value={filters.search}
                        onChange={(e) => handleFilterChange('search', e.target.value)}
                    />
                </div>

                <button onClick={fetchCustomers} className='refresh-btn'>
                    Làm mới
                </button>
            </div>

            {/* Customers Table */}
            {loading ? (
                <div className='loading'>Đang tải...</div>
            ) : (
                <>
                    <div className='quan-ly-khach-hang-table-container'>
                        <table className='quan-ly-khach-hang-table'>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Tên khách hàng</th>
                                    <th>Email</th>
                                    <th>Ngày đăng ký</th>
                                    <th>Tổng đơn hàng</th>
                                    <th>Đơn thành công</th>
                                    <th>Tổng chi tiêu</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {customers.length > 0 ? (
                                    customers.map((customer) => (
                                        <tr key={customer._id}>
                                            <td>{customer.id}</td>
                                            <td>{customer.name}</td>
                                            <td>{customer.email}</td>
                                            <td>{formatDate(customer.date)}</td>
                                            <td>{customer.totalOrders}</td>
                                            <td>{customer.successfulOrders}</td>
                                            <td>{formatPrice(customer.totalSpent)}</td>
                                            <td>
                                                <button
                                                    className='view-btn'
                                                    onClick={() => handleViewCustomer(customer._id)}
                                                >
                                                    Xem chi tiết
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="8" className='no-data'>
                                            Không có khách hàng nào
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
                                ({pagination.total} khách hàng)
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

            {/* Customer Detail Modal */}
            {showModal && selectedCustomer && (
                <div className='modal-overlay' onClick={() => setShowModal(false)}>
                    <div className='modal-content' onClick={(e) => e.stopPropagation()}>
                        <div className='modal-header'>
                            <h2>Chi tiết khách hàng {selectedCustomer.id}</h2>
                            <button className='close-btn' onClick={() => setShowModal(false)}>
                                ✕
                            </button>
                        </div>

                        <div className='modal-body'>
                            {/* Customer Info */}
                            <div className='customer-section'>
                                <h3>Thông tin khách hàng</h3>
                                <div className='info-grid'>
                                    <div>
                                        <strong>Tên:</strong> {selectedCustomer.name || 'N/A'}
                                    </div>
                                    <div>
                                        <strong>Email:</strong> {selectedCustomer.email || 'N/A'}
                                    </div>
                                    <div>
                                        <strong>Ngày đăng ký:</strong> {formatDate(selectedCustomer.date)}
                                    </div>
                                    <div>
                                        <strong>ID:</strong> {selectedCustomer.id}
                                    </div>
                                </div>
                            </div>

                            {/* Statistics */}
                            <div className='customer-section'>
                                <h3>Thống kê</h3>
                                <div className='stats-grid'>
                                    <div className='stat-item'>
                                        <div className='stat-label'>Tổng đơn hàng</div>
                                        <div className='stat-value'>{selectedCustomer.totalOrders}</div>
                                    </div>
                                    <div className='stat-item'>
                                        <div className='stat-label'>Đơn thành công</div>
                                        <div className='stat-value success'>{selectedCustomer.successfulOrders}</div>
                                    </div>
                                    <div className='stat-item'>
                                        <div className='stat-label'>Tổng chi tiêu</div>
                                        <div className='stat-value revenue'>{formatPrice(selectedCustomer.totalSpent)}</div>
                                    </div>
                                </div>
                            </div>

                            {/* Recent Orders */}
                            <div className='customer-section'>
                                <h3>Đơn hàng gần đây</h3>
                                {selectedCustomer.orders && selectedCustomer.orders.length > 0 ? (
                                    <div className='orders-list'>
                                        <table className='orders-table'>
                                            <thead>
                                                <tr>
                                                    <th>Mã đơn</th>
                                                    <th>Ngày đặt</th>
                                                    <th>Tổng tiền</th>
                                                    <th>Trạng thái</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {selectedCustomer.orders.map((order) => (
                                                    <tr key={order._id}>
                                                        <td>#{order.orderNumber}</td>
                                                        <td>{formatDate(order.createdAt)}</td>
                                                        <td>{formatPrice(order.total)}</td>
                                                        <td>{getStatusBadge(order.status)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className='no-orders'>
                                        <p>Khách hàng chưa có đơn hàng nào</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default QuanLyKhachHang


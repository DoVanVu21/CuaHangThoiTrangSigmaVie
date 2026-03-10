import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import './QuanLyNguoiDung.css'

const QuanLyNguoiDung = () => {
    const navigate = useNavigate()
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [selectedUser, setSelectedUser] = useState(null)
    const [showModal, setShowModal] = useState(false)
    const [showStatsModal, setShowStatsModal] = useState(false)
    const [userStats, setUserStats] = useState(null)
    const [filters, setFilters] = useState({
        search: '',
        role: '',
        page: 1
    })
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalUsers: 0,
        limit: 10
    })

    useEffect(() => {
        fetchUsers()
    }, [filters])

    // Cleanup function to restore body scroll when component unmounts
    useEffect(() => {
        return () => {
            document.body.classList.remove('modal-open')
            document.body.style.position = ''
            document.body.style.width = ''
            document.body.style.height = ''
        }
    }, [])

    const fetchUsers = async () => {
        try {
            setLoading(true)
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')

            if (!token) {
                alert('Vui lòng đăng nhập để xem danh sách người dùng')
                return
            }

            const queryParams = new URLSearchParams({
                search: filters.search,
                role: filters.role,
                page: filters.page,
                limit: '10'
            }).toString()

            console.log('Fetching users from:', `http://localhost:4000/admin/users?${queryParams}`)

            const response = await fetch(`http://localhost:4000/admin/users?${queryParams}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            })

            console.log('Response status:', response.status)

            if (!response.ok) {
                if (response.status === 401) {
                    localStorage.removeItem('token')
                    localStorage.removeItem('auto-token')
                    alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
                    navigate('/dang-nhap')
                    return
                }

                if (response.status === 403) {
                    alert('Bạn không có quyền truy cập chức năng này!')
                    return
                }

                const errorData = await response.json().catch(() => ({ message: 'Lỗi không xác định' }))
                console.error('Error response:', errorData)
                throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
            }

            const data = await response.json()
            console.log('Users data:', data)

            if (data.success) {
                setUsers(data.data.users || [])
                setPagination(data.data.pagination || {})
            } else {
                throw new Error(data.message || 'Lỗi khi tải dữ liệu')
            }
        } catch (error) {
            console.error('Error fetching users:', error)

            if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                alert(`Lỗi kết nối tới server!\n\nVui lòng kiểm tra:\n1. Backend server đã chạy chưa? (http://localhost:4000)\n2. Mở Console (F12) để xem lỗi chi tiết`)
            } else {
                alert(`Lỗi khi tải danh sách người dùng: ${error.message}\n\nVui lòng kiểm tra:\n1. Backend server đã chạy chưa?\n2. Đã đăng nhập vào admin panel chưa?\n3. Mở Console (F12) để xem lỗi chi tiết`)
            }
        } finally {
            setLoading(false)
        }
    }

    const fetchUserStats = async () => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch('http://localhost:4000/admin/users-stats', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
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
                throw new Error('Lỗi khi tải thống kê')
            }

            const data = await response.json()
            if (data.success) {
                setUserStats(data.data)
                setShowStatsModal(true)
                // Prevent body scroll when modal opens
                document.body.classList.add('modal-open')
            }
        } catch (error) {
            console.error('Error fetching user stats:', error)
            alert('Lỗi khi tải thống kê người dùng')
        }
    }

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({
            ...prev,
            [key]: value,
            page: 1 // Reset về trang 1 khi filter
        }))
    }

    const closeModal = () => {
        setShowModal(false)
        setSelectedUser(null)
        // Restore body scroll when modal closes
        document.body.classList.remove('modal-open')
        document.body.style.position = ''
        document.body.style.width = ''
        document.body.style.height = ''
    }

    const closeStatsModal = () => {
        setShowStatsModal(false)
        setUserStats(null)
        // Restore body scroll when modal closes
        document.body.classList.remove('modal-open')
        document.body.style.position = ''
        document.body.style.width = ''
        document.body.style.height = ''
    }

    const handleViewUser = async (userId) => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch(`http://localhost:4000/admin/users/${userId}`, {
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
                setSelectedUser(data.data.user)
                setShowModal(true)
                // Prevent body scroll when modal opens
                document.body.classList.add('modal-open')
            }
        } catch (error) {
            console.error('Error fetching user details:', error)
            alert('Lỗi khi tải chi tiết người dùng')
        }
    }

    const handleUpdateRole = async (userId, newRole) => {
        if (!window.confirm(`Bạn có chắc chắn muốn thay đổi quyền thành "${newRole}"?`)) {
            return
        }

        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch(`http://localhost:4000/admin/users/${userId}/role`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ role: newRole })
            })

            const data = await response.json()

            if (!response.ok) {
                if (response.status === 401) {
                    localStorage.removeItem('token')
                    localStorage.removeItem('auto-token')
                    alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
                    navigate('/dang-nhap')
                    return
                }
                throw new Error(data.message || 'Lỗi khi cập nhật quyền')
            }

            if (data.success) {
                alert(data.message)
                fetchUsers() // Refresh danh sách
                closeModal() // Đóng modal nếu đang mở
            } else {
                throw new Error(data.message || 'Lỗi khi cập nhật quyền')
            }
        } catch (error) {
            console.error('Error updating user role:', error)
            alert(`Lỗi khi cập nhật quyền: ${error.message}`)
        }
    }

    const handleToggleActive = async (userId, currentStatus) => {
        const action = currentStatus ? 'vô hiệu hóa' : 'kích hoạt'
        if (!window.confirm(`Bạn có chắc chắn muốn ${action} tài khoản này?`)) {
            return
        }

        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch(`http://localhost:4000/admin/users/${userId}/toggle-active`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            })

            const data = await response.json()

            if (!response.ok) {
                if (response.status === 401) {
                    localStorage.removeItem('token')
                    localStorage.removeItem('auto-token')
                    alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
                    navigate('/dang-nhap')
                    return
                }
                throw new Error(data.message || 'Lỗi khi thay đổi trạng thái')
            }

            if (data.success) {
                alert(data.message)
                fetchUsers() // Refresh danh sách
                closeModal() // Đóng modal nếu đang mở
            } else {
                throw new Error(data.message || 'Lỗi khi thay đổi trạng thái')
            }
        } catch (error) {
            console.error('Error toggling user active:', error)
            alert(`Lỗi khi thay đổi trạng thái: ${error.message}`)
        }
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

    const getRoleBadge = (role) => {
        const roleMap = {
            'admin': { text: 'Quản trị viên', class: 'role-admin' },
            'user': { text: 'Người dùng', class: 'role-user' }
        }
        const roleInfo = roleMap[role] || { text: role, class: 'role-default' }
        return <span className={`role-badge ${roleInfo.class}`}>{roleInfo.text}</span>
    }

    const getStatusBadge = (isActive) => {
        return (
            <span className={`status-badge ${isActive ? 'status-active' : 'status-inactive'}`}>
                {isActive ? 'Hoạt động' : 'Vô hiệu hóa'}
            </span>
        )
    }

    return (
        <div className='quan-ly-nguoi-dung'>
            <div className='quan-ly-nguoi-dung-header'>
                <h1>Quản Lý Người Dùng và Phân Quyền</h1>
                <button onClick={fetchUserStats} className='stats-btn'>
                    Thống kê
                </button>
            </div>

            {/* Filters */}
            <div className='quan-ly-nguoi-dung-filters'>
                <div className='filter-group'>
                    <label>Tìm kiếm:</label>
                    <input
                        type="text"
                        placeholder="Tên, email người dùng..."
                        value={filters.search}
                        onChange={(e) => handleFilterChange('search', e.target.value)}
                    />
                </div>

                <div className='filter-group'>
                    <label>Quyền:</label>
                    <select
                        value={filters.role}
                        onChange={(e) => handleFilterChange('role', e.target.value)}
                    >
                        <option value="">Tất cả</option>
                        <option value="user">Người dùng</option>
                        <option value="admin">Quản trị viên</option>
                    </select>
                </div>

                <button onClick={fetchUsers} className='refresh-btn'>
                    Làm mới
                </button>
            </div>

            {/* Users Table */}
            {loading ? (
                <div className='loading'>Đang tải...</div>
            ) : (
                <>
                    <div className='quan-ly-nguoi-dung-table-container'>
                        <table className='quan-ly-nguoi-dung-table'>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Tên người dùng</th>
                                    <th>Email</th>
                                    <th>Quyền</th>
                                    <th>Trạng thái</th>
                                    <th>Ngày đăng ký</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.length > 0 ? (
                                    users.map((user) => (
                                        <tr key={user._id}>
                                            <td>{user._id.slice(-6)}</td>
                                            <td>{user.name}</td>
                                            <td>{user.email}</td>
                                            <td>{getRoleBadge(user.role)}</td>
                                            <td>{getStatusBadge(user.isActive)}</td>
                                            <td>{formatDate(user.date)}</td>
                                            <td>
                                                <div className='action-buttons'>
                                                    <button
                                                        className='view-btn'
                                                        onClick={() => handleViewUser(user._id)}
                                                        title="Xem chi tiết"
                                                    >
                                                        Xem
                                                    </button>
                                                    <button
                                                        className={`role-btn ${user.role === 'admin' ? 'demote' : 'promote'}`}
                                                        onClick={() => handleUpdateRole(user._id, user.role === 'admin' ? 'user' : 'admin')}
                                                        title={user.role === 'admin' ? 'Hủy quyền admin' : 'Cấp quyền admin'}
                                                    >
                                                        {user.role === 'admin' ? 'Hủy' : 'Cấp'}
                                                    </button>
                                                    <button
                                                        className={`toggle-btn ${user.isActive ? 'deactivate' : 'activate'}`}
                                                        onClick={() => handleToggleActive(user._id, user.isActive)}
                                                        title={user.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
                                                    >
                                                        {user.isActive ? 'Khóa' : 'Mở'}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="7" className='no-data'>
                                            Không có người dùng nào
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
                                onClick={() => handleFilterChange('page', pagination.currentPage - 1)}
                                disabled={pagination.currentPage === 1}
                                className='pagination-btn'
                            >
                                ← Trước
                            </button>
                            <span className='pagination-info'>
                                Trang {pagination.currentPage} / {pagination.totalPages}
                                ({pagination.totalUsers} người dùng)
                            </span>
                            <button
                                onClick={() => handleFilterChange('page', pagination.currentPage + 1)}
                                disabled={pagination.currentPage >= pagination.totalPages}
                                className='pagination-btn'
                            >
                                Sau →
                            </button>
                        </div>
                    )}
                </>
            )}

            {/* User Detail Modal */}
            {showModal && selectedUser && (
                <div className='modal-overlay' onClick={closeModal}>
                    <div className='modal-content' onClick={(e) => e.stopPropagation()}>
                        <div className='modal-header'>
                            <h2>Chi tiết người dùng</h2>
                            <button className='close-btn' onClick={closeModal}>
                                ✕
                            </button>
                        </div>

                        <div className='modal-body'>
                            {/* User Info */}
                            <div className='user-section'>
                                <h3>Thông tin cơ bản</h3>
                                <div className='info-grid'>
                                    <div>
                                        <strong>ID:</strong> {selectedUser.id}
                                    </div>
                                    <div>
                                        <strong>Tên:</strong> {selectedUser.name || 'N/A'}
                                    </div>
                                    <div>
                                        <strong>Email:</strong> {selectedUser.email || 'N/A'}
                                    </div>
                                    <div>
                                        <strong>Quyền:</strong> {getRoleBadge(selectedUser.role)}
                                    </div>
                                    <div>
                                        <strong>Trạng thái:</strong> {getStatusBadge(selectedUser.isActive)}
                                    </div>
                                    <div>
                                        <strong>Ngày đăng ký:</strong> {formatDate(selectedUser.date)}
                                    </div>
                                    <div>
                                        <strong>Số đơn hàng:</strong> {selectedUser.orderCount || 0}
                                    </div>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className='user-section'>
                                <h3>Thao tác</h3>
                                <div className='action-buttons-modal'>
                                    <button
                                        className={`role-btn-modal ${selectedUser.role === 'admin' ? 'demote' : 'promote'}`}
                                        onClick={() => handleUpdateRole(selectedUser.id, selectedUser.role === 'admin' ? 'user' : 'admin')}
                                    >
                                        {selectedUser.role === 'admin' ? 'Hủy quyền Admin' : 'Cấp quyền Admin'}
                                    </button>
                                    <button
                                        className={`toggle-btn-modal ${selectedUser.isActive ? 'deactivate' : 'activate'}`}
                                        onClick={() => handleToggleActive(selectedUser.id, selectedUser.isActive)}
                                    >
                                        {selectedUser.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* User Stats Modal */}
            {showStatsModal && userStats && (
                <div className='modal-overlay' onClick={closeStatsModal}>
                    <div className='modal-content stats-modal' onClick={(e) => e.stopPropagation()}>
                        <div className='modal-header'>
                            <h2>Thống kê người dùng</h2>
                            <button className='close-btn' onClick={closeStatsModal}>
                                ✕
                            </button>
                        </div>

                        <div className='modal-body'>
                            <div className='stats-overview'>
                                <div className='stat-card'>
                                    <div className='stat-info'>
                                        <div className='stat-number'>{userStats.overview.totalUsers}</div>
                                        <div className='stat-label'>Tổng người dùng</div>
                                    </div>
                                </div>
                                <div className='stat-card'>
                                    <div className='stat-info'>
                                        <div className='stat-number'>{userStats.overview.totalAdmins}</div>
                                        <div className='stat-label'>Quản trị viên</div>
                                    </div>
                                </div>
                                <div className='stat-card'>
                                    <div className='stat-info'>
                                        <div className='stat-number'>{userStats.overview.totalRegularUsers}</div>
                                        <div className='stat-label'>Người dùng thường</div>
                                    </div>
                                </div>
                                <div className='stat-card'>
                                    <div className='stat-info'>
                                        <div className='stat-number'>{userStats.overview.activeUsers}</div>
                                        <div className='stat-label'>Đang hoạt động</div>
                                    </div>
                                </div>
                                <div className='stat-card'>
                                    <div className='stat-info'>
                                        <div className='stat-number'>{userStats.overview.inactiveUsers}</div>
                                        <div className='stat-label'>Vô hiệu hóa</div>
                                    </div>
                                </div>
                            </div>

                            {userStats.monthlyRegistrations && userStats.monthlyRegistrations.length > 0 && (
                                <div className='monthly-stats'>
                                    <h3>Đăng ký theo tháng (6 tháng gần nhất)</h3>
                                    <div className='monthly-chart'>
                                        {userStats.monthlyRegistrations.map((month, index) => (
                                            <div key={index} className='month-item'>
                                                <div className='month-label'>
                                                    {month._id.month}/{month._id.year}
                                                </div>
                                                <div className='month-bar'>
                                                    <div
                                                        className='month-fill'
                                                        style={{
                                                            height: `${Math.max(20, (month.count / Math.max(...userStats.monthlyRegistrations.map(m => m.count))) * 100)}px`
                                                        }}
                                                    ></div>
                                                </div>
                                                <div className='month-count'>{month.count}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default QuanLyNguoiDung

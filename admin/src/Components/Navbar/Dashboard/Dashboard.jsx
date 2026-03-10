import React, { useState, useEffect, useRef } from 'react'
import './Dashboard.css'
import {
    LineChart,
    Line,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts'

const Dashboard = () => {
    const [currentTime, setCurrentTime] = useState(new Date())
    const [stats, setStats] = useState({
        totalCustomers: 0,
        totalProducts: 0,
        totalOrders: 0,
        totalRevenue: 0,
        ordersByStatus: {}
    })
    const [orders, setOrders] = useState([])
    const [newCustomers, setNewCustomers] = useState([])
    const [revenueData, setRevenueData] = useState([])
    const [revenuePeriod, setRevenuePeriod] = useState('30days')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        // Cập nhật thời gian mỗi giây
        const timer = setInterval(() => {
            setCurrentTime(new Date())
        }, 1000)

        // Load dữ liệu
        fetchDashboardData()

        // Refresh khách hàng mới mỗi 10 giây
        const refreshCustomers = setInterval(() => {
            fetchNewCustomers()
        }, 10000)

        return () => {
            clearInterval(timer)
            clearInterval(refreshCustomers)
        }
    }, [])

    const fetchDashboardData = async () => {
        try {
            setLoading(true)
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')

            // Fetch stats
            const statsResponse = await fetch('http://localhost:4000/admin/stats', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            if (statsResponse.ok) {
                const statsData = await statsResponse.json()
                if (statsData.success) {
                    setStats({
                        totalCustomers: statsData.data?.totalCustomers || 0,
                        totalProducts: statsData.data?.totalProducts || 0,
                        totalOrders: statsData.data?.totalOrders || 0,
                        totalRevenue: statsData.data?.totalRevenue || 0,
                        ordersByStatus: statsData.data?.ordersByStatus || {}
                    })
                }
            }

            // Fetch revenue data
            const revenueResponse = await fetch(`http://localhost:4000/admin/stats/revenue?period=${revenuePeriod}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            if (revenueResponse.ok) {
                const revenueData = await revenueResponse.json()
                if (revenueData.success) {
                    // Format data for chart
                    const formattedData = revenueData.data.map(item => {
                        if (revenuePeriod === '12months') {
                            return {
                                name: `Tháng ${item._id.month}/${item._id.year}`,
                                revenue: item.revenue,
                                orders: item.orders
                            }
                        } else {
                            return {
                                name: `${item._id.day}/${item._id.month}`,
                                revenue: item.revenue,
                                orders: item.orders
                            }
                        }
                    })
                    setRevenueData(formattedData)
                }
            }

            // Fetch recent orders
            const ordersResponse = await fetch('http://localhost:4000/admin/stats/recent-orders?limit=10', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            if (ordersResponse.ok) {
                const ordersData = await ordersResponse.json()
                if (ordersData.success) {
                    setOrders(ordersData.data || [])
                }
            }

            // Fetch products count
            const productsResponse = await fetch('http://localhost:4000/all-sanpham')
            if (productsResponse.ok) {
                const productsData = await productsResponse.json()
                if (productsData.success) {
                    setStats(prev => ({
                        ...prev,
                        totalProducts: productsData.data?.length || 0
                    }))
                }
            }

            // Fetch new customers
            await fetchNewCustomers(token)
        } catch (error) {
            console.error('Error fetching dashboard data:', error)
        } finally {
            setLoading(false)
        }
    }

    const fetchNewCustomers = async (token) => {
        try {
            const authToken = token || localStorage.getItem('auto-token') || localStorage.getItem('token')
            if (!authToken) {
                console.error('No token found for fetching customers')
                return
            }

            const customersResponse = await fetch('http://localhost:4000/admin/customers/new?limit=10', {
                headers: {
                    'Authorization': `Bearer ${authToken}`
                }
            })

            if (customersResponse.ok) {
                const customersData = await customersResponse.json()
                console.log('Customers data:', customersData)
                if (customersData.success) {
                    console.log(`Setting ${customersData.data?.length || 0} customers`)
                    setNewCustomers(customersData.data || [])
                } else {
                    console.error('API returned success=false:', customersData.message)
                }
            } else {
                const errorData = await customersResponse.json().catch(() => ({}))
                console.error('Failed to fetch customers:', customersResponse.status, errorData)
            }
        } catch (error) {
            console.error('Error fetching new customers:', error)
        }
    }

    useEffect(() => {
        fetchDashboardData()
    }, [revenuePeriod])

    const formatDate = (date) => {
        const d = new Date(date)
        const days = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']
        const dayName = days[d.getDay()]
        const day = String(d.getDate()).padStart(2, '0')
        const month = String(d.getMonth() + 1).padStart(2, '0')
        const year = d.getFullYear()
        const hours = String(d.getHours()).padStart(2, '0')
        const minutes = String(d.getMinutes()).padStart(2, '0')
        const seconds = String(d.getSeconds()).padStart(2, '0')
        return `${dayName}, ${day}/${month}/${year} - ${hours} giờ ${minutes} phút ${seconds} giây`
    }

    const formatPrice = (price) => {
        return new Intl.NumberFormat('vi-VN').format(price) + '₫'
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
        <div className='dashboard-container'>
            <div className='dashboard-header'>
                <div className='dashboard-header-left'>
                    <div className='user-info'>
                        <div className='user-avatar'>VT</div>
                        <div className='user-details'>
                            <h3>Đỗ Văn Vũ</h3>
                            <p>Chào mừng bạn trở lại</p>
                        </div>
                    </div>
                </div>
                <div className='dashboard-header-right'>
                    <div className='current-time'>{formatDate(currentTime)}</div>
                </div>
            </div>

            <div className='dashboard-content'>
                {/* Summary Cards */}
                <div className='stats-cards'>
                    <div className='stat-card'>
                        <div className='stat-info'>
                            <h3>TỔNG KHÁCH HÀNG</h3>
                            <p className='stat-number'>{stats.totalCustomers}</p>
                            <p className='stat-description'>Tổng số khách hàng được quản lý</p>
                        </div>
                    </div>

                    <div className='stat-card'>
                        <div className='stat-info'>
                            <h3>TỔNG SẢN PHẨM</h3>
                            <p className='stat-number'>{stats.totalProducts}</p>
                            <p className='stat-description'>Sản phẩm đang có trong kho</p>
                        </div>
                    </div>

                    <div className='stat-card'>
                        <div className='stat-info'>
                            <h3>TỔNG ĐƠN HÀNG</h3>
                            <p className='stat-number'>{stats.totalOrders}</p>
                            <p className='stat-description'>Đơn đã tạo trong hệ thống</p>
                        </div>
                    </div>

                    <div className='stat-card'>
                        <div className='stat-info'>
                            <h3>TỔNG DOANH THU</h3>
                            <p className='stat-number'>{formatPrice(stats.totalRevenue)}</p>
                            <p className='stat-description'>Tổng doanh thu</p>
                        </div>
                    </div>
                </div>

                {/* Orders Table */}
                <div className='dashboard-section'>
                    <div className='section-title'>
                        <span className='section-dot' />
                        <h2>Tình trạng đơn hàng</h2>
                    </div>
                    <div className='table-container'>
                        <table className='dashboard-table'>
                            <thead>
                                <tr>
                                    <th>ID đơn hàng</th>
                                    <th>Tên khách hàng</th>
                                    <th>Tổng tiền</th>
                                    <th>Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.length > 0 ? (
                                    orders.map((order) => (
                                        <tr key={order._id}>
                                            <td>#{order.orderNumber}</td>
                                            <td>{order.shippingAddress?.fullName || 'N/A'}</td>
                                            <td>{formatPrice(order.total)}</td>
                                            <td>{getStatusBadge(order.status)}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" className='no-data'>Chưa có dữ liệu đơn hàng</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Charts Section */}
                <div className='charts-section'>
                    {/* Revenue Chart */}
                    <div className='chart-container'>
                        <div className='chart-header'>
                            <span className='section-dot yellow' />
                            <h3>Doanh thu theo thời gian</h3>
                            <select
                                value={revenuePeriod}
                                onChange={(e) => setRevenuePeriod(e.target.value)}
                                className='chart-period-select'
                            >
                                <option value="7days">7 ngày qua</option>
                                <option value="30days">30 ngày qua</option>
                                <option value="12months">12 tháng qua</option>
                            </select>
                        </div>
                        {loading ? (
                            <div className='chart-placeholder'>
                                <p>Đang tải dữ liệu...</p>
                            </div>
                        ) : revenueData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <LineChart data={revenueData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip
                                        formatter={(value) => new Intl.NumberFormat('vi-VN').format(value) + '₫'}
                                    />
                                    <Legend />
                                    <Line
                                        type="monotone"
                                        dataKey="revenue"
                                        stroke="#4CAF50"
                                        strokeWidth={2}
                                        name="Doanh thu"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className='chart-placeholder'>
                                <p>Chưa có dữ liệu doanh thu</p>
                            </div>
                        )}
                    </div>

                    {/* Orders by Status Chart */}
                    <div className='chart-container'>
                        <div className='chart-header'>
                            <span className='section-dot yellow' />
                            <h3>Đơn hàng theo trạng thái</h3>
                        </div>
                        {loading ? (
                            <div className='chart-placeholder'>
                                <p>Đang tải dữ liệu...</p>
                            </div>
                        ) : (() => {
                            const statusColors = {
                                'pending': '#fff3cd',
                                'confirmed': '#d1ecf1',
                                'processing': '#cce5ff',
                                'shipped': '#d4edda',
                                'delivered': '#d1ecf1',
                                'cancelled': '#f8d7da'
                            }
                            const pieData = [
                                { name: 'Chờ xử lý', value: stats.ordersByStatus?.pending || 0, color: statusColors.pending },
                                { name: 'Đã xác nhận', value: stats.ordersByStatus?.confirmed || 0, color: statusColors.confirmed },
                                { name: 'Đang xử lý', value: stats.ordersByStatus?.processing || 0, color: statusColors.processing },
                                { name: 'Đang vận chuyển', value: stats.ordersByStatus?.shipped || 0, color: statusColors.shipped },
                                { name: 'Đã hoàn thành', value: stats.ordersByStatus?.delivered || 0, color: statusColors.delivered },
                                { name: 'Đã hủy', value: stats.ordersByStatus?.cancelled || 0, color: statusColors.cancelled }
                            ].filter(item => item.value > 0)

                            return pieData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={pieData}
                                            cx="50%"
                                            cy="50%"
                                            labelLine={false}
                                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                            outerRadius={80}
                                            fill="#8884d8"
                                            dataKey="value"
                                        >
                                            {pieData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className='chart-placeholder'>
                                    <p>Chưa có dữ liệu đơn hàng</p>
                                </div>
                            )
                        })()}
                    </div>
                </div>

                {/* New Customers */}
                <div className='dashboard-section'>
                    <div className='section-title'>
                        <span className='section-dot' />
                        <h2>Khách hàng mới</h2>
                    </div>
                    <div className='table-container'>
                        <table className='dashboard-table'>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Tên khách hàng</th>
                                    <th>Email</th>
                                    <th>Ngày đăng ký</th>
                                    <th>Số đơn thành công</th>
                                </tr>
                            </thead>
                            <tbody>
                                {newCustomers.length > 0 ? (
                                    newCustomers.map((c, idx) => {
                                        const registrationDate = c.date || c.createdAt;
                                        return (
                                            <tr key={idx}>
                                                <td>{c.id}</td>
                                                <td>{c.name || 'N/A'}</td>
                                                <td>{c.email || 'N/A'}</td>
                                                <td>{registrationDate ? new Date(registrationDate).toLocaleDateString('vi-VN') : 'N/A'}</td>
                                                <td>{c.orders || 0}</td>
                                            </tr>
                                        )
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="5" className='no-data'>Chưa có khách hàng mới</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Dashboard


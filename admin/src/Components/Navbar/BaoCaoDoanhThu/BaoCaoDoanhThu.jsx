import React, { useState, useEffect } from 'react'
import './BaoCaoDoanhThu.css'
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid,
    PieChart,
    Pie,
    Cell,
    Legend
} from 'recharts'

const BaoCaoDoanhThu = () => {
    const [summary, setSummary] = useState({
        totalRevenue: 0,
        totalOrders: 0,
        totalCustomers: 0,
        ordersByStatus: {}
    })
    const [revenueData, setRevenueData] = useState([])
    const [topProducts, setTopProducts] = useState([])
    const [period, setPeriod] = useState('30days')
    const [loading, setLoading] = useState(true)
    const [exporting, setExporting] = useState(false)

    useEffect(() => {
        fetchSummary()
        fetchRevenue()
        fetchTopProducts()
    }, [period])

    const getToken = () => localStorage.getItem('auto-token') || localStorage.getItem('token')

    const fetchSummary = async () => {
        try {
            const token = getToken()
            const response = await fetch('http://localhost:4000/admin/stats', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            const data = await response.json()
            if (data.success && data.data) {
                setSummary({
                    totalRevenue: data.data.totalRevenue || 0,
                    totalOrders: data.data.totalOrders || 0,
                    totalCustomers: data.data.totalCustomers || 0,
                    ordersByStatus: data.data.ordersByStatus || {}
                })
            }
        } catch (error) {
            console.error('Error fetching summary:', error)
        }
    }

    const fetchRevenue = async () => {
        setLoading(true)
        try {
            const token = getToken()
            const response = await fetch(`http://localhost:4000/admin/stats/revenue?period=${period}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            const data = await response.json()
            if (data.success && Array.isArray(data.data)) {
                const transformed = data.data.map(item => {
                    if (typeof item._id === 'string') {
                        return {
                            name: item._id,
                            revenue: item.revenue || 0,
                            orders: item.orders || 0
                        }
                    }
                    const { day, month, week, year } = item._id || {}
                    let label = ''
                    if (day && month) {
                        label = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}`
                    } else if (week && year) {
                        label = `Tuần ${week}/${year}`
                    } else if (month && year) {
                        label = `${String(month).padStart(2, '0')}/${year}`
                    } else {
                        label = year || 'N/A'
                    }
                    return {
                        name: label,
                        revenue: item.revenue || 0,
                        orders: item.orders || 0
                    }
                })
                setRevenueData(transformed)
            } else {
                setRevenueData([])
            }
        } catch (error) {
            console.error('Error fetching revenue:', error)
            setRevenueData([])
        } finally {
            setLoading(false)
        }
    }

    const fetchTopProducts = async () => {
        try {
            const token = getToken()
            const response = await fetch('http://localhost:4000/admin/stats/top-products?limit=5', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            const data = await response.json()
            if (data.success && Array.isArray(data.data)) {
                setTopProducts(data.data)
            } else {
                setTopProducts([])
            }
        } catch (error) {
            console.error('Error fetching top products:', error)
            setTopProducts([])
        }
    }

    const handleExportPDF = () => {
        setExporting(true)
        try {
            // Dynamic import để tránh lỗi nếu chưa cài đặt
            import('jspdf').then((jsPDF) => {
                const { jsPDF: JSPDF } = jsPDF
                const doc = new JSPDF('p', 'mm', 'a4')

                // Tiêu đề
                doc.setFontSize(18)
                doc.text('Báo Cáo Doanh Thu', 105, 20, { align: 'center' })

                // Thông tin tổng quan
                doc.setFontSize(12)
                let y = 35
                doc.text(`Tổng doanh thu: ${formatCurrency(summary.totalRevenue)}`, 20, y)
                y += 8
                doc.text(`Tổng đơn hàng: ${summary.totalOrders}`, 20, y)
                y += 8
                doc.text(`Tổng khách hàng: ${summary.totalCustomers}`, 20, y)
                y += 15

                // Bảng doanh thu
                doc.setFontSize(14)
                doc.text('Doanh thu theo thời gian', 20, y)
                y += 10

                doc.setFontSize(10)
                doc.text('Ngày', 20, y)
                doc.text('Doanh thu', 60, y)
                doc.text('Số đơn', 100, y)
                y += 5

                revenueData.slice(0, 20).forEach((item) => {
                    doc.text(item.name || '', 20, y)
                    doc.text(formatCurrency(item.revenue || 0), 60, y)
                    doc.text((item.orders || 0).toString(), 100, y)
                    y += 6
                    if (y > 270) {
                        doc.addPage()
                        y = 20
                    }
                })

                // Top sản phẩm
                y += 10
                doc.setFontSize(14)
                doc.text('Top sản phẩm bán chạy', 20, y)
                y += 10

                doc.setFontSize(10)
                doc.text('Sản phẩm', 20, y)
                doc.text('Đã bán', 100, y)
                doc.text('Doanh thu', 130, y)
                y += 5

                topProducts.slice(0, 10).forEach((product) => {
                    doc.text(product.productName || '', 20, y)
                    doc.text((product.totalSold || 0).toString(), 100, y)
                    doc.text(formatCurrency(product.totalRevenue || 0), 130, y)
                    y += 6
                    if (y > 270) {
                        doc.addPage()
                        y = 20
                    }
                })

                // Lưu file
                const fileName = `BaoCaoDoanhThu_${new Date().toISOString().split('T')[0]}.pdf`
                doc.save(fileName)
                setExporting(false)
            }).catch(() => {
                alert('Vui lòng cài đặt thư viện jspdf: npm install jspdf')
                setExporting(false)
            })
        } catch (error) {
            console.error('Error exporting PDF:', error)
            alert('Lỗi khi xuất PDF. Vui lòng cài đặt: npm install jspdf')
            setExporting(false)
        }
    }

    const handleExportCSV = () => {
        if (!revenueData.length) {
            alert('Không có dữ liệu để xuất')
            return
        }
        setExporting(true)
        try {
            const headers = ['Thời gian', 'Doanh thu', 'Số đơn']
            const rows = revenueData.map(item => [
                item.name,
                item.revenue,
                item.orders
            ])
            let csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].map(e => e.join(',')).join('\n')
            const encodedUri = encodeURI(csvContent)
            const link = document.createElement('a')
            link.setAttribute('href', encodedUri)
            link.setAttribute('download', `bao_cao_doanh_thu_${period}.csv`)
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
        } catch (error) {
            console.error('Error exporting CSV:', error)
            alert('Không thể xuất CSV')
        } finally {
            setExporting(false)
        }
    }

    const formatCurrency = (value) => new Intl.NumberFormat('vi-VN').format(value || 0) + '₫'

    const pieData = Object.entries(summary.ordersByStatus || {}).map(([status, count]) => ({
        name: getStatusLabel(status),
        value: count
    })).filter(item => item.value > 0)

    const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#8dd1e1', '#a4de6c']

    function getStatusLabel(key) {
        const map = {
            pending: 'Chờ xử lý',
            confirmed: 'Đã xác nhận',
            processing: 'Đang xử lý',
            shipped: 'Đang vận chuyển',
            delivered: 'Giao hàng thành công',
            cancelled: 'Đã hủy'
        }
        return map[key] || key
    }

    return (
        <div className='bao-cao-container'>
            <div className='bao-cao-header'>
                <div>
                    <h1>Báo cáo doanh thu</h1>
                    <p>Tổng hợp hiệu suất kinh doanh theo thời gian</p>
                </div>
                <div className='bao-cao-actions'>
                    <select value={period} onChange={(e) => setPeriod(e.target.value)}>
                        <option value="7days">7 ngày gần nhất</option>
                        <option value="30days">30 ngày gần nhất</option>
                        <option value="12weeks">12 tuần gần nhất</option>
                        <option value="12months">12 tháng gần nhất</option>
                    </select>
                    <button className='export-button' onClick={handleExportCSV} disabled={exporting || !revenueData.length}>
                        {exporting ? 'Đang xuất...' : 'Xuất CSV'}
                    </button>
                    <button className='export-button' onClick={handleExportPDF} disabled={exporting || !revenueData.length} style={{ marginLeft: '10px' }}>
                        {exporting ? 'Đang xuất...' : 'Xuất PDF'}
                    </button>
                </div>
            </div>

            <div className='bao-cao-summary'>
                <div className='summary-card'>
                    <p>Doanh thu</p>
                    <h2>{formatCurrency(summary.totalRevenue)}</h2>
                </div>
                <div className='summary-card'>
                    <p>Đơn hàng</p>
                    <h2>{summary.totalOrders}</h2>
                </div>
                <div className='summary-card'>
                    <p>Khách hàng</p>
                    <h2>{summary.totalCustomers}</h2>
                </div>
            </div>

            <div className='bao-cao-charts'>
                <div className='chart-card'>
                    <div className='chart-header'>
                        <h3>Doanh thu theo thời gian</h3>
                        <span>{loading ? 'Đang tải...' : `${revenueData.length} điểm dữ liệu`}</span>
                    </div>
                    <div className='chart-wrapper'>
                        {loading ? (
                            <div className='chart-loading'>Đang tải dữ liệu...</div>
                        ) : revenueData.length ? (
                            <ResponsiveContainer width="100%" height={320}>
                                <LineChart data={revenueData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip formatter={(value, name) => name === 'revenue' ? formatCurrency(value) : value} />
                                    <Legend />
                                    <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="#6366f1" strokeWidth={2} dot={false} />
                                    <Line type="monotone" dataKey="orders" name="Số đơn" stroke="#f97316" strokeWidth={2} dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className='chart-loading'>Không có dữ liệu</div>
                        )}
                    </div>
                </div>

                <div className='chart-card'>
                    <div className='chart-header'>
                        <h3>Tình trạng đơn hàng</h3>
                    </div>
                    <div className='chart-wrapper'>
                        {pieData.length ? (
                            <ResponsiveContainer width="100%" height={320}>
                                <PieChart>
                                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={110} label>
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className='chart-loading'>Chưa có dữ liệu trạng thái</div>
                        )}
                    </div>
                </div>
            </div>

            <div className='bao-cao-top-products'>
                <div className='chart-header'>
                    <h3>Top sản phẩm bán chạy</h3>
                </div>
                <div className='top-products-table'>
                    {topProducts.length === 0 ? (
                        <div className='chart-loading'>Chưa có dữ liệu</div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Sản phẩm</th>
                                    <th>Số lượng bán</th>
                                    <th>Doanh thu</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topProducts.map((product, index) => (
                                    <tr key={product._id || index}>
                                        <td>
                                            <div className='product-info'>
                                                {product.productImage && (
                                                    <img src={product.productImage} alt={product.productName} />
                                                )}
                                                <span>{product.productName || 'Sản phẩm'}</span>
                                            </div>
                                        </td>
                                        <td>{product.totalSold || 0}</td>
                                        <td>{formatCurrency(product.totalRevenue || 0)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    )
}

export default BaoCaoDoanhThu


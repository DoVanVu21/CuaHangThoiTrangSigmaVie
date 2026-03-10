import React from 'react'
import './Sidebar.css'
import { Link, useLocation } from 'react-router-dom'

const Sidebar = () => {
  const location = useLocation()

  const menuItems = [
    { path: '/dashboard', label: 'Bảng Điều Khiển' },
    { path: '/add-sanpham', label: 'Thêm sản phẩm' },
    { path: '/list-sanpham', label: 'Danh sách sản phẩm' },
    { path: '/quan-ly-don-hang', label: 'Quản lý đơn hàng' },
    { path: '/quan-ly-khach-hang', label: 'Quản lý khách hàng' },
    { path: '/quan-ly-nguoi-dung', label: 'Quản lý người dùng' },
    { path: '/bao-cao-doanh-thu', label: 'Báo cáo doanh thu' },
    { path: '/cai-dat', label: 'Cài đặt hệ thống' },
  ]

  return (
    <div className='sidebar'>
      <div className='sidebar-header'>
        <h2>Admin Panel</h2>
      </div>
      <div className='sidebar-menu'>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path ||
            (item.path === '/dashboard' && location.pathname === '/')
          return (
            <Link
              key={item.path}
              to={item.path}
              style={{ textDecoration: 'none' }}
            >
              <div className={`sidebar-item ${isActive ? 'active' : ''}`}>
                <p>{item.label}</p>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export default Sidebar
import React from 'react'
import './Admin.css'
import Sidebar from '../../Components/Navbar/Sidebar/Sidebar'
import { Routes, Route, Navigate } from 'react-router-dom'
import ThemSanPham from '../../Components/Navbar/ThemSanPham/ThemSanPham'
import DanhSachSanPham from '../../Components/Navbar/DanhSachSanPham/DanhSachSanPham'
import Dashboard from '../../Components/Navbar/Dashboard/Dashboard'
import QuanLyDonHang from '../../Components/Navbar/QuanLyDonHang/QuanLyDonHang'
import QuanLyKhachHang from '../../Components/Navbar/QuanLyKhachHang/QuanLyKhachHang'
import QuanLyNguoiDung from '../../Components/Navbar/QuanLyNguoiDung/QuanLyNguoiDung'
import CaiDat from '../../Components/Navbar/CaiDat/CaiDat'
import BaoCaoDoanhThu from '../../Components/Navbar/BaoCaoDoanhThu/BaoCaoDoanhThu'

const Admin = () => {
    return (
        <div className='admin'>
            <Sidebar />
            <div className='admin-content'>
                <Routes>
                    <Route path='/' element={<Navigate to="/dashboard" replace />} />
                    <Route path='/dashboard' element={<Dashboard />} />
                    <Route path='/add-sanpham' element={<ThemSanPham />} />
                    <Route path='/list-sanpham' element={<DanhSachSanPham />} />
                    <Route path='/quan-ly-don-hang' element={<QuanLyDonHang />} />
                    <Route path='/quan-ly-khach-hang' element={<QuanLyKhachHang />} />
                    <Route path='/quan-ly-nguoi-dung' element={<QuanLyNguoiDung />} />
                    <Route path='/bao-cao-doanh-thu' element={<BaoCaoDoanhThu />} />
                    <Route path='/cai-dat' element={<CaiDat />} />
                </Routes>
            </div>
        </div>
    )
}

export default Admin
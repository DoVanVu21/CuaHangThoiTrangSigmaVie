import React, { useState, useRef, useEffect } from 'react'
import { useLocation, Link, useNavigate } from 'react-router-dom'
import './Navbar.css'
import navlogo from '../../assets/nav-logo-sigma-vie.svg'

const Navbar = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [showUserMenu, setShowUserMenu] = useState(false);
    const userMenuRef = useRef(null);

    // Mapping route sang title
    const getPageTitle = () => {
        const routeMap = {
            '/dashboard': 'Bảng điều khiển',
            '/add-sanpham': 'Thêm sản phẩm',
            '/list-sanpham': 'Danh sách sản phẩm',
            '/quan-ly-don-hang': 'Quản lý đơn hàng',
            '/quan-ly-khach-hang': 'Quản lý khách hàng',
            '/bao-cao-doanh-thu': 'Báo cáo doanh thu',
            '/cai-dat': 'Cài đặt hệ thống',
        };

        return routeMap[location.pathname] || 'Bảng điều khiển';
    };

    // Đóng menu khi click bên ngoài
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
                setShowUserMenu(false);
            }
        };

        if (showUserMenu) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showUserMenu]);

    // Xử lý đăng xuất
    const handleLogout = () => {
        if (window.confirm('Bạn có chắc chắn muốn đăng xuất?')) {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('user');
            navigate('/dang-nhap');
        }
    };

    return (
        <div className='navbar'>
            <div className='navbar-left'>
                <Link to="/dashboard" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
                    <img src={navlogo} alt="Sigma Vie Admin" className='nav-logo' style={{ cursor: 'pointer' }} />
                </Link>
                <span className='nav-separator' />
                <h1 className='nav-title'>{getPageTitle()}</h1>
            </div>
            <div className='navbar-right'>
                <div
                    className='nav-user'
                    ref={userMenuRef}
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    style={{ cursor: 'pointer', position: 'relative' }}
                >
                    <div className='nav-avatar'>VT</div>
                    <div className='nav-user-info'>
                        <div className='nav-user-name'>Đỗ Văn Vũ</div>
                        <div className='nav-user-role'>Quản trị viên</div>
                    </div>
                    {showUserMenu && (
                        <div className='nav-user-menu-dropdown' onClick={(e) => e.stopPropagation()}>
                            <div className='nav-user-menu-item' onClick={handleLogout}>
                                <span>Đăng xuất</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default Navbar
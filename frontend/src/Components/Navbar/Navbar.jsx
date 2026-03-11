import React, { useState, useContext, useRef } from 'react'
import './Navbar.css'

import logo from '../Assets/logo.png'
import cart_icon from '../Assets/cart_icon.png'
import quandui from '../Assets/quandui.jpg'
import quandai from '../Assets/quandai.jpg'
import quanjean from '../Assets/quanjean.jpg'
import aothun from '../Assets/aothun.jpg'
import aosomi from '../Assets/aosomi.jpg'
import aokhoac from '../Assets/aokhoac.jpg'
import vaylien from '../Assets/vaylien.jpg'
import chanvay from '../Assets/chanvay.jpg'
import chanvaychua from '../Assets/chanvaychua.jpg'
import aonu from '../Assets/aonu.jpg'
import { Link, useNavigate } from 'react-router-dom'
import { ShopContext } from '../../Context/ShopContext'


const Navbar = () => {

  const [menu, setMenu] = useState("Trang Chủ");
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isAboutMenuOpen, setIsAboutMenuOpen] = useState(false);
  const [isNamMenuOpen, setIsNamMenuOpen] = useState(false);
  const [isNuMenuOpen, setIsNuMenuOpen] = useState(false);
  const [isQuanMenuOpen, setIsQuanMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { getTotalCartItems, clearCart, all_product } = useContext(ShopContext);
  const menuRef = useRef();
  const aboutMenuRef = useRef();
  const namMenuRef = useRef();
  const nuMenuRef = useRef();
  const quanMenuRef = useRef();
  const navigate = useNavigate();

  const dropdown_toggle = (e) => {
    menuRef.current.classList.toggle('hidden');
    e.target.classList.toggle('open');
  }

  const toggleUserMenu = () => {
    setIsUserMenuOpen((prev) => !prev);
  }

  const toggleSearch = () => {
    setIsSearchOpen((prev) => !prev);
    if (!isSearchOpen) {
      // Focus vào input khi mở
      setTimeout(() => {
        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.focus();
      }, 100);
    } else {
      setSearchQuery('');
    }
  }

  const handleSearchClose = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
  }

  // Danh sách gợi ý danh mục
  const getSuggestions = () => {
    const suggestions = [
      'Áo',
      'Áo Khoác',
      'Áo Thun',
      'Áo Thun TankTop (Áo Thun 3 Lỗ)'
    ];
    return suggestions;
  }

  // Tìm sản phẩm dựa trên query
  const getSuggestedProducts = () => {
    if (!searchQuery || !all_product || all_product.length === 0) {
      return [];
    }

    const query = searchQuery.toLowerCase().trim();

    // Nếu gõ "sản phẩm nam" hoặc "nam" thì lấy sản phẩm từ danh mục Nam
    if (query.includes('nam') || query.includes('sản phẩm nam') || query === 'nam') {
      const namProducts = all_product.filter(product => {
        const category = product.category ? product.category.toLowerCase() : '';
        const phanLoai = product.phan_loai ? product.phan_loai.toLowerCase() : '';
        return category.includes('nam') || phanLoai.includes('nam');
      });
      // Lấy tối đa 3 sản phẩm
      return namProducts.slice(0, 3);
    }

    // Tìm kiếm theo tên sản phẩm hoặc category
    const matchedProducts = all_product.filter(product => {
      const name = product.name ? product.name.toLowerCase() : '';
      const category = product.category ? product.category.toLowerCase() : '';
      const phanLoai = product.phan_loai ? product.phan_loai.toLowerCase() : '';
      return name.includes(query) || category.includes(query) || phanLoai.includes(query);
    });

    return matchedProducts.slice(0, 3);
  }

  const handleProductClick = (productId) => {
    navigate(`/Sản Phẩm/${productId}`);
    handleSearchClose();
  }

  const handleSearchSubmit = () => {
    if (!searchQuery.trim()) return;

    const query = searchQuery.toLowerCase().trim();
    const normalizedQuery = query.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // Bỏ dấu để so sánh

    // Mapping từ tên sản phẩm sang route
    const productRouteMap = {
      // Nam - Áo Thun
      'ao thun co tron': '/nam/ao-thun-co-tron',
      'ao thun cổ tròn': '/nam/ao-thun-co-tron',
      'ao polo': '/nam/ao-polo',
      'ao thun tay dai': '/nam/ao-thun-tay-dai',
      'ao thun tay dài': '/nam/ao-thun-tay-dai',
      'ao tank top': '/nam/ao-ba-lo',
      'ao ba lo': '/nam/ao-ba-lo',
      'ao ba lỗ': '/nam/ao-ba-lo',
      'ao thun 3 lo': '/nam/ao-ba-lo',
      'ao thun 3 lỗ': '/nam/ao-ba-lo',
      // Nam - Áo Sơ Mi
      'ao so mi tay ngan': '/nam/ao-so-mi-tay-ngan',
      'ao sơ mi tay ngắn': '/nam/ao-so-mi-tay-ngan',
      'ao so mi tay dai': '/nam/ao-so-mi-tay-dai',
      'ao sơ mi tay dài': '/nam/ao-so-mi-tay-dai',
      // Nam - Áo Khoác
      'ao khoac jean': '/nam/ao-khoac-jean',
      'ao khoác jean': '/nam/ao-khoac-jean',
      'ao khoac hoodie': '/nam/ao-khoac-hoodie',
      'ao khoác hoodie': '/nam/ao-khoac-hoodie',
      'ao khoac the thao': '/nam/ao-khoac-the-thao',
      'ao khoác thể thao': '/nam/ao-khoac-the-thao',
      // Nữ - Đầm
      'dam cong so': '/nu/dam-cong-so',
      'đầm công sở': '/nu/dam-cong-so',
      'dam du tiec': '/nu/dam-du-tiec',
      'đầm dự tiệc': '/nu/dam-du-tiec',
      'dam body': '/nu/dam-body',
      'đầm body': '/nu/dam-body',
      // Nữ - Chân váy
      'chan vay chu a': '/nu/chan-vay-chu-a',
      'chân váy chữ a': '/nu/chan-vay-chu-a',
      'chan vay cong so': '/nu/chan-vay-cong-so',
      'chân váy công sở': '/nu/chan-vay-cong-so',
      'chan vay ngan': '/nu/chan-vay-ngan',
      'chân váy ngắn': '/nu/chan-vay-ngan',
      // Nữ - Áo
      'ao so mi': '/nu/ao-so-mi',
      'ao sơ mi': '/nu/ao-so-mi',
      'ao dai': '/nu/ao-dai',
      'áo dài': '/nu/ao-dai',
      // Nữ - Quần
      'quan short nu': '/nu/quan-short-nu',
      'quần short nữ': '/nu/quan-short-nu',
      'quan dai nu': '/nu/quan-dai-nu',
      'quần dài nữ': '/nu/quan-dai-nu',
      'quan jeans nu': '/nu/quan-jeans-nu',
      'quần jeans nữ': '/nu/quan-jeans-nu',
      // Quần - Short
      'quan short thun': '/quan/quan-short-thun',
      'quần short thun': '/quan/quan-short-thun',
      'quan short du': '/quan/quan-short-du',
      'quần short dù': '/quan/quan-short-du',
      'quan short kaki': '/quan/quan-short-kaki',
      'quần short kaki': '/quan/quan-short-kaki',
      'quan short cargo': '/quan/quan-short-cargo',
      'quần short cargo': '/quan/quan-short-cargo',
      'quan short active': '/quan/quan-short-active',
      'quần short active': '/quan/quan-short-active',
      // Quần - Dài
      'quan tay': '/quan/quan-tay',
      'quần tây': '/quan/quan-tay',
      'quan jogger': '/quan/quan-jogger',
      'quần jogger': '/quan/quan-jogger',
      'quan kaki': '/quan/quan-kaki',
      'quần kaki': '/quan/quan-kaki',
      // Quần - Jeans
      'quan jeans slim fit': '/quan/quan-jeans-slim-fit',
      'quần jeans slim fit': '/quan/quan-jeans-slim-fit',
      'quan jeans loose fit': '/quan/quan-jeans-loose-fit',
      'quần jeans loose fit': '/quan/quan-jeans-loose-fit',
      'quan jeans jogger': '/quan/quan-jeans-jogger',
      'quần jeans jogger': '/quan/quan-jeans-jogger',
      'quan jeans short': '/quan/quan-jeans-short',
      'quần jeans short': '/quan/quan-jeans-short',
    };

    // Kiểm tra xem query có khớp với tên sản phẩm không
    const normalizedQueryLower = normalizedQuery.toLowerCase();
    if (productRouteMap[normalizedQueryLower]) {
      navigate(productRouteMap[normalizedQueryLower]);
      handleSearchClose();
      return;
    }

    // Kiểm tra partial match (ví dụ: "polo" sẽ match "ao polo")
    for (const [key, route] of Object.entries(productRouteMap)) {
      if (normalizedQueryLower.includes(key) || key.includes(normalizedQueryLower)) {
        navigate(route);
        handleSearchClose();
        return;
      }
    }

    // Nếu gõ "nam" hoặc "sản phẩm nam" thì navigate đến trang Nam
    if (query === 'nam' || query.includes('nam') || query.includes('sản phẩm nam')) {
      navigate('/Nam');
      handleSearchClose();
      return;
    }

    // Nếu gõ "nữ" hoặc "sản phẩm nữ" thì navigate đến trang Nữ
    if (query === 'nữ' || query === 'nu' || query.includes('nữ') || query.includes('nu') || query.includes('sản phẩm nữ')) {
      navigate('/Nu');
      handleSearchClose();
      return;
    }

    // Nếu gõ "quần" hoặc "sản phẩm quần" thì navigate đến trang Quần
    if (query === 'quần' || query === 'quan' || query.includes('quần') || query.includes('quan') || query.includes('sản phẩm quần')) {
      navigate('/Quan');
      handleSearchClose();
      return;
    }

    // Nếu không tìm thấy, có thể hiển thị kết quả tìm kiếm hoặc thông báo
    console.log('Searching for:', searchQuery);
  }

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('auto-token');
    clearCart(); // Clear giỏ hàng khi đăng xuất
    // Dispatch event để các component khác biết đã đăng xuất
    window.dispatchEvent(new Event('logout'));
    setIsUserMenuOpen(false);
    navigate('/dang-nhap');
  }

  return (
    <div className='navbar'>
      <Link to="/" style={{ textDecoration: 'none' }}>
        <div className="nav-logo">
          <img src={logo} alt="" />
          <p style={{ fontStyle: 'italic', fontWeight: 'bold' }}>Sigma Vie</p>
        </div>
      </Link>
      <ul className='nav-menu' ref={menuRef}>
        <li onClick={() => { setMenu("Trang Chủ") }}><Link style={{ textDecoration: 'none', color: '#000000' }} to='/'>Trang Chủ</Link>{menu === "Trang Chủ" ? <hr /> : <></>}</li>
        <li
          className="has-caret nav-menu-item-nam"
          onMouseEnter={() => setIsNamMenuOpen(true)}
          onMouseLeave={() => setIsNamMenuOpen(false)}
          ref={namMenuRef}
        >
          <Link
            style={{ textDecoration: 'none', color: '#000000' }}
            to='/Nam'
            onClick={() => { setMenu("Nam") }}
          >
            Nam
          </Link>
          {menu === "Nam" ? <hr /> : <></>}
          {isNamMenuOpen && (
            <div
              className="nam-dropdown-menu"
              onMouseEnter={() => setIsNamMenuOpen(true)}
              onMouseLeave={() => setIsNamMenuOpen(false)}
            >
              <div className="nam-dropdown-column">
                <Link to="/nam/ao-thun" className="nam-dropdown-header-link">
                  <div className="nam-dropdown-header">
                    <img src={aothun} alt="ÁO THUN" className="nam-dropdown-icon" />
                    <span>ÁO THUN</span>
                  </div>
                </Link>
                <div className="nam-dropdown-items">
                  <Link to="/nam/ao-thun-co-tron" className="nam-dropdown-item">Áo Thun Cổ Tròn</Link>
                  <Link to="/nam/ao-polo" className="nam-dropdown-item">Áo Polo</Link>
                  <Link to="/nam/ao-thun-tay-dai" className="nam-dropdown-item">Áo Thun Tay Dài</Link>
                  <Link to="/nam/ao-ba-lo" className="nam-dropdown-item">Áo Tank Top (Áo Ba Lỗ)</Link>
                </div>
              </div>
              <div className="nam-dropdown-column">
                <Link to="/nam/ao-so-mi" className="nam-dropdown-header-link">
                  <div className="nam-dropdown-header">
                    <img src={aosomi} alt="ÁO SƠ MI" className="nam-dropdown-icon" />
                    <span>ÁO SƠ MI</span>
                  </div>
                </Link>
                <div className="nam-dropdown-items">
                  <Link to="/nam/ao-so-mi-tay-ngan" className="nam-dropdown-item">Áo Sơ Mi Tay Ngắn</Link>
                  <Link to="/nam/ao-so-mi-tay-dai" className="nam-dropdown-item">Áo Sơ Mi Tay Dài</Link>
                </div>
              </div>
              <div className="nam-dropdown-column">
                <Link to="/nam/ao-khoac" className="nam-dropdown-header-link">
                  <div className="nam-dropdown-header">
                    <img src={aokhoac} alt="ÁO KHOÁC" className="nam-dropdown-icon" />
                    <span>ÁO KHOÁC</span>
                  </div>
                </Link>
                <div className="nam-dropdown-items">
                  <Link to="/nam/ao-khoac-jean" className="nam-dropdown-item">Áo Khoác Jean</Link>
                  <Link to="/nam/ao-khoac-hoodie" className="nam-dropdown-item">Áo Khoác Hoodie</Link>
                  <Link to="/nam/ao-khoac-the-thao" className="nam-dropdown-item">Áo Khoác Thể Thao</Link>
                </div>
              </div>
            </div>
          )}
        </li>
        <li
          className="has-caret nav-menu-item-nu"
          onMouseEnter={() => setIsNuMenuOpen(true)}
          onMouseLeave={() => setIsNuMenuOpen(false)}
          ref={nuMenuRef}
        >
          <Link
            style={{ textDecoration: 'none', color: '#000000' }}
            to='/Nu'
            onClick={() => { setMenu("Nữ") }}
          >
            Nữ
          </Link>
          {menu === "Nữ" ? <hr /> : <></>}
          {isNuMenuOpen && (
            <div
              className="nu-dropdown-menu"
              onMouseEnter={() => setIsNuMenuOpen(true)}
              onMouseLeave={() => setIsNuMenuOpen(false)}
            >
              <div className="nu-dropdown-column">
                <Link to="/nu/dam-lien-than" className="nu-dropdown-header-link" onClick={() => setIsNuMenuOpen(false)}>
                  <div className="nu-dropdown-header">
                    <img src={vaylien} alt="Đầm liền thân" className="nu-dropdown-icon" />
                    <span>ĐẦM LIỀN THÂN</span>
                  </div>
                </Link>
                <div className="nu-dropdown-items">
                  <Link to="/nu/dam-cong-so" className="nu-dropdown-item">Đầm công sở</Link>
                </div>
                <div className="nu-dropdown-items">
                  <Link to="/nu/dam-du-tiec" className="nu-dropdown-item">Đầm dự tiệc</Link>
                </div>
                <div className="nu-dropdown-items">
                  <Link to="/nu/dam-body" className="nu-dropdown-item">Đầm body</Link>
                </div>
              </div>
              <div className="nu-dropdown-column">
                <Link to="/nu/chan-vay" className="nu-dropdown-header-link" onClick={() => setIsNuMenuOpen(false)}>
                  <div className="nu-dropdown-header">
                    <img src={chanvaychua} alt="Chân váy chữ A" className="nu-dropdown-icon" />
                    <span>CHÂN VÁY</span>
                  </div>
                </Link>
                <div className="nu-dropdown-items">
                  <Link to="/nu/chan-vay-chu-a" className="nu-dropdown-item">Chân váy chữ A</Link>
                </div>
                <div className="nu-dropdown-items">
                  <Link to="/nu/chan-vay-cong-so" className="nu-dropdown-item">Chân váy công sở</Link>
                </div>
                <div className="nu-dropdown-items">
                  <Link to="/nu/chan-vay-ngan" className="nu-dropdown-item">Chân váy ngắn</Link>
                </div>
              </div>
              <div className="nu-dropdown-column">
                <Link to="/nu/ao-nu" className="nu-dropdown-header-link" onClick={() => setIsNuMenuOpen(false)}>
                  <div className="nu-dropdown-header">
                    <img src={aonu} alt="Áo Nữ" className="nu-dropdown-icon" />
                    <span>ÁO NỮ</span>
                  </div>
                </Link>
                <div className="nu-dropdown-items">
                  <Link to="/nu/ao-so-mi" className="nu-dropdown-item">Áo Sơ Mi</Link>
                </div>
                <div className="nu-dropdown-items">
                  <Link to="/nu/ao-dai" className="nu-dropdown-item">Áo Dài</Link>
                </div>
              </div>
              <div className="nu-dropdown-column">
                <Link to="/nu/quan-nu" className="nu-dropdown-header-link" onClick={() => setIsNuMenuOpen(false)}>
                  <div className="nu-dropdown-header">
                    <img src={quandui} alt="Quần Nữ" className="nu-dropdown-icon" />
                    <span>QUẦN NỮ</span>
                  </div>
                </Link>
                <div className="nu-dropdown-items">
                  <Link to="/nu/quan-short-nu" className="nu-dropdown-item">Quần Short Nữ</Link>
                </div>
                <div className="nu-dropdown-items">
                  <Link to="/nu/quan-dai-nu" className="nu-dropdown-item">Quần Dài Nữ</Link>
                </div>
                <div className="nu-dropdown-items">
                  <Link to="/nu/quan-jeans-nu" className="nu-dropdown-item">Quần Jeans Nữ</Link>
                </div>
              </div>
            </div>
          )}
        </li>
        <li
          className="has-caret nav-menu-item-quan"
          onMouseEnter={() => setIsQuanMenuOpen(true)}
          onMouseLeave={() => setIsQuanMenuOpen(false)}
          ref={quanMenuRef}
        >
          <Link
            style={{ textDecoration: 'none', color: '#000000' }}
            to='/Quan'
            onClick={() => { setMenu("Quần") }}
          >
            Quần
          </Link>
          {menu === "Quần" ? <hr /> : <></>}
          {isQuanMenuOpen && (
            <div
              className="quan-dropdown-menu"
              onMouseEnter={() => setIsQuanMenuOpen(true)}
              onMouseLeave={() => setIsQuanMenuOpen(false)}
            >
              <div className="quan-dropdown-column">
                <Link to="/quan/quan-short" className="quan-dropdown-header-link">
                  <div className="quan-dropdown-header">
                    <img src={quandui} alt="QUẦN SHORT" className="quan-dropdown-icon" />
                    <span>QUẦN SHORT</span>
                  </div>
                </Link>
                <div className="quan-dropdown-items">
                  <Link to="/quan/quan-short-thun" className="quan-dropdown-item">Quần Short Thun</Link>
                  <Link to="/quan/quan-short-du" className="quan-dropdown-item">Quần Short Dù</Link>
                  <Link to="/quan/quan-short-kaki" className="quan-dropdown-item">Quần Short Kaki</Link>
                  <Link to="/quan/quan-short-cargo" className="quan-dropdown-item">Quần Short Cargo</Link>
                  <Link to="/quan/quan-short-active" className="quan-dropdown-item">Quần Short Active</Link>
                </div>
              </div>
              <div className="quan-dropdown-column">
                <Link to="/quan/quan-dai" className="quan-dropdown-header-link">
                  <div className="quan-dropdown-header">
                    <img src={quandai} alt="QUẦN DÀI" className="quan-dropdown-icon" />
                    <span>QUẦN DÀI</span>
                  </div>
                </Link>
                <div className="quan-dropdown-items">
                  <Link to="/quan/quan-tay" className="quan-dropdown-item">Quần Tây</Link>
                  <Link to="/quan/quan-jogger" className="quan-dropdown-item">Quần Jogger</Link>
                  <Link to="/quan/quan-kaki" className="quan-dropdown-item">Quần Kaki</Link>
                </div>
              </div>
              <div className="quan-dropdown-column">
                <Link to="/quan/quan-jeans" className="quan-dropdown-header-link">
                  <div className="quan-dropdown-header">
                    <img src={quanjean} alt="QUẦN JEANS" className="quan-dropdown-icon" />
                    <span>QUẦN JEANS</span>
                  </div>
                </Link>
                <div className="quan-dropdown-items">
                  <Link to="/quan/quan-jeans-slim-fit" className="quan-dropdown-item">Quần Jeans Slim Fit</Link>
                  <Link to="/quan/quan-jeans-loose-fit" className="quan-dropdown-item">Quần Jeans Loose Fit</Link>
                  <Link to="/quan/quan-jeans-jogger" className="quan-dropdown-item">Quần Jeans Jogger</Link>
                  <Link to="/quan/quan-jeans-short" className="quan-dropdown-item">Quần Jeans Short</Link>
                </div>
              </div>
            </div>
          )}
        </li>
        <li
          className="nav-menu-item-about"
          onMouseEnter={() => setIsAboutMenuOpen(true)}
          onMouseLeave={() => setIsAboutMenuOpen(false)}
          ref={aboutMenuRef}
        >
          <span
            style={{ textDecoration: 'none', color: '#000000', cursor: 'pointer' }}
            onClick={() => { setMenu("Về chúng tôi"); }}
          >
            Về chúng tôi
          </span>
          {menu === "Về chúng tôi" ? <hr /> : <></>}
          {isAboutMenuOpen && (
            <div className="about-dropdown-menu">
              <Link
                to="/gioi-thieu-cua-hang"
                className="about-dropdown-item"
                onClick={() => { setMenu("Về chúng tôi"); setIsAboutMenuOpen(false); }}
              >
                Giới thiệu cửa hàng
              </Link>
              <Link
                to="/chuong-trinh-khuyen-mai"
                className="about-dropdown-item"
                onClick={() => setIsAboutMenuOpen(false)}
              >
                Chương trình khuyến mãi
              </Link>
              <Link
                to="/he-thong-cua-hang"
                className="about-dropdown-item"
                onClick={() => setIsAboutMenuOpen(false)}
              >
                Vị trí của cửa hàng
              </Link>
            </div>
          )}
        </li>
      </ul>
      <div className="nav-icons">
        {/* Search Icon */}
        <div className="nav-icon-wrapper" onClick={toggleSearch}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="nav-icon">
            <circle cx="11" cy="11" r="7" stroke="#111" strokeWidth="2" />
            <path d="m20 20-4-4" stroke="#111" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>

        {/* Person Icon */}
        {(localStorage.getItem('auto-token') || localStorage.getItem('token'))
          ? (
            <div className="user-menu-wrap nav-icon-wrapper">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="nav-icon" onClick={toggleUserMenu}>
                <circle cx="12" cy="8" r="4" stroke="#111" strokeWidth="2" />
                <path d="M4 20c0-4 4-6 8-6s8 2 8 6" stroke="#111" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <div className={`user-menu ${isUserMenuOpen ? 'open' : ''}`}>
                <div className="user-menu-header">
                  <div className="user-avatar">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="8" r="4" stroke="#111" strokeWidth="2" />
                      <path d="M4 20c0-4 4-6 8-6s8 2 8 6" stroke="#111" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div className="user-email">{localStorage.getItem('username') || localStorage.getItem('email') || 'Tài khoản của tôi'}</div>
                </div>
                <div className="user-menu-list">
                  <button className="user-menu-item" type="button" onClick={() => { navigate('/don-hang-da-dat'); setIsUserMenuOpen(false); }}>Đơn hàng đã đặt</button>
                  <button className="user-menu-item" type="button" onClick={() => { navigate('/don-hang-da-giao'); setIsUserMenuOpen(false); }}>Đơn hàng đã giao</button>
                  <button className="user-menu-item" type="button" onClick={() => { navigate('/don-hang-da-huy'); setIsUserMenuOpen(false); }}>Đơn hàng đã hủy</button>
                  <button className="user-menu-item" type="button" onClick={() => { navigate('/ho-so'); setIsUserMenuOpen(false); }}>Hồ sơ</button>
                  <button className="user-menu-item danger" type="button" onClick={handleLogout}>Đăng xuất</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="auth-links">
              <Link to='/dang-nhap' style={{ textDecoration: 'none', color: '#000000' }}>Đăng nhập</Link>
              <span className="auth-sep">|</span>
              <Link to='/Đăng nhập' style={{ textDecoration: 'none', color: '#000000' }}>Đăng ký</Link>
            </div>
          )}

        {/* Cart Icon với badge */}
        <Link to='/Giỏ hàng' className="nav-icon-wrapper">
          <img src={cart_icon} alt="Giỏ hàng" className="nav-icon" />
          <div className="nav-icon-badge">{getTotalCartItems()}</div>
        </Link>
      </div>

      {/* Search Bar */}
      {isSearchOpen && (
        <>
          <div className="search-overlay-backdrop" onClick={handleSearchClose}></div>
          <div className="search-bar-wrapper">
            {/* Search Input Bar */}
            <div className="search-bar">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="search-icon">
                <circle cx="11" cy="11" r="7" stroke="#666" strokeWidth="2" />
                <path d="m20 20-4-4" stroke="#666" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <input
                id="search-input"
                type="text"
                className="search-input"
                placeholder={searchQuery ? `Tìm kiếm "${searchQuery}"` : "Bạn muốn tìm gì hôm nay?"}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    handleSearchSubmit();
                  }
                }}
              />
              <button className="search-submit-btn" onClick={handleSearchSubmit}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5 12h14M12 5l7 7-7 7" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button className="search-close-btn" onClick={handleSearchClose}>
                Đóng
              </button>
            </div>

            {/* Search Results - chỉ hiển thị khi có query */}
            {searchQuery.trim() && (
              <div className="search-results-dropdown">
                <div className="search-results-content">
                  {/* Cột GỢI Ý */}
                  <div className="search-column">
                    <h3 className="search-column-title">GỢI Ý</h3>
                    <div className="suggestions-list">
                      {getSuggestions().map((suggestion, index) => (
                        <div
                          key={index}
                          className="suggestion-item"
                          onClick={() => {
                            setSearchQuery(suggestion);
                            const searchInput = document.getElementById('search-input');
                            if (searchInput) searchInput.focus();
                          }}
                        >
                          {suggestion}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Cột SẢN PHẨM */}
                  <div className="search-column">
                    <h3 className="search-column-title">SẢN PHẨM</h3>
                    <div className="products-list">
                      {getSuggestedProducts().length > 0 ? (
                        getSuggestedProducts().map((product) => (
                          <div
                            key={product.id}
                            className="product-item"
                            onClick={() => handleProductClick(product.id)}
                          >
                            <img
                              src={product.image}
                              alt={product.name}
                              className="product-item-image"
                              onError={(e) => {
                                e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="60" height="60"%3E%3Crect width="100%25" height="100%25" fill="%23f0f0f0"/%3E%3C/svg%3E';
                              }}
                            />
                            <div className="product-item-info">
                              <p className="product-item-name">{product.name}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="no-products">Không có sản phẩm nào</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default Navbar

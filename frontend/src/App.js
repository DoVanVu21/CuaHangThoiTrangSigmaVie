import './App.css';
import Navbar from './Components/Navbar/Navbar';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import SanPham from './Pages/SanPham';
import DangNhapDangKy from './Pages/DangNhapDangKy';
import TrangChu from './Pages/TrangChu';
import DanhMucCuaHang from './Pages/DanhMucCuaHang'; // ← Thêm
import GioHang from './Pages/GioHang'; // ← Thêm
import Footer from './Components/Footer/Footer';
import DangNhap from './Pages/DangNhap';
import DonHangDaDat from './Pages/DonHangDaDat';
import DonHangDaGiao from './Pages/DonHangDaGiao';
import DonHangDaHuy from './Pages/DonHangDaHuy';
import VeChungToi from './Pages/VeChungToi';
import KhuyenMai from './Pages/KhuyenMai';
import CuaHang from './Pages/CuaHang';
import Checkout from './Pages/Checkout';
import Payment from './Pages/Payment';
import BankQRPayment from './Pages/BankQRPayment';
import VNPayReturn from './Pages/VNPayReturn';
import HoSo from './Pages/HoSo';
import BoSuuTapMoi from './Pages/BoSuuTapMoi';
import Chatbot from './Components/Chatbot/Chatbot';
import men_banner from './Components/Assets/banner_mens.png';
import women_banner from './Components/Assets/banner_women.png';
import quan_banner from './Components/Assets/banner_kids.png';
import about_banner from './Components/Assets/banner_mens.png'; // Sử dụng banner mặc định cho "Về chúng tôi"

function App() {
  return (
    <div>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path='/' element={<TrangChu />} />
          <Route path='/Nam' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" />} />
          <Route path='/Nu' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" />} />
          <Route path='/Quan' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" />} />
          {/* Route cho category headers */}
          <Route path='/nam/ao-thun' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" categoryGroup="Áo Thun" />} />
          <Route path='/nam/ao-so-mi' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" categoryGroup="Áo Sơ Mi" />} />
          <Route path='/nam/ao-khoac' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" categoryGroup="Áo Khoác" />} />
          <Route path='/nu/dam-lien-than' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" categoryGroup="Đầm liền thân" />} />
          <Route path='/nu/chan-vay' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" categoryGroup="Chân váy" />} />
          <Route path='/nu/ao-nu' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" categoryGroup="Áo Nữ" />} />
          <Route path='/nu/quan-nu' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" categoryGroup="Quần Nữ" />} />
          <Route path='/quan/quan-short' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" categoryGroup="Quần Short" />} />
          <Route path='/quan/quan-dai' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" categoryGroup="Quần Dài" />} />
          <Route path='/quan/quan-jeans' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" categoryGroup="Quần Jeans" />} />
          {/* Danh mục con - Nam - Áo Thun */}
          <Route path='/nam/ao-thun-co-tron' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" subCategory="Áo Thun Cổ Tròn" />} />
          <Route path='/nam/ao-polo' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" subCategory="Áo Polo" />} />
          <Route path='/nam/ao-thun-tay-dai' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" subCategory="Áo Thun Tay Dài" />} />
          <Route path='/nam/ao-ba-lo' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" subCategory="Áo Tank Top (Áo Ba Lỗ)" />} />
          {/* Danh mục con - Nam - Áo Sơ Mi */}
          <Route path='/nam/ao-so-mi-tay-ngan' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" subCategory="Áo Sơ Mi Tay Ngắn" />} />
          <Route path='/nam/ao-so-mi-tay-dai' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" subCategory="Áo Sơ Mi Tay Dài" />} />
          {/* Danh mục con - Nam - Áo Khoác */}
          <Route path='/nam/ao-khoac-jean' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" subCategory="Áo Khoác Jean" />} />
          <Route path='/nam/ao-khoac-hoodie' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" subCategory="Áo Khoác Hoodie" />} />
          <Route path='/nam/ao-khoac-the-thao' element={<DanhMucCuaHang banner={men_banner} DanhMucCuaHang="Nam" subCategory="Áo Khoác Thể Thao" />} />
          {/* Danh mục con - Nữ - Đầm liền thân */}
          <Route path='/nu/dam-cong-so' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Đầm công sở" />} />
          <Route path='/nu/dam-du-tiec' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Đầm dự tiệc" />} />
          <Route path='/nu/dam-body' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Đầm body" />} />
          {/* Danh mục con - Nữ - Chân váy */}
          <Route path='/nu/chan-vay-chu-a' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Chân váy chữ A" />} />
          <Route path='/nu/chan-vay-cong-so' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Chân váy công sở" />} />
          <Route path='/nu/chan-vay-ngan' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Chân váy ngắn" />} />
          {/* Danh mục con - Nữ - Áo Nữ */}
          <Route path='/nu/ao-so-mi' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Áo Sơ Mi" />} />
          <Route path='/nu/ao-dai' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Áo Dài" />} />
          {/* Danh mục con - Nữ - Quần Nữ */}
          <Route path='/nu/quan-short-nu' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Quần Short Nữ" />} />
          <Route path='/nu/quan-dai-nu' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Quần Dài Nữ" />} />
          <Route path='/nu/quan-jeans-nu' element={<DanhMucCuaHang banner={women_banner} DanhMucCuaHang="Nữ" subCategory="Quần Jeans Nữ" />} />
          {/* Danh mục con - Quần - Quần Short */}
          <Route path='/quan/quan-short-thun' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Short Thun" />} />
          <Route path='/quan/quan-short-du' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Short Dù" />} />
          <Route path='/quan/quan-short-kaki' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Short Kaki" />} />
          <Route path='/quan/quan-short-cargo' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Short Cargo" />} />
          <Route path='/quan/quan-short-active' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Short Active" />} />
          {/* Danh mục con - Quần - Quần Dài */}
          <Route path='/quan/quan-tay' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Tây" />} />
          <Route path='/quan/quan-jogger' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Jogger" />} />
          <Route path='/quan/quan-kaki' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Kaki" />} />
          {/* Danh mục con - Quần - Quần Jeans */}
          <Route path='/quan/quan-jeans-slim-fit' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Jeans Slim Fit" />} />
          <Route path='/quan/quan-jeans-loose-fit' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Jeans Loose Fit" />} />
          <Route path='/quan/quan-jeans-jogger' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Jeans Jogger" />} />
          <Route path='/quan/quan-jeans-short' element={<DanhMucCuaHang banner={quan_banner} DanhMucCuaHang="Quần" subCategory="Quần Jeans Short" />} />
          <Route path='/Ve-chung-toi' element={<VeChungToi />} />
          <Route path='/gioi-thieu-cua-hang' element={<VeChungToi />} />
          <Route path="/Sản Phẩm/:SanPhamId" element={<SanPham />} />
          <Route path="/product/:SanPhamId" element={<SanPham />} />
          <Route path='/Giỏ hàng' element={<GioHang />} />
          <Route path='/Đăng nhập' element={<DangNhapDangKy />} />
          <Route path='/dang-nhap' element={<DangNhap />} />
          <Route path='/don-hang-da-dat' element={<DonHangDaDat />} />
          <Route path='/don-hang-da-giao' element={<DonHangDaGiao />} />
          <Route path='/don-hang-da-huy' element={<DonHangDaHuy />} />
          <Route path='/ho-so' element={<HoSo />} />
          <Route path='/checkout' element={<Checkout />} />
          <Route path='/payment/:orderId' element={<Payment />} />
          <Route path='/bank-qr-payment/:orderId' element={<BankQRPayment />} />
          <Route path='/payment/vnpay-return' element={<VNPayReturn />} />
          <Route path='/khuyen-mai' element={<KhuyenMai />} />
          <Route path='/chuong-trinh-khuyen-mai' element={<KhuyenMai />} />
          <Route path='/cua-hang' element={<CuaHang />} />
          <Route path='/he-thong-cua-hang' element={<CuaHang />} />
          <Route path='/bo-suu-tap-moi' element={<BoSuuTapMoi />} />
          <Route path='/bo-suu-tap-moi-nhat' element={<BoSuuTapMoi />} />
        </Routes>
        <Footer />
        <Chatbot />
      </BrowserRouter>
    </div>
  );
}

export default App;
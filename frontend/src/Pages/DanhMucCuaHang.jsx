import React, { useContext, useState, useRef, useEffect } from 'react'
import './CSS/DanhMucCuaHang.css'
import { ShopContext } from '../Context/ShopContext'
import dropdown_icon from '../Components/Assets/dropdown_icon.png'
import SanPham from '../Components/SanPham/SanPham'
import { useNavigate } from 'react-router-dom'

const DanhMucCuaHang = (props) => {
  const { all_product } = useContext(ShopContext);
  const [sortOpen, setSortOpen] = useState(false);
  const [selectedSort, setSelectedSort] = useState('Bán chạy nhất');
  const sortRef = useRef(null);
  const navigate = useNavigate();

  // Đóng dropdown khi click bên ngoài
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sortRef.current && !sortRef.current.contains(event.target)) {
        setSortOpen(false);
      }
    };

    if (sortOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [sortOpen]);

  // Trang "Về chúng tôi" đã được tách riêng (VeChungToi.jsx)

  // Lọc sản phẩm theo danh mục
  // Database lưu category là "Nam", "Nữ", "Quần" (tiếng Việt)
  const categoryMap = {
    "Trẻ em": "Quần",
    "Trẻ Em": "Quần",
    "trẻ em": "Quần"
  };

  const targetCategory = categoryMap[props.DanhMucCuaHang] || props.DanhMucCuaHang;
  const subCategory = props.subCategory || null;
  const categoryGroup = props.categoryGroup || null;

  let filteredProducts = all_product.filter(sanpham => {
    // So sánh category, bỏ qua khoảng trắng
    // Map "Trẻ em" thành "Quần" khi so sánh
    let productCategory = String(sanpham.category || '').trim();
    if (productCategory === "Trẻ em" || productCategory === "Trẻ Em" || productCategory === "trẻ em") {
      productCategory = "Quần";
    }
    const target = String(targetCategory || '').trim();
    const categoryMatch = productCategory === target;

    // Nếu có categoryGroup, lọc theo nhóm category (ví dụ: tất cả "Áo Thun")
    if (categoryGroup) {
      const productSubCategory = String(sanpham.phan_loai || '').trim();

      // Mapping các categoryGroup với các phan_loai tương ứng
      const categoryGroupMap = {
        "Áo Thun": ["Áo Thun Cổ Tròn", "Áo Polo", "Áo Thun Tay Dài", "Áo Tank Top (Áo Ba Lỗ)"],
        "Áo Sơ Mi": ["Áo Sơ Mi Tay Ngắn", "Áo Sơ Mi Tay Dài"],
        "Áo Khoác": ["Áo Khoác Jean", "Áo Khoác Hoodie", "Áo Khoác Thể Thao"],
        "Đầm liền thân": ["Đầm công sở", "Đầm dự tiệc", "Đầm body"],
        "Chân váy": ["Chân váy chữ A", "Chân váy công sở", "Chân váy ngắn"],
        "Áo Nữ": ["Áo Sơ Mi", "Áo Dài"],
        "Quần Nữ": ["Quần Short Nữ", "Quần Dài Nữ", "Quần Jeans Nữ"],
        "Quần Short": ["Quần Short Thun", "Quần Short Dù", "Quần Short Kaki", "Quần Short Cargo", "Quần Short Active"],
        "Quần Dài": ["Quần Tây", "Quần Jogger", "Quần Kaki"],
        "Quần Jeans": ["Quần Jeans Slim Fit", "Quần Jeans Loose Fit", "Quần Jeans Jogger", "Quần Jeans Short"]
      };

      const allowedSubCategories = categoryGroupMap[categoryGroup] || [];
      return categoryMatch && allowedSubCategories.includes(productSubCategory);
    }

    // Nếu có subCategory, lọc thêm theo phan_loai
    if (subCategory) {
      const productSubCategory = String(sanpham.phan_loai || '').trim();
      const targetSubCategory = String(subCategory || '').trim();
      return categoryMatch && productSubCategory === targetSubCategory;
    }

    return categoryMatch;
  });

  // Debug log để kiểm tra
  console.log('Filtering products:', {
    originalCategory: props.DanhMucCuaHang,
    targetCategory,
    subCategory: subCategory || 'None',
    categoryGroup: categoryGroup || 'None',
    totalProducts: all_product.length,
    filteredCount: filteredProducts.length,
    sampleCategories: [...new Set(all_product.map(p => p.category))],
    sampleSubCategories: [...new Set(all_product.map(p => p.phan_loai).filter(Boolean))]
  });

  // Sắp xếp sản phẩm
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (selectedSort) {
      case 'Bán chạy nhất':
        // Sắp xếp theo id giảm dần (tạm thời, có thể thêm logic bán chạy sau)
        return b.id - a.id;
      case 'Giá từ cao xuống thấp':
        return b.new_price - a.new_price;
      case 'Giá từ thấp xuống cao':
        return a.new_price - b.new_price;
      default:
        return 0;
    }
  });

  const handleSortSelect = (sortOption) => {
    setSelectedSort(sortOption);
    setSortOpen(false);
  };

  // Tạo breadcrumb
  const getBreadcrumbPath = () => {
    const category = props.DanhMucCuaHang;
    const categoryPathMap = {
      "Nam": "/Nam",
      "Nữ": "/Nu",
      "Quần": "/Quan"
    };
    return categoryPathMap[category] || "/";
  };

  // Mapping mô tả cho từng danh mục con
  const subCategoryDescriptions = {
    // Nam - Áo Thun
    "Áo Thun Cổ Tròn": "Áo Thun Cổ Tròn Tay Ngắn: Sự Tối Giản Bền Bỉ, Mặc Sướng Mỗi Ngày",
    "Áo Polo": "Áo Thun Cổ Polo Tay Ngắn: Khí Chất Trưởng Thành, Tối Đa Thoải Mái",
    "Áo Thun Tay Dài": "Áo Thun Tay Dài: Lựa Chọn Mềm Mại, Bền Bỉ Cho Bốn Mùa",
    "Áo Tank Top (Áo Ba Lỗ)": "Áo Thun TankTop: Tối Giản Vận Động, Tối Đa Thoải Mái",
    // Nam - Áo Sơ Mi
    "Áo Sơ Mi Tay Ngắn": "Áo Sơ Mi Tay Ngắn: Trang Phục Tinh Tế, Thoáng Mát Vượt Trội",
    "Áo Sơ Mi Tay Dài": "Áo Sơ Mi Tay Dài: Công Nghệ Non-Iron, Giữ Vẻ Thẳng Thớm Suốt Ngày Dài",
    // Nam - Áo Khoác
    "Áo Khoác Jean": "Áo Khoác Jean: Biểu Tượng Bền Bỉ, Không Bao Giờ Lỗi Mốt",
    "Áo Khoác Hoodie": "Áo Khoác Hoodie: Trải Nghiệm Êm Ái, Mềm Mại Và Thư Thái",
    "Áo Khoác Thể Thao": "Áo Khoác Thể Thao: Công Nghệ Co Giãn, Tối Ưu Hóa Mọi Vận Động",
    // Quần - Quần Short
    "Quần Short Thun": "Quần Short Thun: Chất Liệu Mềm Mát, Êm Ái Vị Nhân Sinh",
    "Quần Short Dù": "Quần Short Dù: Chất Liệu Siêu Nhẹ, Nhanh Khô Sẵn Sàng Dịch Chuyển",
    "Quần Short Kaki": "Quần Short Kaki: Phom Dáng Tinh Tế, Bền Bỉ Vượt Thời Gian",
    "Quần Short Cargo": "Quần Short Cargo: Thiết Kế Đa Túi, Bền Bỉ Và Đầy Công Năng",
    "Quần Short Active": "Quần Short Active: Co Giãn Vị Nhân Sinh, Tối Ưu Hóa Vận Động",
    // Quần - Quần Dài
    "Quần Tây": "Quần Tây: Thiết Kế Tôn Dáng, Thoải Mái Vị Nhân Sinh",
    "Quần Jogger": "Quần Jogger: Phom Dáng Gọn Gàng, Mang Lại Sự Thoải Mái Tối Đa",
    "Quần Kaki": "Quần Kaki: Chất Vải Bền Bỉ, Tôn Dáng Vượt Thời Gian",
    // Quần - Quần Jeans
    "Quần Jeans Slim Fit": "Quần Jeans Slim Fit: Phom Tôn Dáng, Co Giãn Bền Bỉ",
    "Quần Jeans Loose Fit": "Quần Jeans Loose Fit: Phom Dáng Tự Do, Tối Đa Sự Thoải Mái",
    "Quần Jeans Jogger": "Quần Jeans Jogger: Chất Jean Bền Bỉ, Trong Phom Dáng Thoải Mái",
    "Quần Jeans Short": "Quần Jeans Short: Phom Dáng Tự Do, Giữ Trọn Độ Bền Chất Jean",
    // Nữ - Đầm liền thân
    "Đầm công sở": "Đầm công sở: Thanh lịch chuyên nghiệp, tự tin mỗi ngày",
    "Đầm dự tiệc": "Đầm dự tiệc: Lộng lẫy sang trọng, tỏa sáng đêm hội",
    "Đầm body": "Đầm body: Ôm dáng hoàn hảo, khoe đường cong quyến rũ",
    // Nữ - Chân váy
    "Chân váy chữ A": "Chân váy chữ A: Dáng chuẩn thanh lịch, dễ phối đồ",
    "Chân váy công sở": "Chân váy công sở: Lịch sự chuyên nghiệp, tôn dáng vóc",
    "Chân váy ngắn": "Chân váy ngắn: Năng động trẻ trung, tự tin phong cách",
    // Nữ - Áo Nữ
    "Áo Sơ Mi": "Áo Sơ Mi: Trang phục tinh tế, thoáng mát vượt trội",
    "Áo Dài": "Áo Dài: Duyên dáng nữ tính, thanh lịch mọi hoàn cảnh",
    // Nữ - Quần Nữ
    "Quần Short Nữ": "Quần Short Nữ: Thoải mái năng động, phong cách trẻ trung",
    "Quần Dài Nữ": "Quần Dài Nữ: Thanh lịch chuyên nghiệp, tôn dáng hoàn hảo",
    "Quần Jeans Nữ": "Quần Jeans Nữ: Cá tính hiện đại, bền bỉ theo thời gian"
  };

  // Mapping mô tả cho các categoryGroup
  const categoryGroupDescriptions = {
    "Áo Thun": "Bộ Sưu Tập Áo Thun Nam: Đa Dạng Phong Cách, Thoải Mái Tối Đa",
    "Áo Sơ Mi": "Bộ Sưu Tập Áo Sơ Mi Nam: Lịch Lãm Chuyên Nghiệp, Tự Tin Mọi Hoàn Cảnh",
    "Áo Khoác": "Bộ Sưu Tập Áo Khoác Nam: Phong Cách Năng Động, Ấm Áp Bốn Mùa",
    "Đầm liền thân": "Bộ Sưu Tập Đầm Liền Thân: Nữ Tính Quyến Rũ, Thanh Lịch Mọi Dịp",
    "Chân váy": "Bộ Sưu Tập Chân Váy: Duyên Dáng Thời Thượng, Tôn Dáng Hoàn Hảo",
    "Áo Nữ": "Bộ Sưu Tập Áo Nữ: Đa Dạng Phong Cách, Tự Tin Khoe Cá Tính",
    "Quần Nữ": "Bộ Sưu Tập Quần Nữ: Năng Động Hiện Đại, Thoải Mái Mọi Hoạt Động",
    "Quần Short": "Bộ Sưu Tập Quần Short: Thoải Mái Mùa Hè, Năng Động Mọi Hoạt Động",
    "Quần Dài": "Bộ Sưu Tập Quần Dài: Lịch Lãm Chuyên Nghiệp, Thoải Mái Cả Ngày",
    "Quần Jeans": "Bộ Sưu Tập Quần Jeans: Phong Cách Trẻ Trung, Bền Bỉ Vượt Thời Gian"
  };

  const categoryDescription = subCategory
    ? subCategoryDescriptions[subCategory]
    : categoryGroup
      ? categoryGroupDescriptions[categoryGroup]
      : null;

  // Hiển thị danh sách sản phẩm cho các danh mục khác
  return (
    <div className='danh-muc-cua-hang'>
      <div className="danh-muc-cua-hang-indexSort">
        <div className="breadcrumb-container">
          <span
            className="breadcrumb-item"
            onClick={() => navigate('/')}
            style={{ cursor: 'pointer' }}
          >
            Trang Chủ
          </span>
          <span className="breadcrumb-separator"> &gt; </span>
          <span
            className="breadcrumb-item"
            onClick={() => navigate(getBreadcrumbPath())}
            style={{ cursor: 'pointer' }}
          >
            {props.DanhMucCuaHang}
          </span>
          {subCategory && (
            <>
              <span className="breadcrumb-separator"> &gt; </span>
              <span className="breadcrumb-item breadcrumb-current">{subCategory}</span>
            </>
          )}
          {categoryGroup && (
            <>
              <span className="breadcrumb-separator"> &gt; </span>
              <span className="breadcrumb-item breadcrumb-current">{categoryGroup}</span>
            </>
          )}
        </div>
      </div>
      {categoryDescription && (
        <div className="category-description">
          <p className="category-description-text">{categoryDescription}</p>
        </div>
      )}
      <div className="danh-muc-cua-hang-sort-section">
        <span className="sort-label">Sắp xếp theo:</span>
        <div
          className="danh-muc-cua-hang-sort-wrapper"
          ref={sortRef}
        >
          <div
            className="danh-muc-cua-hang-sort"
            onClick={() => setSortOpen(!sortOpen)}
          >
            {selectedSort} <img src={dropdown_icon} alt="" />
          </div>
          {sortOpen && (
            <div className="danh-muc-cua-hang-sort-dropdown">
              <div
                className={`sort-option ${selectedSort === 'Bán chạy nhất' ? 'active' : ''}`}
                onClick={() => handleSortSelect('Bán chạy nhất')}
              >
                Bán chạy nhất
              </div>
              <div
                className={`sort-option ${selectedSort === 'Giá từ cao xuống thấp' ? 'active' : ''}`}
                onClick={() => handleSortSelect('Giá từ cao xuống thấp')}
              >
                Giá từ cao xuống thấp
              </div>
              <div
                className={`sort-option ${selectedSort === 'Giá từ thấp xuống cao' ? 'active' : ''}`}
                onClick={() => handleSortSelect('Giá từ thấp xuống cao')}
              >
                Giá từ thấp xuống cao
              </div>
            </div>
          )}
        </div>
        <span className="product-count">{sortedProducts.length} sản phẩm</span>
      </div>
      <div className="danh-muc-cua-hang-products">
        {sortedProducts.map((sanpham, i) => {
          return <SanPham key={i}
            id={sanpham.id}
            name={sanpham.name}
            image={sanpham.image}
            new_price={sanpham.new_price}
            old_price={sanpham.old_price}
          />
        })}
      </div>
      <div className="danh-muc-cua-hang-loadmore">
        Xem Thêm
      </div>
    </div>
  )
}

export default DanhMucCuaHang

import React from 'react'
import { Link } from 'react-router-dom'
import './SanPham.css'
import star_dull_icon from '../Assets/star_dull_icon.png'

const SanPham = (props) => {
  const showRating = props.showRating || false;
  const showHeart = props.showHeart || false;
  const showOnlyNewPrice = props.showOnlyNewPrice || false;

  const formatPrice = (price) => {
    if (!price) return '0';
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    return new Intl.NumberFormat('vi-VN').format(numPrice);
  };

  return (
    <div className='sanpham'>
      <div className="sanpham-image-wrapper">
        <Link to={`/Sản Phẩm/${props.id}`}>
          <img onClick={(window.scrollTo(0, 0))} src={props.image} alt={props.name || ''} />
        </Link>
        {showHeart && (
          <div className="sanpham-heart-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          </div>
        )}
      </div>
      <p>{props.name}</p>
      {props.stock !== undefined && (
        <p style={{ fontSize: '14px', color: '#666', marginTop: '5px' }}>
          Số lượng: {props.stock}
        </p>
      )}
      {showRating && (
        <div className="sanpham-rating">
          <img src={star_dull_icon} alt="" />
          <img src={star_dull_icon} alt="" />
          <img src={star_dull_icon} alt="" />
          <img src={star_dull_icon} alt="" />
          <img src={star_dull_icon} alt="" />
          <span className="sanpham-comments">0 Bình luận</span>
        </div>
      )}
      <div className="GiaSanPham">
        {showOnlyNewPrice ? (
          <div className="GiaSanPhamMoi">
            {formatPrice(props.new_price)}₫
          </div>
        ) : (
          <>
            <div className="GiaSanPhamMoi">
              {formatPrice(props.new_price)} VND
            </div>
            <div className="GiaSanPhamCu">
              {formatPrice(props.old_price)} VND
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default SanPham

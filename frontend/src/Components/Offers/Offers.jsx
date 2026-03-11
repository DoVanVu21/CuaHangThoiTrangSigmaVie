import React from 'react'
import { Link } from 'react-router-dom'
import './Offers.css'
import exclusive_image from '../Assets/exclusive_image.png'

const Offers = () => {
  return (
    <div className='offers'>
      <div className="offers-content">
        <h1>Ưu Đãi Độc Quyền Dành Cho Bạn</h1>
        <p>Chỉ áp dụng cho các sản phẩm bán chạy</p>
        <Link to="/khuyen-mai">
          <button>Xem Ngay</button>
        </Link>
      </div>
    </div>
  )
}

export default Offers
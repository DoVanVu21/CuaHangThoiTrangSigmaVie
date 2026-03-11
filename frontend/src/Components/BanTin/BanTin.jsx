import React from 'react'
import './BanTin.css'

const BanTin = () => {
  return (
    <div className='banTin'>
      <h1>Nhận Ưu Đãi Độc Quyền Qua Email Của Bạn</h1>
      <p>Đăng ký để nhận bản tin và cập nhật thông tin mới nhất từ cửa hàng của chúng tôi</p>
      <div>
        <input type="email" placeholder='Email của bạn' />
        <button>Đăng ký</button>
      </div>
    </div>
  )
}

export default BanTin
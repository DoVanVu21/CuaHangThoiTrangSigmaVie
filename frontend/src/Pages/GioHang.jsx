import React, { useContext } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import GioHangSanPham from '../Components/GioHangSanPham/GioHangSanPham'
import { ShopContext } from '../Context/ShopContext'
import remove_icon from '../Components/Assets/cart_cross_icon.png'
import './CSS/GioHang.css'

const GioHang = () => {
  const navigate = useNavigate()
  const { getTotalCartAmount, all_product, cartItems, removeFromCart, updateCartItemCount } = useContext(ShopContext);

  const handleCheckout = () => {
    const hasItems = Object.keys(cartItems).some(key => cartItems[key]?.quantity > 0)
    if (!hasItems) {
      alert('Giỏ hàng trống!')
      return
    }
    const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
    if (!token) {
      alert('Vui lòng đăng nhập để đặt hàng')
      navigate('/dang-nhap')
      return
    }
    navigate('/checkout')
  }
  return (
    <div className='gio-hang'>
      <div className="gio-hang-header">
        <h1>Giỏ hàng của bạn</h1>
        <Link to="/" className="continue-shopping">Tiếp tục mua sắm</Link>
      </div>
      <div className="gio-hang-format-main">
        <p className="gio-hang-header-sap-pham">SẢN PHẨM</p>
        <p className="gio-hang-header-so-luong">SỐ LƯỢNG</p>
        <p className="gio-hang-header-tong">TỔNG</p>
      </div>
      <hr />
      <div>
        <hr />
        {Object.keys(cartItems).map((itemKey) => {
          const cartItem = cartItems[itemKey];
          if (cartItem && cartItem.quantity > 0) {
            const itemId = parseInt(itemKey.split('-')[0]);
            const item = all_product.find((product) => product.id === itemId);

            if (!item) return null;

            return (
              <div key={itemKey} className="gio-hang-item">
                <div className="gio-hang-item-image-name">
                  <img src={item.image} alt="" className="gio-hang-item-image" />
                  <div className="gio-hang-item-info">
                    <p className="gio-hang-item-name">{item.name}</p>
                    <p className="gio-hang-item-price">{item.new_price.toLocaleString('vi-VN')}₫</p>
                    <p className="gio-hang-item-size">Size: {cartItem.size}</p>
                  </div>
                </div>
                <div className="gio-hang-item-quantity">
                  <button onClick={() => updateCartItemCount(cartItem.quantity - 1, itemKey)}>-</button>
                  <span>{cartItem.quantity}</span>
                  <button onClick={() => updateCartItemCount(cartItem.quantity + 1, itemKey)}>+</button>
                </div>
                <div className="gio-hang-item-total-delete">
                  <p className="gio-hang-item-total">{(item.new_price * cartItem.quantity).toLocaleString('vi-VN')}₫</p>
                  <img className="gio-hang-item-delete" src={remove_icon} onClick={() => { removeFromCart(itemKey) }} alt="" />
                </div>
              </div>
            )
          }
          return null;
        })}
        <div className="gio-hang-san-pham-down">
          <div className="gio-hang-san-pham-tong-cong">
            <h1>Tổng Cộng</h1>
            <div>
              <div className="gio-hang-san-pham-tong-cong-item">
                <p>Tạm Tính</p>
                <p>{getTotalCartAmount()} VND</p>
              </div>
              <hr />
              < div className="gio-hang-san-pham-tong-cong-item">
                <p>Phí Vận Chuyển</p>
                <p>0 VND</p>
              </div>
              <hr />
              <div className="gio-hang-san-pham-tong-cong-item">
                <h3>Tổng Cộng</h3>
                <h3>{getTotalCartAmount()} VND</h3>
              </div>
            </div>
            <button onClick={handleCheckout}>Thanh Toán</button>
          </div>
          <div className="gio-hang-san-pham-promocode">
            <p>Nhập mã giảm giá</p>
            <div className="gio-hang-san-pham-promobox">
              <input type="text" placeholder="Mã giảm giá" />
              <button>Áp Dụng</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default GioHang

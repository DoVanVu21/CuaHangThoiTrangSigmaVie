import React, { useState, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShopContext } from '../Context/ShopContext'
import './CSS/Checkout.css'

const Checkout = () => {
    const navigate = useNavigate()
    const { getTotalCartAmount, all_product, cartItems, clearCart, loadCartFromDB } = useContext(ShopContext)
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        fullName: '',
        phone: '',
        address: '',
        ward: '',
        district: '',
        city: '',
        note: ''
    })
    const [paymentMethod, setPaymentMethod] = useState('vnpay')
    const [useDefaultAddress, setUseDefaultAddress] = useState(false)

    // Tính phí vận chuyển dựa trên thành phố
    const calculateShippingFee = (city) => {
        if (!city) return 30000 // Mặc định 30k nếu chưa nhập

        // Chuẩn hóa tên thành phố để so sánh (bỏ dấu, lowercase)
        const normalizedCity = city.toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()

        // Danh sách các cách viết Hồ Chí Minh
        const hcmNames = [
            'ho chi minh',
            'hồ chí minh',
            'hochiminh',
            'hcm',
            'tp ho chi minh',
            'tp hồ chí minh',
            'thanh pho ho chi minh',
            'thành phố hồ chí minh',
            'sai gon',
            'sài gòn'
        ]

        // Kiểm tra xem có phải HCM không
        const isHCM = hcmNames.some(name => normalizedCity.includes(name))

        return isHCM ? 0 : 30000 // HCM: miễn phí vận chuyển, các tỉnh khác: 30k
    }

    const shippingFee = calculateShippingFee(formData.city)

    const handleInputChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        })
    }

    const handleUseDefaultAddress = (e) => {
        const checked = e.target.checked
        setUseDefaultAddress(checked)

        if (checked) {
            // Lấy địa chỉ mặc định từ localStorage
            const savedAddresses = JSON.parse(localStorage.getItem('userAddresses') || '[]')
            const defaultAddress = savedAddresses.find(addr => addr.isDefault)

            if (defaultAddress) {
                // Bỏ +84 prefix khi hiển thị số điện thoại
                const phoneDisplay = defaultAddress.phone.startsWith('+84')
                    ? defaultAddress.phone.substring(3)
                    : defaultAddress.phone

                setFormData({
                    fullName: defaultAddress.fullName || '',
                    phone: phoneDisplay,
                    address: defaultAddress.address || '',
                    ward: defaultAddress.ward || '',
                    district: defaultAddress.district || '',
                    city: defaultAddress.city || '',
                    note: formData.note // Giữ nguyên ghi chú
                })
            } else {
                alert('Bạn chưa có địa chỉ mặc định. Vui lòng thêm địa chỉ mặc định trong Hồ sơ.')
                setUseDefaultAddress(false)
            }
        } else {
            // Nếu bỏ tích, đặt lại form về trạng thái ban đầu
            setFormData({
                fullName: '',
                phone: '',
                address: '',
                ward: '',
                district: '',
                city: '',
                note: formData.note // Giữ nguyên ghi chú
            })
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        // Kiểm tra giỏ hàng
        const hasItems = Object.keys(cartItems).some(key => cartItems[key]?.quantity > 0)
        if (!hasItems) {
            alert('Giỏ hàng trống!')
            navigate('/Giỏ hàng')
            return
        }

        // Kiểm tra dữ liệu đầu vào
        if (!formData.fullName || !formData.phone || !formData.address || !formData.city) {
            alert('Vui lòng điền đầy đủ thông tin bắt buộc')
            return
        }

        setLoading(true)

        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            if (!token) {
                alert('Vui lòng đăng nhập để đặt hàng')
                navigate('/dang-nhap')
                return
            }

            // Chuẩn bị cartItems từ frontend state để gửi lên backend
            const cartItemsToSend = [];
            console.log('Cart items from state:', cartItems);
            console.log('All products:', all_product);

            for (const itemKey in cartItems) {
                const cartItem = cartItems[itemKey];
                if (cartItem && cartItem.quantity > 0) {
                    const itemId = parseInt(itemKey.split('-')[0]);
                    console.log(`Processing itemKey: ${itemKey}, itemId: ${itemId}, quantity: ${cartItem.quantity}`);

                    const item = all_product.find((product) => product.id === itemId);
                    if (item) {
                        console.log(`Found product: ${item.name}, id: ${item.id}`);
                        cartItemsToSend.push({
                            productId: itemId,
                            quantity: cartItem.quantity,
                            size: cartItem.size || 'M'
                        });
                    } else {
                        console.warn(`Product with id ${itemId} not found in all_product array`);
                        // Vẫn gửi lên backend để backend tìm trong database
                        cartItemsToSend.push({
                            productId: itemId,
                            quantity: cartItem.quantity,
                            size: cartItem.size || 'M'
                        });
                    }
                }
            }

            console.log('Cart items to send:', cartItemsToSend);

            if (cartItemsToSend.length === 0) {
                alert('Giỏ hàng trống!')
                navigate('/Giỏ hàng')
                return
            }

            // Tính tổng số lượng sản phẩm
            const totalQuantity = cartItemsToSend.reduce((sum, item) => sum + item.quantity, 0);

            // Tính giảm giá 5% nếu mua từ 5 sản phẩm trở lên
            const quantityDiscount = totalQuantity >= 5 ? Math.floor(subtotal * 0.05) : 0;

            // Định dạng số điện thoại: bỏ +84 và các ký tự không phải số
            const formattedPhone = formData.phone.replace(/[^0-9]/g, '')

            // Kiểm tra số điện thoại
            if (formattedPhone.length < 10 || formattedPhone.length > 11) {
                alert('Số điện thoại không hợp lệ. Vui lòng nhập 10-11 chữ số.')
                setLoading(false)
                return
            }

            // Kiểm tra độ dài địa chỉ
            if (formData.address.trim().length < 10) {
                alert('Địa chỉ phải có ít nhất 10 ký tự.')
                setLoading(false)
                return
            }

            const response = await fetch('http://localhost:4000/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    shippingAddress: {
                        ...formData,
                        phone: formattedPhone // Gửi số điện thoại đã định dạng
                    },
                    paymentMethod: paymentMethod,
                    shippingFee: shippingFee,
                    discount: quantityDiscount,
                    cartItems: cartItemsToSend
                })
            })

            const data = await response.json()

            console.log('Order response:', data)

            if (data.success) {
                // Nếu là VNPay, tạo payment URL và chuyển hướng
                if (paymentMethod === 'vnpay') {
                    try {
                        const paymentResponse = await fetch('http://localhost:4000/payment/vnpay/create', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                orderId: data.data._id
                            })
                        })
                        const paymentData = await paymentResponse.json()
                        if (paymentData.success) {
                            // Chuyển hướng đến VNPay
                            window.location.href = paymentData.data.paymentUrl
                        } else {
                            const errorMsg = paymentData.message || 'Lỗi không xác định'
                            console.error('VNPay error:', paymentData)
                            alert('Lỗi khi tạo thanh toán VNPay: ' + errorMsg + '\n\nVui lòng kiểm tra cấu hình VNPay trong file backend/.env')
                        }
                    } catch (error) {
                        console.error('Error creating VNPay payment:', error)
                        alert('Lỗi khi tạo thanh toán VNPay')
                    }
                } else if (paymentMethod === 'zalopay') {
                    // ZaloPay - chuyển hướng đến trang QR code ngân hàng
                    navigate(`/bank-qr-payment/${data.data._id}`)
                } else if (data.requiresPayment && data.paymentUrl) {
                    // Các phương thức thanh toán khác
                    window.location.href = data.paymentUrl
                } else {
                    // COD - không cần thanh toán
                    // Xóa giỏ hàng và tải lại từ DB để đảm bảo đồng bộ
                    clearCart()
                    await loadCartFromDB()
                    alert('Đặt hàng thành công!')
                    navigate('/don-hang-da-dat')
                }
            } else {
                // Hiển thị lỗi chi tiết hơn
                const errorMessage = data.message || data.error || 'Đặt hàng thất bại'
                console.error('Order creation failed:', data)
                alert(`Đặt hàng thất bại: ${errorMessage}\n\nVui lòng kiểm tra:\n- Thông tin giao hàng đã đầy đủ chưa?\n- Số điện thoại có đúng định dạng không?\n- Địa chỉ có đủ 10 ký tự không?`)
            }
        } catch (error) {
            console.error('Checkout error:', error)
            alert(`Lỗi kết nối tới server: ${error.message}\n\nVui lòng kiểm tra:\n- Backend server đã chạy chưa?\n- Kết nối mạng có ổn định không?`)
        } finally {
            setLoading(false)
        }
    }

    const subtotal = getTotalCartAmount()

    // Tính tổng số lượng sản phẩm
    const totalQuantity = Object.keys(cartItems).reduce((sum, itemKey) => {
        const cartItem = cartItems[itemKey]
        return sum + (cartItem && cartItem.quantity > 0 ? cartItem.quantity : 0)
    }, 0)

    // Tính giảm giá 5% nếu mua từ 5 sản phẩm trở lên
    const quantityDiscount = totalQuantity >= 5 ? Math.floor(subtotal * 0.05) : 0

    const total = subtotal + shippingFee - quantityDiscount

    return (
        <div className="checkout-page">
            <div className="checkout-container">
                <h1 className="checkout-title">Thanh Toán</h1>

                <div className="checkout-content">
                    {/* Biểu mẫu địa chỉ giao hàng */}
                    <div className="checkout-form-section">
                        <h2>Thông tin giao hàng</h2>
                        <div className="checkout-default-address-checkbox">
                            <input
                                type="checkbox"
                                id="useDefaultAddress"
                                checked={useDefaultAddress}
                                onChange={handleUseDefaultAddress}
                            />
                            <label htmlFor="useDefaultAddress">Lấy địa chỉ mặc định</label>
                        </div>
                        <form onSubmit={handleSubmit} className="checkout-form">
                            <div className="form-group">
                                <label><strong>Họ và tên *</strong></label>
                                <input
                                    type="text"
                                    name="fullName"
                                    value={formData.fullName}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Nhập họ và tên"
                                />
                            </div>

                            <div className="form-group">
                                <label><strong>Số điện thoại *</strong></label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Nhập số điện thoại"
                                    pattern="[0-9]{10,11}"
                                />
                            </div>

                            <div className="form-group">
                                <label><strong>Địa chỉ *</strong></label>
                                <input
                                    type="text"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Số nhà, tên đường"
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label><strong>Phường/Xã</strong></label>
                                    <input
                                        type="text"
                                        name="ward"
                                        value={formData.ward}
                                        onChange={handleInputChange}
                                        placeholder="Phường/Xã"
                                    />
                                </div>

                                <div className="form-group">
                                    <label><strong>Quận/Huyện</strong></label>
                                    <input
                                        type="text"
                                        name="district"
                                        value={formData.district}
                                        onChange={handleInputChange}
                                        placeholder="Quận/Huyện"
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label><strong>Thành phố/Tỉnh *</strong></label>
                                <input
                                    type="text"
                                    name="city"
                                    value={formData.city}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Thành phố/Tỉnh"
                                />
                                {formData.city && (
                                    <p className="shipping-fee-hint" style={{
                                        fontSize: '12px',
                                        color: shippingFee === 0 ? '#059669' : '#6b7280',
                                        marginTop: '4px',
                                        fontWeight: shippingFee === 0 ? 600 : 400
                                    }}>
                                        {shippingFee === 0 ? 'Miễn phí vận chuyển cho Hồ Chí Minh' : 'Phí vận chuyển: 30,000₫'}
                                    </p>
                                )}
                            </div>

                            <div className="form-group">
                                <label><strong>Ghi chú</strong></label>
                                <textarea
                                    name="note"
                                    value={formData.note}
                                    onChange={handleInputChange}
                                    placeholder="Ghi chú cho người giao hàng"
                                    rows="3"
                                />
                            </div>

                            <div className="form-group">
                                <label><strong>Phương thức thanh toán *</strong></label>
                                <p className="payment-security-note">Toàn bộ các giao dịch được bảo mật và mã hóa.</p>
                                <div className="payment-methods">
                                    <label className="payment-option">
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            value="vnpay"
                                            checked={paymentMethod === 'vnpay'}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                        />
                                        <div className="payment-option-content">
                                            <span>Thanh toán online qua VNPay</span>
                                            {paymentMethod === 'vnpay' && (
                                                <div className="payment-option-details">
                                                    <div>Thanh toán an toàn qua cổng thanh toán VNPay. Hỗ trợ thẻ ATM, thẻ tín dụng, ví điện tử và Internet Banking.</div>
                                                </div>
                                            )}
                                        </div>
                                    </label>
                                    <label className="payment-option">
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            value="zalopay"
                                            checked={paymentMethod === 'zalopay'}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                        />
                                        <div className="payment-option-content">
                                            <span>Thanh toán qua QR Code ngân hàng</span>
                                            {paymentMethod === 'zalopay' && (
                                                <div className="payment-option-details">
                                                    <div>Quét mã QR để thanh toán trực tiếp qua ứng dụng ngân hàng của bạn.</div>
                                                </div>
                                            )}
                                        </div>
                                    </label>
                                    <label className="payment-option">
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            value="cod"
                                            checked={paymentMethod === 'cod'}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                        />
                                        <div className="payment-option-content">
                                            <span>Thanh toán khi nhận hàng (COD)</span>
                                            {paymentMethod === 'cod' && (
                                                <div className="payment-option-details">
                                                    <div>- Thanh toán bằng tiền mặt khi nhận hàng.</div>
                                                    <div>- Thời gian giao hàng từ 3-5 ngày kể từ ngày đặt hàng.</div>
                                                </div>
                                            )}
                                        </div>
                                    </label>
                                </div>
                            </div>

                            <button type="submit" className="checkout-submit-btn" disabled={loading}>
                                {loading ? 'Đang xử lý...' : 'Thanh toán ngay'}
                            </button>
                        </form>
                    </div>

                    {/* Tổng tiền đơn hàng */}
                    <div className="checkout-summary">
                        <h2>Tổng tiền đơn hàng</h2>
                        <div className="summary-items">
                            {Object.keys(cartItems).map((itemKey) => {
                                const cartItem = cartItems[itemKey]
                                if (cartItem && cartItem.quantity > 0) {
                                    const itemId = parseInt(itemKey.split('-')[0])
                                    const item = all_product.find((product) => product.id === itemId)
                                    if (!item) return null

                                    return (
                                        <div key={itemKey} className="summary-item">
                                            <img src={item.image} alt={item.name} />
                                            <div className="summary-item-info">
                                                <p className="summary-item-name">{item.name}</p>
                                                <p className="summary-item-details">
                                                    {item.new_price.toLocaleString('vi-VN')}₫ x {cartItem.quantity}
                                                </p>
                                            </div>
                                            <p className="summary-item-total">
                                                {(item.new_price * cartItem.quantity).toLocaleString('vi-VN')}₫
                                            </p>
                                        </div>
                                    )
                                }
                                return null
                            })}
                        </div>

                        <div className="summary-totals">
                            <div className="summary-row">
                                <span>Tạm tính:</span>
                                <span>{subtotal.toLocaleString('vi-VN')}₫</span>
                            </div>
                            {quantityDiscount > 0 && (
                                <div className="summary-row" style={{ color: '#059669' }}>
                                    <span>Giảm giá ({totalQuantity} sản phẩm):</span>
                                    <span>-{quantityDiscount.toLocaleString('vi-VN')}₫</span>
                                </div>
                            )}
                            <div className="summary-row">
                                <span>Phí vận chuyển:</span>
                                <span>
                                    {shippingFee === 0 ? (
                                        <span style={{ color: '#059669', fontWeight: 600 }}>Miễn phí</span>
                                    ) : (
                                        `${shippingFee.toLocaleString('vi-VN')}₫`
                                    )}
                                </span>
                            </div>
                            <div className="summary-row total">
                                <span>Tổng cộng:</span>
                                <span>{total.toLocaleString('vi-VN')}₫</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Checkout


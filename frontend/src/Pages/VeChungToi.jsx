import React from 'react'
import './CSS/VeChungToi.css'

const VeChungToi = () => {
    return (
        <div className='ve-chung-toi'>
            <div className="about-content">
                <h1>Giới thiệu cửa hàng</h1>
                <p className="about-subtitle">Your Style, Our Journey - Style của bạn, hành trình của chúng tôi</p>
                <div className="about-section">
                    <h2>Câu Chuyện Của Chúng Tôi</h2>
                    <p>
                        Sigma Vie được thành lập với tầm nhìn mang đến những sản phẩm thời trang chất lượng cao
                        cho mọi lứa tuổi. Chúng tôi tin rằng phong cách không chỉ là cách bạn ăn mặc, mà còn là
                        cách bạn thể hiện bản thân và tự tin trong cuộc sống.
                    </p>
                </div>

                <div className="about-section">
                    <h2>Sứ Mệnh</h2>
                    <p>
                        Với sứ mệnh đồng hành cùng các bạn trong đời sống hàng ngày,
                        Sigma Vie đã không còn xa lạ gì với người tiêu dùng nữa.
                        Thương hiệu đã mang lại nhiều lợi ích đến từ quý khách hàng của mình.
                        Xin chân thành cảm ơn quý khách và Sigma Vie rất mong sẽ được tiếp tục phục vụ đem đến cho các bạn những sản phẩm tuyệt vời nhất trong thời gian sắp tới.
                    </p>
                </div>

                <div className="about-section">
                    <h2>Tầm Nhìn</h2>
                    <p>
                        Trở thành thương hiệu thời trang hàng đầu tại Việt Nam, được khách hàng tin tưởng
                        và yêu mến. Chúng tôi luôn nỗ lực để phát triển và mở rộng, mang đến nhiều hơn nữa
                        những sản phẩm chất lượng cho cộng đồng.
                    </p>
                </div>

                <div className="about-section">
                    <h2>Giá Trị Cốt Lõi</h2>
                    <ul>
                        <li><strong>Chất lượng:</strong> Cam kết mang đến sản phẩm chất lượng cao nhất</li>
                        <li><strong>Uy tín:</strong> Xây dựng lòng tin với khách hàng qua từng sản phẩm</li>
                        <li><strong>Đổi mới:</strong> Luôn cập nhật xu hướng thời trang mới nhất</li>
                        <li><strong>Phục vụ:</strong> Đặt khách hàng làm trung tâm trong mọi hoạt động</li>
                    </ul>
                </div>
            </div>
        </div>
    )
}

export default VeChungToi



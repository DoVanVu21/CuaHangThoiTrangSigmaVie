import React from 'react'
import './HopMoTa.css'

const HopMoTa = () => {
    return (
        <div className="hop-mo-ta">
            <div className="hop-mo-ta-customer-images">
                <h2 className="customer-images-title">Hình ảnh khách hàng chia sẻ</h2>
                <p className="customer-images-subtitle">sau khi trải nghiệm sản phẩm này</p>
                <div className="customer-images-grid">
                    <div className="customer-image-card">
                        <div className="image-placeholder">Hình ảnh 1</div>
                        <div className="customer-name">
                            <span className="customer-icon">👤</span>
                            <span>Monica Hoàng</span>
                        </div>
                    </div>
                    <div className="customer-image-card">
                        <div className="image-placeholder">Hình ảnh 2</div>
                        <div className="customer-name">
                            <span className="customer-icon">👤</span>
                            <span>Jenny Trương</span>
                        </div>
                    </div>
                    <div className="customer-image-card">
                        <div className="image-placeholder">Hình ảnh 3</div>
                        <div className="customer-name">
                            <span className="customer-icon">👤</span>
                            <span>Bella Trần</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default HopMoTa
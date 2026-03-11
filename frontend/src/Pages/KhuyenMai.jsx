import React, { useState, useEffect } from 'react'
import './CSS/KhuyenMai.css'

const KhuyenMai = () => {
    const [promotions, setPromotions] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchPromotions()
    }, [])

    const fetchPromotions = async () => {
        try {
            setLoading(true)
            console.log('Fetching promotions from:', 'http://localhost:4000/promotions')
            const response = await fetch('http://localhost:4000/promotions')

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`)
            }

            const data = await response.json()
            console.log('Promotions response:', data)

            if (data.success && data.data) {
                // Filter chỉ hiển thị khuyến mãi đang diễn ra (không hiển thị sắp diễn ra)
                const currentDate = new Date()
                const activePromotions = data.data.filter(promo => {
                    const startDate = new Date(promo.startDate)
                    const endDate = new Date(promo.endDate)
                    return startDate <= currentDate && endDate >= currentDate
                })

                console.log('Active promotions:', activePromotions.length)
                setPromotions(activePromotions)
            } else {
                console.error('Error fetching promotions:', data.message || 'Unknown error')
                setPromotions([])
            }
        } catch (error) {
            console.error('Error fetching promotions:', error)
            alert('Không thể tải danh sách khuyến mãi. Vui lòng kiểm tra kết nối server.')
            setPromotions([])
        } finally {
            setLoading(false)
        }
    }

    const formatPrice = (price) => {
        return new Intl.NumberFormat('vi-VN').format(price) + '₫'
    }

    const formatDate = (date) => {
        const d = new Date(date)
        return d.toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        })
    }

    const getPromoIcon = (discountType, discountValue) => {
        if (discountType === 'percentage') {
            if (discountValue >= 50) return '🎉'
            if (discountValue >= 30) return '🔥'
            return '💝'
        }
        return '💰'
    }

    return (
        <div className="khuyen-mai-page">
            <div className="khuyen-mai-container">
                <h1>Chương Trình Khuyến Mãi</h1>

                {loading ? (
                    <div className="loading-message">
                        <p>Đang tải chương trình khuyến mãi...</p>
                    </div>
                ) : promotions.length === 0 ? (
                    <div className="empty-message">
                        <p>Hiện tại chưa có chương trình khuyến mãi nào đang diễn ra.</p>
                        <p>Vui lòng quay lại sau để xem các ưu đãi mới!</p>
                    </div>
                ) : (
                    <div className="promo-section">
                        {promotions.map((promo) => (
                            <div key={promo._id || promo.id} className="promo-card">
                                {promo.image && (
                                    <div className="promo-image-container">
                                        <img src={promo.image} alt={promo.title} className="promo-image" />
                                    </div>
                                )}
                                <div className="promo-header">
                                    <h2>
                                        {getPromoIcon(promo.discountType, promo.discountValue)}{' '}
                                        {promo.title}
                                    </h2>
                                    <span className="promo-badge">Đang diễn ra</span>
                                </div>

                                {promo.description && (
                                    <p className="promo-description">{promo.description}</p>
                                )}

                                <div className="promo-details">
                                    <div className="promo-discount">
                                        <strong>Giảm giá: </strong>
                                        {promo.discountType === 'percentage'
                                            ? `${promo.discountValue}%`
                                            : formatPrice(promo.discountValue)
                                        }
                                    </div>

                                    {promo.minPurchase > 0 && (
                                        <div className="promo-min-purchase">
                                            <strong>Áp dụng cho đơn hàng từ: </strong>
                                            {formatPrice(promo.minPurchase)} trở lên
                                        </div>
                                    )}

                                    <div className="promo-dates">
                                        <strong>Thời gian: </strong>
                                        {formatDate(promo.startDate)} - {formatDate(promo.endDate)}
                                    </div>
                                </div>

                                <p className="promo-code">Áp dụng tự động khi đặt hàng</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default KhuyenMai


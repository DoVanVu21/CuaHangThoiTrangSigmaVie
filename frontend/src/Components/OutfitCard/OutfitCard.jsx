import React from 'react';
import { useNavigate } from 'react-router-dom';
import './OutfitCard.css';

const OutfitCard = ({ outfit, onAddAllToCart }) => {
    const navigate = useNavigate();

    const handleProductClick = (productId) => {
        navigate(`/Sản Phẩm/${productId}`);
    };

    const handleAddAllToCart = () => {
        if (onAddAllToCart) {
            onAddAllToCart(outfit.items);
        }
    };

    return (
        <div className="outfit-card">
            <div className="outfit-header">
                <h3>{outfit.name}</h3>
                <div className="outfit-total-price">
                    {outfit.totalPrice ? outfit.totalPrice.toLocaleString('vi-VN') :
                        outfit.items.reduce((sum, item) => sum + (item.new_price || item.price || 0), 0).toLocaleString('vi-VN')} VNĐ
                </div>
            </div>

            {outfit.reasoning && (
                <div className="outfit-reasoning">
                    <p>{outfit.reasoning}</p>
                </div>
            )}

            <div className="outfit-items-grid">
                {outfit.items.map((item, index) => (
                    <div
                        key={index}
                        className="outfit-item"
                        onClick={() => handleProductClick(item.id)}
                    >
                        <div className="item-image-wrapper">
                            <img
                                src={item.image || '/placeholder.jpg'}
                                alt={item.name || item.productName}
                                onError={(e) => {
                                    e.target.src = '/placeholder.jpg';
                                }}
                            />
                            <span className="item-role-badge">{getRoleName(item.role)}</span>
                        </div>
                        <div className="item-info">
                            <p className="item-name">{item.name || item.productName}</p>
                            <p className="item-price">
                                {(item.new_price || item.price || 0).toLocaleString('vi-VN')} VNĐ
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="outfit-actions">
                <button
                    className="btn-add-all-to-cart"
                    onClick={handleAddAllToCart}
                >
                    🛒 Thêm cả bộ vào giỏ
                </button>
            </div>
        </div>
    );
};

const getRoleName = (role) => {
    const roleMap = {
        'upper': 'Áo',
        'lower': 'Quần/Váy',
        'accessory': 'Phụ kiện',
        'shoes': 'Giày'
    };
    return roleMap[role] || role || 'Sản phẩm';
};

export default OutfitCard;










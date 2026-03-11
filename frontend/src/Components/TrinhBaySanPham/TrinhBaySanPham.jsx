import React, { useState } from 'react'
import './TrinhBaySanPham.css'
import star_icon from '../Assets/star_icon.png'
import star_dull_icon from '../Assets/star_dull_icon.png'
import { useContext } from 'react';
import { ShopContext } from '../../Context/ShopContext';
import SimpleImage from '../SimpleImage/SimpleImage';

const TrinhBaySanPham = (props) => {
    const { product } = props;
    const { addToCart } = useContext(ShopContext);

    // Hooks must come before any early returns
    const [selectedSize, setSelectedSize] = useState('M');
    const [quantity, setQuantity] = useState(1);

    // Tạo mảng hình ảnh (loại bỏ trùng lặp và kết hợp với hình chính)
    const getProductImages = () => {
        let allImages = [];

        // Thêm hình chính vào đầu danh sách
        if (product.image) {
            allImages.push(product.image);
        }

        // Thêm các hình phụ (nếu có)
        if (product.images && Array.isArray(product.images) && product.images.length > 0) {
            // Lọc bỏ hình trùng lặp và hình trùng với hình chính
            const uniqueImages = product.images.filter((img, index, arr) => {
                // Loại bỏ trùng lặp trong mảng images
                const isUnique = arr.indexOf(img) === index;
                // Loại bỏ hình trùng với hình chính
                const isDifferentFromMain = img !== product.image;
                return isUnique && isDifferentFromMain && img && img.trim() !== '';
            });

            allImages = allImages.concat(uniqueImages);
        }

        // Nếu không có hình nào, tạo fallback
        if (allImages.length === 0) {
            return [product.image || ''];
        }

        return allImages;
    };

    const productImages = getProductImages();
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const mainImage = productImages[selectedImageIndex] || product.image;

    if (!product) return null;

    const decreaseQty = () => setQuantity((q) => Math.max(1, q - 1));
    const increaseQty = () => setQuantity((q) => q + 1);

    // Debug: Log image info
    console.log('🖼️ Product Image Debug:', {
        productId: product.id,
        productName: product.name,
        mainImage: product.image,
        rawImages: product.images,
        rawImagesCount: product.images?.length || 0,
        processedImages: productImages,
        processedImagesCount: productImages.length,
        selectedImageIndex,
        mainImageSrc: mainImage
    });

    const fmt = new Intl.NumberFormat('vi-VN');
    const oldPrice = Number(product.old_price) || 0;
    const newPrice = Number(product.new_price) || 0;
    const saving = Math.max(0, oldPrice - newPrice);

    return (
        <div className="trinh-bay-san-pham">
            <div className="trinh-bay-san-pham-left">
                <div className="trinh-bay-san-pham-img-list">
                    {productImages.map((img, index) => (
                        <SimpleImage
                            key={index}
                            src={img}
                            alt={`${product.name} ${index + 1}`}
                            className={selectedImageIndex === index ? 'active' : ''}
                            onClick={() => setSelectedImageIndex(index)}
                        />
                    ))}
                </div>
                <div className="trinh-bay-san-pham-img">
                    <SimpleImage
                        className="trinh-bay-san-pham-main-img"
                        src={mainImage}
                        alt={product.name}
                    />
                </div>
            </div>
            <div className="trinh-bay-san-pham-right">
                <div className="trinh-bay-san-pham-info-below">
                    <h1 className="ten-san-pham">{product.name}</h1>
                    <div className="trinh-bay-san-pham-right-star">
                        <img src={star_icon} alt="" />
                        <img src={star_icon} alt="" />
                        <img src={star_icon} alt="" />
                        <img src={star_icon} alt="" />
                        <img src={star_dull_icon} alt="" />
                        <p>(122)</p>
                    </div>

                    <div className="price-row">
                        <span className="price-old-line">{fmt.format(oldPrice)} VND</span>
                        <span className="price-new-strong">{fmt.format(newPrice)} VND</span>
                        <span className="badge-free-ship">Miễn Phí Ship</span>
                    </div>
                    <p className="shipping-note">Miễn phí vận chuyển</p>
                    {saving > 0 && (
                        <p className="saving-note">Tiết kiệm đ{fmt.format(saving)}</p>
                    )}

                    <div className="size-selector">
                        <p className="size-label">Chọn size: <span>{selectedSize}</span></p>
                        <div className="size-list">
                            {['S', 'M', 'L', 'XL', '2XL'].map((s) => (
                                <button
                                    type="button"
                                    key={s}
                                    className={`size-btn ${selectedSize === s ? 'active' : ''}`}
                                    onClick={() => setSelectedSize(s)}
                                >{s}</button>
                            ))}
                        </div>
                    </div>
                    <div className="qty">
                        <p className="qty-label">Số lượng</p>
                        <div className="qty-box">
                            <button type="button" className="qty-btn" onClick={decreaseQty}>-</button>
                            <div className="qty-display">{quantity}</div>
                            <button type="button" className="qty-btn" onClick={increaseQty}>+</button>
                        </div>
                    </div>
                    <button onClick={() => addToCart(product.id, selectedSize, quantity)} type="button" className="btn-add-to-cart btn-full-black">Thêm vào giỏ hàng</button>
                    <p className="trinh-bay-san-pham-category"><span>Danh mục:</span> {product.category === "Trẻ em" || product.category === "Trẻ Em" || product.category === "trẻ em" ? "Quần" : product.category}</p>
                    <p className="trinh-bay-san-pham-category"><span>Tags: </span>Hiện đại, Mới nhất</p>
                    {product.stock !== undefined && (
                        <p className="trinh-bay-san-pham-category"><span>Số lượng sản phẩm:</span> {product.stock}</p>
                    )}

                    <div className="product-description">
                        <div className="description-content">
                            <p><strong>Đặc điểm nổi bật</strong></p>
                            <p>CO GIÃN 4 CHIỀU THẤM HÚT TỐT: Vải Pique co giãn thoáng nhẹ dễ chịu. Chất vải hạn chế xù lông</p>
                            <p>THIẾT KẾ TRẺ TRUNG NĂNG ĐỘNG: Thiết kế trẻ trung năng động với phần phối sọc trên cánh tay tạo điểm nhấn nổi bật</p>
                            <p>DÁNG RỘNG THOẢI MÁI: Áo dáng rộng phù hợp với mọi người đặc biệt là những người yêu thích sự thoải mái</p>
                            <p>LƯU Ý KHI GIẶT: Nên lộn trái sản phẩm khi giặt và phơi để bảo vệ hình in và màu sắc áo</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default TrinhBaySanPham

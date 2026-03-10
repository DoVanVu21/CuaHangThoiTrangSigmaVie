import React, { useState } from 'react'
import './ThemSanPham.css'

const ThemSanPham = () => {

    const [image, setImage] = useState(false);
    const [images, setImages] = useState([]);
    const [productDetails, setProductDetails] = useState({
        name: '',
        image: '',
        category: 'Nam',
        phan_loai: '',
        new_price: '',
        old_price: '',
        stock: '',
    })
    const [isNewProduct, setIsNewProduct] = useState(false)
    const [isPopularForWomen, setIsPopularForWomen] = useState(false)

    // Định nghĩa các phân loại theo từng danh mục
    const subCategories = {
        'Nam': [
            'Áo Thun Cổ Tròn',
            'Áo Polo',
            'Áo Thun Tay Dài',
            'Áo Tank Top (Áo Ba Lỗ)',
            'Áo Sơ Mi Tay Ngắn',
            'Áo Sơ Mi Tay Dài',
            'Áo Khoác Jean',
            'Áo Khoác Hoodie',
            'Áo Khoác Thể Thao'
        ],
        'Nữ': [
            'Đầm công sở',
            'Đầm dự tiệc',
            'Đầm body',
            'Chân váy chữ A',
            'Chân váy công sở',
            'Chân váy ngắn',
            'Áo Sơ Mi',
            'Áo Dài',
            'Quần Short Nữ',
            'Quần Dài Nữ',
            'Quần Jeans Nữ'
        ],
        'Quần': [
            'Quần Short Thun',
            'Quần Short Dù',
            'Quần Short Kaki',
            'Quần Short Cargo',
            'Quần Short Active',
            'Quần Tây',
            'Quần Jogger',
            'Quần Kaki',
            'Quần Jeans Slim Fit',
            'Quần Jeans Loose Fit',
            'Quần Jeans Jogger',
            'Quần Jeans Short'
        ]
    }

    // Lấy danh sách phân loại theo category hiện tại
    const getSubCategoriesForCategory = (category) => {
        return subCategories[category] || []
    }

    const imageHandler = (e) => {
        setImage(e.target.files[0]);
    }

    const imagesHandler = (e) => {
        const files = Array.from(e.target.files).slice(0, 6); // Giới hạn tối đa 6 hình

        // Loại bỏ file trùng lặp dựa trên tên, kích thước và nội dung
        const uniqueFiles = [];
        const seenFiles = new Set();

        for (const file of files) {
            // Tạo key duy nhất cho file
            const fileKey = `${file.name}-${file.size}-${file.lastModified}-${file.type}`;

            if (!seenFiles.has(fileKey)) {
                seenFiles.add(fileKey);
                uniqueFiles.push(file);
            }
        }

        console.log(`📁 Selected ${files.length} files, ${uniqueFiles.length} unique files`);

        // Log chi tiết các file được chọn
        uniqueFiles.forEach((file, index) => {
            console.log(`  ${index + 1}. ${file.name} (${Math.round(file.size / 1024)}KB)`);
        });

        setImages(uniqueFiles);
    }

    const changeHandler = (e) => {
        const { name, value } = e.target
        // Nếu đổi category, reset phan_loai và các checkbox
        if (name === 'category') {
            setProductDetails({
                ...productDetails,
                category: value,
                phan_loai: '' // Reset phân loại khi đổi category
            })
            // Reset checkbox "Thịnh Hành Cho Phụ Nữ" nếu không phải Nữ
            if (value !== 'Nữ') {
                setIsPopularForWomen(false)
            }
        } else {
            setProductDetails({ ...productDetails, [name]: value })
        }
    }

    const handleNewProductChange = (e) => {
        setIsNewProduct(e.target.checked)
        // Nếu chọn "Sản Phẩm Mới", reset phân loại chi tiết
        if (e.target.checked) {
            setProductDetails({ ...productDetails, phan_loai: '' })
        }
    }

    const handlePopularForWomenChange = (e) => {
        setIsPopularForWomen(e.target.checked)
        // Nếu chọn "Thịnh Hành Cho Phụ Nữ", reset phân loại chi tiết
        if (e.target.checked) {
            setProductDetails({ ...productDetails, phan_loai: '' })
        }
    }

    const addProduct = async () => {
        // Kiểm tra các trường bắt buộc
        if (!productDetails.name || !productDetails.old_price || !productDetails.new_price) {
            alert('Vui lòng điền đầy đủ thông tin sản phẩm!');
            return;
        }

        // Xác định phan_loai dựa trên các checkbox
        let finalPhanLoai = ''
        if (isNewProduct) {
            finalPhanLoai = 'Bộ Sưu Tập mới'
        } else if (isPopularForWomen && productDetails.category === 'Nữ') {
            finalPhanLoai = 'Thịnh Hành Cho Phụ Nữ'
        } else if (!productDetails.phan_loai) {
            alert('Vui lòng chọn phân loại chi tiết cho sản phẩm hoặc đánh dấu "Sản Phẩm Mới"!');
            return;
        } else {
            finalPhanLoai = productDetails.phan_loai
        }

        if (!image) {
            alert('Vui lòng chọn hình ảnh chính sản phẩm!');
            return;
        }

        // Log productDetails trước khi upload
        console.log(productDetails);

        try {
            // Bước 1: Upload hình ảnh chính
            let formData = new FormData();
            formData.append('sanpham', image);

            const uploadResponse = await fetch('http://localhost:4000/upload', {
                method: 'POST',
                body: formData,
            });

            const uploadData = await uploadResponse.json();

            if (uploadData.success !== 1) {
                alert('Upload hình ảnh chính thất bại!');
                return;
            }

            // Bước 2: Upload nhiều hình ảnh (nếu có)
            let imageUrls = [];
            if (images && images.length > 0) {
                console.log(`📤 Uploading ${images.length} additional images...`);

                let multipleFormData = new FormData();
                images.forEach((img, index) => {
                    console.log(`  Adding file ${index + 1}: ${img.name} (${Math.round(img.size / 1024)}KB)`);
                    multipleFormData.append('sanpham', img);
                });

                const multipleUploadResponse = await fetch('http://localhost:4000/upload-multiple', {
                    method: 'POST',
                    body: multipleFormData,
                });

                const multipleUploadData = await multipleUploadResponse.json();
                console.log('📥 Upload response:', multipleUploadData);

                if (multipleUploadData.success === 1) {
                    imageUrls = multipleUploadData.image_urls;
                    console.log(`✅ Successfully uploaded ${imageUrls.length} images`);

                    // Loại bỏ URL trùng lặp (phòng trường hợp backend tạo trùng)
                    imageUrls = [...new Set(imageUrls)];
                    console.log(`🔧 After deduplication: ${imageUrls.length} unique URLs`);
                } else {
                    console.warn('❌ Upload multiple images failed:', multipleUploadData.message);
                    alert('Upload hình ảnh phụ thất bại: ' + (multipleUploadData.message || 'Lỗi không xác định'));
                }
            }

            // Bước 3: Lưu sản phẩm vào database
            const productData = {
                name: productDetails.name,
                image: uploadData.image_url,
                images: imageUrls,
                category: productDetails.category,
                phan_loai: finalPhanLoai,
                new_price: String(productDetails.new_price),
                old_price: String(productDetails.old_price),
                stock: productDetails.stock ? Number(productDetails.stock) : 0,
            };

            // Log productData sau khi có image URL
            console.log(productData);

            const saveResponse = await fetch('http://localhost:4000/add-sanpham', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(productData),
            });

            const saveData = await saveResponse.json();

            if (saveData.success) {
                alert('Thêm sản phẩm thành công!');
                // Reset form
                setProductDetails({
                    name: '',
                    image: '',
                    category: 'Nam',
                    phan_loai: '',
                    new_price: '',
                    old_price: '',
                    stock: '',
                });
                setIsNewProduct(false);
                setIsPopularForWomen(false);
                setImage(false);
                setImages([]);
            } else {
                alert('Lưu sản phẩm thất bại: ' + (saveData.message || 'Lỗi không xác định'));
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Lỗi kết nối đến server! Vui lòng kiểm tra backend có đang chạy không.');
        }
    }

    return (
        <div className='them-san-pham'>
            <div className='them-san-pham-itemfield'>
                <p>Tên sản phẩm:</p>
                <input value={productDetails.name} onChange={changeHandler} type="text" name='name' placeholder='Nhập tên sản phẩm' />
            </div>
            <div className='them-san-pham-price'>
                <div className='them-san-pham-itemfield'>
                    <p>Giá Gốc:</p>
                    <input value={productDetails.old_price} onChange={changeHandler} type="number" name='old_price' placeholder='Nhập giá sản phẩm' />
                </div>
                <div className='them-san-pham-itemfield'>
                    <p>Giá Khuyến Mãi:</p>
                    <input value={productDetails.new_price} onChange={changeHandler} type="number" name='new_price' placeholder='Nhập giá sản phẩm' />
                </div>
                <div className='them-san-pham-itemfield'>
                    <p>Số lượng sản phẩm:</p>
                    <input value={productDetails.stock} onChange={changeHandler} type="number" name='stock' placeholder='Nhập số lượng' min="0" />
                </div>
            </div>
            <div className='them-san-pham-category-row'>
                <div className='them-san-pham-itemfield'>
                    <p>Danh Mục Sản Phẩm:</p>
                    <select value={productDetails.category} onChange={changeHandler} name="category" className='them-san-pham-selector'>
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                        <option value="Quần">Quần</option>
                    </select>
                </div>
                <div className='them-san-pham-itemfield'>
                    <p>Phân loại chi tiết:</p>
                    <select
                        value={productDetails.phan_loai}
                        onChange={changeHandler}
                        name="phan_loai"
                        className='them-san-pham-selector'
                        disabled={isNewProduct || (isPopularForWomen && productDetails.category === 'Nữ')}
                    >
                        <option value="">-- Chọn phân loại --</option>
                        {getSubCategoriesForCategory(productDetails.category).map((subCat) => (
                            <option key={subCat} value={subCat}>
                                {subCat}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            <div className='them-san-pham-itemfield'>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input
                        type="checkbox"
                        id="isNewProduct"
                        checked={isNewProduct}
                        onChange={handleNewProductChange}
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                    <label htmlFor="isNewProduct" style={{ cursor: 'pointer', fontSize: '16px' }}>
                        Sản Phẩm Mới
                    </label>
                </div>
            </div>
            {productDetails.category === 'Nữ' && (
                <div className='them-san-pham-itemfield'>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <input
                            type="checkbox"
                            id="isPopularForWomen"
                            checked={isPopularForWomen}
                            onChange={handlePopularForWomenChange}
                            disabled={isNewProduct}
                            style={{ width: '18px', height: '18px', cursor: isNewProduct ? 'not-allowed' : 'pointer' }}
                        />
                        <label
                            htmlFor="isPopularForWomen"
                            style={{
                                cursor: isNewProduct ? 'not-allowed' : 'pointer',
                                fontSize: '16px',
                                opacity: isNewProduct ? 0.5 : 1
                            }}
                        >
                            Thịnh Hành Cho Phụ Nữ
                        </label>
                    </div>
                </div>
            )}
            <div className='them-san-pham-itemfield'>
                <p>Hình ảnh của sản phẩm:</p>
                <label htmlFor="file-input">
                    {image ? (
                        <img src={URL.createObjectURL(image)} className='them-sann-pham-thumbnail-img ' alt="" />
                    ) : (
                        <div className='them-sann-pham-thumbnail-img' style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', fontSize: '14px', textAlign: 'center' }}>
                            Chọn hình ảnh
                        </div>
                    )}
                </label>
                <input onChange={imageHandler} type="file" id="file-input" name="image" accept="image/*" hidden />
            </div>
            <div className='them-san-pham-itemfield'>
                <p>Những hình ảnh khác của sản phẩm:</p>
                <label htmlFor="files-input" className='them-san-pham-multiple-upload'>
                    <div className='them-san-pham-multiple-preview'>
                        {images.length > 0 ? (
                            images.map((img, index) => (
                                <img
                                    key={index}
                                    src={URL.createObjectURL(img)}
                                    alt={`Preview ${index + 1}`}
                                    className='them-san-pham-preview-img'
                                />
                            ))
                        ) : (
                            <div className='them-san-pham-upload-placeholder' style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                                <span>Hình ảnh</span>
                            </div>
                        )}
                    </div>
                </label>
                <input
                    onChange={imagesHandler}
                    type="file"
                    id="files-input"
                    name="images"
                    accept="image/*"
                    multiple
                    hidden
                />
                {images.length > 0 && (
                    <button
                        type="button"
                        onClick={() => setImages([])}
                        className='them-san-pham-clear-images'
                    >
                        Xóa tất cả ({images.length})
                    </button>
                )}
            </div>
            <button onClick={addProduct} className='them-san-pham-button'>Thêm Sản Phẩm</button>
        </div>
    )
}

export default ThemSanPham
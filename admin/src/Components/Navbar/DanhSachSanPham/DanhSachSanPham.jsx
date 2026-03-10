import React, { useState, useEffect } from 'react'
import './DanhSachSanPham.css'

const DanhSachSanPham = () => {

    const [allProducts, setAllProducts] = useState([]);
    const [filteredProducts, setFilteredProducts] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('Tất cả');
    const [searchTerm, setSearchTerm] = useState('');
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [editForm, setEditForm] = useState({
        name: '',
        category: '',
        phan_loai: '',
        new_price: '',
        old_price: '',
        available: true,
        stock: ''
    });
    const [newMainImage, setNewMainImage] = useState(null);
    const [newImages, setNewImages] = useState([]);
    const [isUpdatingImages, setIsUpdatingImages] = useState(false);

    const fetchAllProducts = async () => {
        try {
            const response = await fetch('http://localhost:4000/all-sanpham');
            const data = await response.json();
            if (data.success) {
                setAllProducts(data.data || []);
                setFilteredProducts(data.data || []);
            }
        } catch (error) {
            console.error('Error fetching products:', error);
        }
    }

    useEffect(() => {
        fetchAllProducts();
    }, [])

    // Lọc sản phẩm theo danh mục và tìm kiếm
    useEffect(() => {
        let filtered = allProducts;

        // Lọc theo category
        if (selectedCategory === 'Quần') {
            // Lọc sản phẩm có category là "Quần" và phan_loai chứa "quần"
            filtered = filtered.filter(product =>
                product.category === 'Quần' ||
                (product.phan_loai && product.phan_loai.toLowerCase().includes('quần'))
            );
        } else if (selectedCategory !== 'Tất cả') {
            filtered = filtered.filter(product => product.category === selectedCategory);
        }

        // Lọc theo search term
        if (searchTerm.trim() !== '') {
            const searchLower = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(product =>
                product.name.toLowerCase().includes(searchLower) ||
                (product.phan_loai && product.phan_loai.toLowerCase().includes(searchLower)) ||
                (product.category && product.category.toLowerCase().includes(searchLower))
            );
        }

        setFilteredProducts(filtered);
    }, [allProducts, selectedCategory, searchTerm])

    const handleCategoryFilter = (category) => {
        setSelectedCategory(category);
    }

    const deleteProduct = async (id) => {
        if (!window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
            return;
        }
        try {
            await fetch('http://localhost:4000/delete-sanpham', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id }),
            });
            await fetchAllProducts();
            alert('Xóa sản phẩm thành công!');
        } catch (error) {
            console.error('Error deleting product:', error);
            alert('Lỗi khi xóa sản phẩm');
        }
    }

    const openEditModal = (product) => {
        setEditingProduct(product);
        setEditForm({
            name: product.name || '',
            category: product.category || '',
            phan_loai: product.phan_loai || '',
            new_price: product.new_price || '',
            old_price: product.old_price || '',
            available: product.available !== undefined ? product.available : true,
            stock: product.stock !== undefined ? product.stock : ''
        });
        setShowEditModal(true);
    }

    const closeEditModal = () => {
        setShowEditModal(false);
        setEditingProduct(null);
        setEditForm({
            name: '',
            category: '',
            phan_loai: '',
            new_price: '',
            old_price: '',
            available: true,
            stock: ''
        });
        setNewMainImage(null);
        setNewImages([]);
        setIsUpdatingImages(false);
    }

    const handleMainImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setNewMainImage(file);
        }
    };

    const handleMultipleImagesChange = (e) => {
        const files = Array.from(e.target.files).slice(0, 6);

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

        console.log(`📁 Edit: Selected ${files.length} files, ${uniqueFiles.length} unique files`);

        // Log chi tiết các file được chọn
        uniqueFiles.forEach((file, index) => {
            console.log(`  ${index + 1}. ${file.name} (${Math.round(file.size / 1024)}KB)`);
        });

        setNewImages(uniqueFiles);
    };

    const handleUpdateProduct = async () => {
        if (!editForm.name || !editForm.new_price || !editForm.old_price) {
            alert('Vui lòng điền đầy đủ thông tin!');
            return;
        }

        setIsUpdatingImages(true);

        try {
            let updatedData = { ...editForm };

            // Upload hình ảnh chính mới (nếu có)
            if (newMainImage) {
                const mainImageFormData = new FormData();
                mainImageFormData.append('sanpham', newMainImage);

                const mainImageResponse = await fetch('http://localhost:4000/upload', {
                    method: 'POST',
                    body: mainImageFormData,
                });

                const mainImageData = await mainImageResponse.json();
                if (mainImageData.success === 1) {
                    updatedData.image = mainImageData.image_url;
                } else {
                    alert('Upload hình ảnh chính thất bại!');
                    setIsUpdatingImages(false);
                    return;
                }
            }

            // Upload nhiều hình ảnh mới (nếu có)
            if (newImages.length > 0) {
                console.log(`📤 Updating with ${newImages.length} new images...`);

                const multipleFormData = new FormData();
                newImages.forEach((img, index) => {
                    console.log(`  Adding file ${index + 1}: ${img.name} (${Math.round(img.size / 1024)}KB)`);
                    multipleFormData.append('sanpham', img);
                });

                const multipleResponse = await fetch('http://localhost:4000/upload-multiple', {
                    method: 'POST',
                    body: multipleFormData,
                });

                const multipleData = await multipleResponse.json();
                console.log('📥 Update upload response:', multipleData);

                if (multipleData.success === 1) {
                    // Loại bỏ URL trùng lặp
                    const uniqueUrls = [...new Set(multipleData.image_urls)];
                    updatedData.images = uniqueUrls;
                    console.log(`✅ Successfully uploaded ${uniqueUrls.length} unique images`);
                } else {
                    console.warn('❌ Upload multiple images failed:', multipleData.message);
                    alert('Upload hình ảnh phụ thất bại: ' + (multipleData.message || 'Lỗi không xác định'));
                }
            }

            // Cập nhật sản phẩm
            // Đảm bảo stock là số nếu có giá trị
            if (updatedData.stock !== undefined && updatedData.stock !== '') {
                updatedData.stock = Number(updatedData.stock);
            }

            const response = await fetch(`http://localhost:4000/update-sanpham/${editingProduct.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updatedData),
            });

            const data = await response.json();
            if (data.success) {
                alert('Cập nhật sản phẩm thành công!');
                closeEditModal();
                await fetchAllProducts();
            } else {
                alert(data.message || 'Cập nhật thất bại');
            }
        } catch (error) {
            console.error('Error updating product:', error);
            alert('Lỗi khi cập nhật sản phẩm');
        } finally {
            setIsUpdatingImages(false);
        }
    }

    return (
        <div className='danh-sach-san-pham'>
            <div className='danh-sach-header'>
                <h1>Tất Cả Sản Phẩm Của Cửa Hàng</h1>
                <div className='search-and-filter-container'>
                    <div className='search-container'>
                        <input
                            type='text'
                            placeholder='Tìm kiếm sản phẩm...'
                            className='search-input'
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                className='clear-search-btn'
                                onClick={() => setSearchTerm('')}
                                title='Xóa tìm kiếm'
                            >
                                ✕
                            </button>
                        )}
                    </div>
                    <div className='category-filter'>
                        <span className='filter-label'>Lọc theo danh mục:</span>
                        <div className='filter-buttons'>
                            {['Tất cả', 'Nam', 'Nữ', 'Quần'].map(category => (
                                <button
                                    key={category}
                                    className={`filter-btn ${selectedCategory === category ? 'active' : ''}`}
                                    onClick={() => handleCategoryFilter(category)}
                                >
                                    {category}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            <div className='danh-sach-san-pham-format-main'>
                <p>Sản Phẩm</p>
                <p>Tên sản phẩm</p>
                <p>Giá Gốc</p>
                <p>Giá Khuyến Mãi</p>
                <p>Danh Mục</p>
                <p>Thao Tác</p>
            </div>
            <div className='danh-sach-san-pham-allproducts'>
                <div className='product-count-info'>
                    <span>Hiển thị {filteredProducts.length} / {allProducts.length} sản phẩm</span>
                </div>
                {filteredProducts.map((product, index) => (
                    <React.Fragment key={index}>
                        <div className='danh-sach-san-pham-format-main danh-sach-san-pham-format'>
                            <img src={product.image} alt={product.name} className='danh-sach-san-pham-product-icon' />
                            <p>{product.name}</p>
                            <p>{product.old_price}VND</p>
                            <p>{product.new_price}VND</p>
                            <p>{product.category}</p>
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                <button
                                    onClick={() => openEditModal(product)}
                                    style={{
                                        padding: '6px 12px',
                                        background: '#667eea',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '13px'
                                    }}
                                >
                                    Sửa
                                </button>
                                <button
                                    onClick={() => { deleteProduct(product.id) }}
                                    className='danh-sach-san-pham-delete-icon'
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: '#ff4444', padding: '4px 8px' }}
                                >
                                    X
                                </button>
                            </div>
                        </div>
                    </React.Fragment>
                ))}
            </div>

            {showEditModal && (
                <div className='edit-product-modal' onClick={(e) => e.target.className === 'edit-product-modal' && closeEditModal()}>
                    <div className='edit-product-content'>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2>Sửa Sản Phẩm</h2>
                            <button onClick={closeEditModal} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer' }}>×</button>
                        </div>
                        <div className='edit-form-group'>
                            <label>Tên sản phẩm:</label>
                            <input
                                type="text"
                                value={editForm.name}
                                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                placeholder="Nhập tên sản phẩm"
                            />
                        </div>
                        <div className='edit-form-group'>
                            <label>Danh mục:</label>
                            <select
                                value={editForm.category}
                                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                            >
                                <option value="Nam">Nam</option>
                                <option value="Nữ">Nữ</option>
                                <option value="Quần">Quần</option>
                            </select>
                        </div>
                        <div className='edit-form-group'>
                            <label>Phân loại:</label>
                            <input
                                type="text"
                                value={editForm.phan_loai}
                                onChange={(e) => setEditForm({ ...editForm, phan_loai: e.target.value })}
                                placeholder="Ví dụ: Áo thun, Quần jean..."
                            />
                        </div>
                        <div className='edit-form-group'>
                            <label>Giá gốc (₫):</label>
                            <input
                                type="number"
                                value={editForm.old_price}
                                onChange={(e) => setEditForm({ ...editForm, old_price: e.target.value })}
                                placeholder="Nhập giá gốc"
                            />
                        </div>
                        <div className='edit-form-group'>
                            <label>Giá khuyến mãi (₫):</label>
                            <input
                                type="number"
                                value={editForm.new_price}
                                onChange={(e) => setEditForm({ ...editForm, new_price: e.target.value })}
                                placeholder="Nhập giá khuyến mãi"
                            />
                        </div>
                        <div className='edit-form-group'>
                            <label>Số lượng sản phẩm:</label>
                            <input
                                type="number"
                                value={editForm.stock}
                                onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                                placeholder="Nhập số lượng"
                                min="0"
                            />
                        </div>
                        <div className='edit-form-group'>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={editForm.available}
                                    onChange={(e) => setEditForm({ ...editForm, available: e.target.checked })}
                                />
                                {' '}Sản phẩm có sẵn
                            </label>
                        </div>

                        {/* Hình ảnh chính hiện tại */}
                        <div className='edit-form-group'>
                            <label>Hình ảnh chính hiện tại:</label>
                            <div className='current-image-preview'>
                                <img
                                    src={editingProduct?.image}
                                    alt="Current main"
                                    style={{
                                        width: '120px',
                                        height: '150px',
                                        objectFit: 'cover',
                                        borderRadius: '8px',
                                        border: '2px solid #e0e0e0'
                                    }}
                                />
                            </div>
                        </div>

                        {/* Upload hình ảnh chính mới */}
                        <div className='edit-form-group'>
                            <label>Thay đổi hình ảnh chính:</label>
                            <label htmlFor="edit-main-image" className='image-upload-label'>
                                {newMainImage ? (
                                    <img
                                        src={URL.createObjectURL(newMainImage)}
                                        alt="Upload main"
                                        style={{
                                            width: '120px',
                                            height: '150px',
                                            objectFit: 'cover',
                                            borderRadius: '8px',
                                            border: '2px dashed #c9c9c9',
                                            cursor: 'pointer',
                                            background: '#fafafa'
                                        }}
                                    />
                                ) : (
                                    <div style={{
                                        width: '120px',
                                        height: '150px',
                                        borderRadius: '8px',
                                        border: '2px dashed #c9c9c9',
                                        cursor: 'pointer',
                                        background: '#fafafa',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: '#999',
                                        fontSize: '14px',
                                        textAlign: 'center',
                                        padding: '10px'
                                    }}>
                                        Chọn hình ảnh chính
                                    </div>
                                )}
                            </label>
                            <input
                                type="file"
                                id="edit-main-image"
                                accept="image/*"
                                onChange={handleMainImageChange}
                                style={{ display: 'none' }}
                            />
                            {newMainImage && (
                                <button
                                    type="button"
                                    onClick={() => setNewMainImage(null)}
                                    style={{
                                        marginTop: '8px',
                                        padding: '4px 8px',
                                        background: '#dc3545',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '12px'
                                    }}
                                >
                                    Xóa hình mới
                                </button>
                            )}
                        </div>

                        {/* Hình ảnh phụ hiện tại */}
                        {editingProduct?.images && editingProduct.images.length > 0 && (
                            <div className='edit-form-group'>
                                <label>Hình ảnh phụ hiện tại:</label>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                                    {editingProduct.images.map((img, index) => (
                                        <img
                                            key={index}
                                            src={img}
                                            alt={`Current ${index + 1}`}
                                            style={{
                                                width: '80px',
                                                height: '100px',
                                                objectFit: 'cover',
                                                borderRadius: '6px',
                                                border: '1px solid #e0e0e0'
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Upload hình ảnh phụ mới */}
                        <div className='edit-form-group'>
                            <label>Thay đổi hình ảnh phụ (tối đa 6 hình):</label>
                            <label htmlFor="edit-multiple-images" className='multiple-images-upload'>
                                <div style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '8px',
                                    padding: '16px',
                                    border: '2px dashed #c9c9c9',
                                    borderRadius: '8px',
                                    background: '#fafafa',
                                    minHeight: '120px',
                                    alignItems: 'center',
                                    justifyContent: newImages.length > 0 ? 'flex-start' : 'center',
                                    cursor: 'pointer'
                                }}>
                                    {newImages.length > 0 ? (
                                        newImages.map((img, index) => (
                                            <img
                                                key={index}
                                                src={URL.createObjectURL(img)}
                                                alt={`New ${index + 1}`}
                                                style={{
                                                    width: '80px',
                                                    height: '100px',
                                                    objectFit: 'cover',
                                                    borderRadius: '6px',
                                                    border: '2px solid #e0e0e0'
                                                }}
                                            />
                                        ))
                                    ) : (
                                        <div style={{ textAlign: 'center', color: '#999', padding: '20px' }}>
                                            <div style={{ fontSize: '14px' }}>Chọn hình ảnh phụ</div>
                                        </div>
                                    )}
                                </div>
                            </label>
                            <input
                                type="file"
                                id="edit-multiple-images"
                                accept="image/*"
                                multiple
                                onChange={handleMultipleImagesChange}
                                style={{ display: 'none' }}
                            />
                            {newImages.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setNewImages([])}
                                    style={{
                                        marginTop: '8px',
                                        padding: '4px 8px',
                                        background: '#dc3545',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '12px'
                                    }}
                                >
                                    Xóa tất cả hình mới ({newImages.length})
                                </button>
                            )}
                        </div>
                        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                            <button
                                onClick={handleUpdateProduct}
                                disabled={isUpdatingImages}
                                style={{
                                    padding: '10px 20px',
                                    background: isUpdatingImages ? '#999' : '#667eea',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: isUpdatingImages ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500'
                                }}
                            >
                                {isUpdatingImages ? 'Đang cập nhật...' : 'Lưu thay đổi'}
                            </button>
                            <button
                                onClick={closeEditModal}
                                style={{
                                    padding: '10px 20px',
                                    background: '#6c757d',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '14px'
                                }}
                            >
                                Hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default DanhSachSanPham
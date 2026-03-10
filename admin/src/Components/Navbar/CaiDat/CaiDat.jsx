import React, { useState, useEffect } from 'react'
import './CaiDat.css'

const CaiDat = () => {
    const [activeTab, setActiveTab] = useState('store-info')
    const [loading, setLoading] = useState(false)

    // Thông tin cửa hàng
    const [storeInfo, setStoreInfo] = useState({
        storeName: 'Sigma Vie',
        logo: '',
        address: '',
        phone: '',
        email: '',
        description: '',
        facebook: '',
        instagram: '',
        zalo: ''
    })

    // Danh mục sản phẩm
    const [categories, setCategories] = useState([])
    const [newCategory, setNewCategory] = useState('')

    // Cấu hình vận chuyển
    const [shippingConfig, setShippingConfig] = useState({
        defaultFee: 30000,
        freeShippingThreshold: 500000,
        estimatedDays: 3
    })

    // Khuyến mãi
    const [promotions, setPromotions] = useState([])
    const [showPromotionForm, setShowPromotionForm] = useState(false)
    const [editingPromotion, setEditingPromotion] = useState(null)
    const [promotionForm, setPromotionForm] = useState({
        title: '',
        description: '',
        image: '',
        discountType: 'percentage', // 'percentage' or 'fixed'
        discountValue: 0,
        minPurchase: 0,
        startDate: '',
        endDate: '',
        isActive: true
    })
    const [promotionImageFile, setPromotionImageFile] = useState(null)

    // Tài khoản admin
    const [adminAccounts, setAdminAccounts] = useState([])
    const [showAddAdmin, setShowAddAdmin] = useState(false)
    const [newAdmin, setNewAdmin] = useState({
        username: '',
        email: '',
        password: ''
    })

    // Thông tin ngân hàng
    const [bankInfo, setBankInfo] = useState({
        accountNo: '1234567890',
        accountName: 'CÔNG TY TNHH THƯƠNG MẠI ĐIỆN TỬ',
        bankName: 'Vietcombank',
        bankCode: 'VCB',
        qrCodeImage: ''
    })
    const [qrCodeFile, setQrCodeFile] = useState(null)

    useEffect(() => {
        fetchStoreInfo()
        fetchCategories()
        fetchShippingConfig()
        fetchPromotions()
        fetchBankInfo()
    }, [])

    const fetchStoreInfo = async () => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch('http://localhost:4000/admin/settings/store', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            if (response.ok) {
                const data = await response.json()
                if (data.success && data.data) {
                    setStoreInfo(data.data)
                }
            }
        } catch (error) {
            console.error('Error fetching store info:', error)
        }
    }

    const fetchCategories = async () => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch('http://localhost:4000/admin/settings/categories', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            if (response.ok) {
                const data = await response.json()
                if (data.success && data.data) {
                    setCategories(data.data)
                }
            }
        } catch (error) {
            console.error('Error fetching categories:', error)
            // Fallback: lấy từ sản phẩm hiện có
            fetchCategoriesFromProducts()
        }
    }

    const fetchCategoriesFromProducts = async () => {
        try {
            const response = await fetch('http://localhost:4000/all-sanpham')
            const data = await response.json()
            if (data.success && data.data) {
                const uniqueCategories = [...new Set(data.data.map(p => p.category).filter(Boolean))]
                setCategories(uniqueCategories.map(cat => ({ name: cat, order: 0 })))
            }
        } catch (error) {
            console.error('Error fetching categories from products:', error)
        }
    }

    const fetchShippingConfig = async () => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch('http://localhost:4000/admin/settings/shipping', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            if (response.ok) {
                const data = await response.json()
                if (data.success && data.data) {
                    setShippingConfig(data.data)
                }
            }
        } catch (error) {
            console.error('Error fetching shipping config:', error)
        }
    }

    const fetchPromotions = async () => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch('http://localhost:4000/admin/settings/promotions', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            if (response.ok) {
                const data = await response.json()
                if (data.success && data.data) {
                    setPromotions(data.data)
                }
            }
        } catch (error) {
            console.error('Error fetching promotions:', error)
        }
    }

    const fetchBankInfo = async () => {
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch('http://localhost:4000/admin/settings/bank-info', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            if (response.ok) {
                const data = await response.json()
                if (data.success && data.data) {
                    setBankInfo(data.data)
                }
            }
        } catch (error) {
            console.error('Error fetching bank info:', error)
        }
    }

    const handleSaveBankInfo = async () => {
        setLoading(true)
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            if (!token) {
                alert('Vui lòng đăng nhập lại')
                return
            }

            // Upload QR code nếu có
            if (qrCodeFile) {
                const formData = new FormData()
                formData.append('qrCode', qrCodeFile)

                const uploadResponse = await fetch('http://localhost:4000/admin/settings/bank-info/upload-qr', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    },
                    body: formData
                })

                const uploadData = await uploadResponse.json()
                if (uploadData.success) {
                    bankInfo.qrCodeImage = uploadData.data.url
                } else {
                    alert('Upload QR code thất bại')
                    setLoading(false)
                    return
                }
            }

            const response = await fetch('http://localhost:4000/admin/settings/bank-info', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(bankInfo)
            })

            const data = await response.json()
            if (data.success) {
                alert('Cập nhật thông tin ngân hàng thành công!')
                setQrCodeFile(null)
                fetchBankInfo()
            } else {
                alert(data.message || 'Cập nhật thất bại')
            }
        } catch (error) {
            console.error('Error saving bank info:', error)
            alert('Lỗi khi cập nhật thông tin ngân hàng')
        } finally {
            setLoading(false)
        }
    }

    const handleSaveStoreInfo = async () => {
        setLoading(true)
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            if (!token) {
                alert('Vui lòng đăng nhập lại')
                return
            }

            const response = await fetch('http://localhost:4000/admin/settings/store', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(storeInfo)
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: 'Lỗi không xác định' }))
                throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
            }

            const data = await response.json()
            if (data.success) {
                alert('Cập nhật thông tin cửa hàng thành công!')
            } else {
                alert(data.message || 'Cập nhật thất bại')
            }
        } catch (error) {
            console.error('Error saving store info:', error)
            const errorMessage = error.message || 'Lỗi không xác định'
            console.error('Full error:', error)
            alert(`Lỗi khi cập nhật thông tin cửa hàng: ${errorMessage}\n\nVui lòng kiểm tra:\n1. Backend server đã được restart chưa?\n2. Kiểm tra console để xem lỗi chi tiết`)
        } finally {
            setLoading(false)
        }
    }

    const handleAddCategory = async () => {
        if (!newCategory.trim()) {
            alert('Vui lòng nhập tên danh mục')
            return
        }
        setLoading(true)
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch('http://localhost:4000/admin/settings/categories', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name: newCategory.trim() })
            })
            const data = await response.json()
            if (data.success) {
                setNewCategory('')
                fetchCategories()
                alert('Thêm danh mục thành công!')
            } else {
                alert(data.message || 'Thêm danh mục thất bại')
            }
        } catch (error) {
            console.error('Error adding category:', error)
            alert('Lỗi khi thêm danh mục')
        } finally {
            setLoading(false)
        }
    }

    const handleDeleteCategory = async (categoryName) => {
        if (!window.confirm(`Bạn có chắc chắn muốn xóa danh mục "${categoryName}"?`)) {
            return
        }
        setLoading(true)
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch(`http://localhost:4000/admin/settings/categories/${encodeURIComponent(categoryName)}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            const data = await response.json()
            if (data.success) {
                fetchCategories()
                alert('Xóa danh mục thành công!')
            } else {
                alert(data.message || 'Xóa danh mục thất bại')
            }
        } catch (error) {
            console.error('Error deleting category:', error)
            alert('Lỗi khi xóa danh mục')
        } finally {
            setLoading(false)
        }
    }

    const handleSaveShippingConfig = async () => {
        setLoading(true)
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch('http://localhost:4000/admin/settings/shipping', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(shippingConfig)
            })
            const data = await response.json()
            if (data.success) {
                alert('Cập nhật cấu hình vận chuyển thành công!')
            } else {
                alert(data.message || 'Cập nhật thất bại')
            }
        } catch (error) {
            console.error('Error saving shipping config:', error)
            alert('Lỗi khi cập nhật cấu hình vận chuyển')
        } finally {
            setLoading(false)
        }
    }

    const handleOpenPromotionForm = (promotion = null) => {
        if (promotion) {
            setEditingPromotion(promotion._id || promotion.id)
            setPromotionForm({
                title: promotion.title || '',
                description: promotion.description || '',
                image: promotion.image || '',
                discountType: promotion.discountType || 'percentage',
                discountValue: promotion.discountValue || 0,
                minPurchase: promotion.minPurchase || 0,
                startDate: promotion.startDate ? new Date(promotion.startDate).toISOString().split('T')[0] : '',
                endDate: promotion.endDate ? new Date(promotion.endDate).toISOString().split('T')[0] : '',
                isActive: promotion.isActive !== undefined ? promotion.isActive : true
            })
        } else {
            setEditingPromotion(null)
            setPromotionForm({
                title: '',
                description: '',
                image: '',
                discountType: 'percentage',
                discountValue: 0,
                minPurchase: 0,
                startDate: '',
                endDate: '',
                isActive: true
            })
        }
        setPromotionImageFile(null)
        setShowPromotionForm(true)
    }

    const handleClosePromotionForm = () => {
        setShowPromotionForm(false)
        setEditingPromotion(null)
        setPromotionForm({
            title: '',
            description: '',
            image: '',
            discountType: 'percentage',
            discountValue: 0,
            minPurchase: 0,
            startDate: '',
            endDate: '',
            isActive: true
        })
        setPromotionImageFile(null)
    }

    const handleSavePromotion = async () => {
        if (!promotionForm.title.trim()) {
            alert('Vui lòng nhập tiêu đề khuyến mãi')
            return
        }
        if (!promotionForm.startDate || !promotionForm.endDate) {
            alert('Vui lòng chọn ngày bắt đầu và kết thúc')
            return
        }
        if (new Date(promotionForm.endDate) < new Date(promotionForm.startDate)) {
            alert('Ngày kết thúc phải sau ngày bắt đầu')
            return
        }

        setLoading(true)
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')

            if (!token) {
                alert('Vui lòng đăng nhập lại')
                setLoading(false)
                return
            }

            // Upload image nếu có file mới
            let imageUrl = promotionForm.image

            // Nếu có file mới được chọn, upload lên server
            if (promotionImageFile) {
                try {
                    const formData = new FormData()
                    formData.append('promotionImage', promotionImageFile)

                    const uploadResponse = await fetch('http://localhost:4000/admin/settings/promotions/upload-image', {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${token}`
                        },
                        body: formData
                    })

                    if (!uploadResponse.ok) {
                        throw new Error(`HTTP error! status: ${uploadResponse.status}`)
                    }

                    const uploadData = await uploadResponse.json()
                    if (uploadData.success) {
                        imageUrl = uploadData.data.url
                    } else {
                        alert('Upload hình ảnh thất bại: ' + (uploadData.message || 'Lỗi không xác định'))
                        setLoading(false)
                        return
                    }
                } catch (uploadError) {
                    console.error('Error uploading image:', uploadError)
                    alert('Lỗi khi upload hình ảnh: ' + uploadError.message)
                    setLoading(false)
                    return
                }
            } else if (promotionForm.image && promotionForm.image.startsWith('data:')) {
                // Nếu là base64 (preview) nhưng không có file mới, giữ nguyên URL cũ hoặc bỏ qua
                // Chỉ lưu URL từ server, không lưu base64
                if (editingPromotion) {
                    // Khi edit, nếu không upload file mới, giữ nguyên image cũ
                    const existingPromo = promotions.find(p => (p._id || p.id) === editingPromotion)
                    if (existingPromo && existingPromo.image) {
                        imageUrl = existingPromo.image
                    } else {
                        imageUrl = '' // Không có image cũ, bỏ trống
                    }
                } else {
                    // Khi tạo mới, nếu chỉ có preview base64 mà không upload, bỏ trống
                    imageUrl = ''
                }
            }

            const url = editingPromotion
                ? `http://localhost:4000/admin/settings/promotions/${editingPromotion}`
                : 'http://localhost:4000/admin/settings/promotions'
            const method = editingPromotion ? 'PUT' : 'POST'

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...promotionForm,
                    image: imageUrl
                })
            })

            if (!response.ok) {
                const errorText = await response.text()
                let errorData
                try {
                    errorData = JSON.parse(errorText)
                } catch {
                    errorData = { message: `HTTP error! status: ${response.status}` }
                }
                throw new Error(errorData.message || `HTTP error! status: ${response.status}`)
            }

            const data = await response.json()
            if (data.success) {
                alert(editingPromotion ? 'Cập nhật khuyến mãi thành công!' : 'Thêm khuyến mãi thành công!')
                handleClosePromotionForm()
                fetchPromotions()
            } else {
                alert(data.message || 'Thất bại')
            }
        } catch (error) {
            console.error('Error saving promotion:', error)
            alert('Lỗi khi lưu khuyến mãi: ' + (error.message || 'Lỗi không xác định'))
        } finally {
            setLoading(false)
        }
    }

    const handleDeletePromotion = async (promotionId) => {
        if (!window.confirm('Bạn có chắc chắn muốn xóa khuyến mãi này?')) {
            return
        }
        setLoading(true)
        try {
            const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
            const response = await fetch(`http://localhost:4000/admin/settings/promotions/${promotionId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            const data = await response.json()
            if (data.success) {
                alert('Xóa khuyến mãi thành công!')
                fetchPromotions()
            } else {
                alert(data.message || 'Xóa thất bại')
            }
        } catch (error) {
            console.error('Error deleting promotion:', error)
            alert('Lỗi khi xóa khuyến mãi')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className='cai-dat-container'>
            <div className='cai-dat-header'>
                <h1>Cài Đặt Hệ Thống</h1>
            </div>

            <div className='cai-dat-tabs'>
                <button
                    className={`tab-button ${activeTab === 'store-info' ? 'active' : ''}`}
                    onClick={() => setActiveTab('store-info')}
                >
                    Thông tin cửa hàng
                </button>
                <button
                    className={`tab-button ${activeTab === 'categories' ? 'active' : ''}`}
                    onClick={() => setActiveTab('categories')}
                >
                    Danh mục sản phẩm
                </button>
                <button
                    className={`tab-button ${activeTab === 'shipping' ? 'active' : ''}`}
                    onClick={() => setActiveTab('shipping')}
                >
                    Cấu hình vận chuyển
                </button>
                <button
                    className={`tab-button ${activeTab === 'promotions' ? 'active' : ''}`}
                    onClick={() => setActiveTab('promotions')}
                >
                    Khuyến mãi
                </button>
                <button
                    className={`tab-button ${activeTab === 'bank-info' ? 'active' : ''}`}
                    onClick={() => setActiveTab('bank-info')}
                >
                    Thông tin ngân hàng
                </button>
            </div>

            <div className='cai-dat-content'>
                {activeTab === 'store-info' && (
                    <div className='settings-section'>
                        <h2>Thông Tin Cửa Hàng</h2>
                        <div className='form-group'>
                            <label>Tên cửa hàng:</label>
                            <input
                                type="text"
                                value={storeInfo.storeName}
                                onChange={(e) => setStoreInfo({ ...storeInfo, storeName: e.target.value })}
                                placeholder="Nhập tên cửa hàng"
                            />
                        </div>
                        <div className='form-group'>
                            <label>Địa chỉ:</label>
                            <input
                                type="text"
                                value={storeInfo.address}
                                onChange={(e) => setStoreInfo({ ...storeInfo, address: e.target.value })}
                                placeholder="Nhập địa chỉ cửa hàng"
                            />
                        </div>
                        <div className='form-group'>
                            <label>Số điện thoại:</label>
                            <input
                                type="text"
                                value={storeInfo.phone}
                                onChange={(e) => setStoreInfo({ ...storeInfo, phone: e.target.value })}
                                placeholder="Nhập số điện thoại"
                            />
                        </div>
                        <div className='form-group'>
                            <label>Email:</label>
                            <input
                                type="email"
                                value={storeInfo.email}
                                onChange={(e) => setStoreInfo({ ...storeInfo, email: e.target.value })}
                                placeholder="Nhập email liên hệ"
                            />
                        </div>
                        <div className='form-group'>
                            <label>Mô tả:</label>
                            <textarea
                                value={storeInfo.description}
                                onChange={(e) => setStoreInfo({ ...storeInfo, description: e.target.value })}
                                placeholder="Nhập mô tả về cửa hàng"
                                rows={4}
                            />
                        </div>
                        <div className='form-group'>
                            <label>Facebook:</label>
                            <input
                                type="url"
                                value={storeInfo.facebook}
                                onChange={(e) => setStoreInfo({ ...storeInfo, facebook: e.target.value })}
                                placeholder="https://facebook.com/..."
                            />
                        </div>
                        <div className='form-group'>
                            <label>Instagram:</label>
                            <input
                                type="url"
                                value={storeInfo.instagram}
                                onChange={(e) => setStoreInfo({ ...storeInfo, instagram: e.target.value })}
                                placeholder="https://instagram.com/..."
                            />
                        </div>
                        <div className='form-group'>
                            <label>Zalo:</label>
                            <input
                                type="text"
                                value={storeInfo.zalo}
                                onChange={(e) => setStoreInfo({ ...storeInfo, zalo: e.target.value })}
                                placeholder="Nhập số điện thoại Zalo hoặc link Zalo"
                            />
                        </div>
                        <button
                            className='save-button'
                            onClick={handleSaveStoreInfo}
                            disabled={loading}
                        >
                            {loading ? 'Đang lưu...' : 'Lưu thông tin'}
                        </button>
                    </div>
                )}

                {activeTab === 'categories' && (
                    <div className='settings-section'>
                        <h2>Quản Lý Danh Mục Sản Phẩm</h2>
                        <div className='add-category-form'>
                            <input
                                type="text"
                                value={newCategory}
                                onChange={(e) => setNewCategory(e.target.value)}
                                placeholder="Nhập tên danh mục mới"
                                onKeyPress={(e) => e.key === 'Enter' && handleAddCategory()}
                            />
                            <button
                                className='add-button'
                                onClick={handleAddCategory}
                                disabled={loading}
                            >
                                Thêm danh mục
                            </button>
                        </div>
                        <div className='categories-list'>
                            <h3>Danh sách danh mục:</h3>
                            {categories.length === 0 ? (
                                <p className='empty-message'>Chưa có danh mục nào</p>
                            ) : (
                                <ul>
                                    {categories.map((cat, index) => (
                                        <li key={index} className='category-item'>
                                            <span>{cat.name || cat}</span>
                                            <button
                                                className='delete-button'
                                                onClick={() => handleDeleteCategory(cat.name || cat)}
                                                disabled={loading}
                                            >
                                                Xóa
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'shipping' && (
                    <div className='settings-section'>
                        <h2>Cấu Hình Vận Chuyển</h2>
                        <div className='form-group'>
                            <label>Phí vận chuyển mặc định (₫):</label>
                            <input
                                type="number"
                                value={shippingConfig.defaultFee}
                                onChange={(e) => setShippingConfig({ ...shippingConfig, defaultFee: parseInt(e.target.value) || 0 })}
                                placeholder="30000"
                            />
                        </div>
                        <div className='form-group'>
                            <label>Ngưỡng miễn phí vận chuyển (₫):</label>
                            <input
                                type="number"
                                value={shippingConfig.freeShippingThreshold}
                                onChange={(e) => setShippingConfig({ ...shippingConfig, freeShippingThreshold: parseInt(e.target.value) || 0 })}
                                placeholder="500000"
                            />
                            <small>Đơn hàng trên số tiền này sẽ được miễn phí vận chuyển</small>
                        </div>
                        <div className='form-group'>
                            <label>Thời gian giao hàng dự kiến (ngày):</label>
                            <input
                                type="number"
                                value={shippingConfig.estimatedDays}
                                onChange={(e) => setShippingConfig({ ...shippingConfig, estimatedDays: parseInt(e.target.value) || 0 })}
                                placeholder="3"
                            />
                        </div>
                        <button
                            className='save-button'
                            onClick={handleSaveShippingConfig}
                            disabled={loading}
                        >
                            {loading ? 'Đang lưu...' : 'Lưu cấu hình'}
                        </button>
                    </div>
                )}

                {activeTab === 'promotions' && (
                    <div className='settings-section'>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
                            <h2>Quản Lý Khuyến Mãi</h2>
                            <button
                                className='add-button'
                                onClick={() => handleOpenPromotionForm()}
                            >
                                + Thêm khuyến mãi
                            </button>
                        </div>

                        {showPromotionForm && (
                            <div className='promotion-form-modal' onClick={handleClosePromotionForm}>
                                <div className='promotion-form-content' onClick={(e) => e.stopPropagation()}>
                                    <button
                                        className='promotion-close-button'
                                        onClick={handleClosePromotionForm}
                                        aria-label="Đóng"
                                        type="button"
                                    >
                                        ×
                                    </button>
                                    <h3>{editingPromotion ? 'Sửa khuyến mãi' : 'Thêm khuyến mãi mới'}</h3>
                                    <div className='form-group'>
                                        <label>Tiêu đề:</label>
                                        <input
                                            type="text"
                                            value={promotionForm.title}
                                            onChange={(e) => setPromotionForm({ ...promotionForm, title: e.target.value })}
                                            placeholder="Ví dụ: Giảm 20% cho đơn hàng trên 500k"
                                        />
                                    </div>
                                    <div className='form-group'>
                                        <label>Mô tả:</label>
                                        <textarea
                                            value={promotionForm.description}
                                            onChange={(e) => setPromotionForm({ ...promotionForm, description: e.target.value })}
                                            placeholder="Mô tả chi tiết về chương trình khuyến mãi"
                                            rows={3}
                                        />
                                    </div>
                                    <div className='form-group'>
                                        <label>Hình ảnh khuyến mãi:</label>
                                        {promotionForm.image && (
                                            <div style={{ marginBottom: '12px' }}>
                                                <img
                                                    src={promotionForm.image}
                                                    alt="Promotion preview"
                                                    style={{
                                                        maxWidth: '200px',
                                                        maxHeight: '200px',
                                                        border: '1px solid #ddd',
                                                        borderRadius: '8px',
                                                        padding: '8px',
                                                        background: '#fff'
                                                    }}
                                                />
                                            </div>
                                        )}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => {
                                                const file = e.target.files[0]
                                                if (file) {
                                                    setPromotionImageFile(file)
                                                    // Preview image locally
                                                    const reader = new FileReader()
                                                    reader.onloadend = () => {
                                                        setPromotionForm({ ...promotionForm, image: reader.result })
                                                    }
                                                    reader.readAsDataURL(file)
                                                } else {
                                                    setPromotionImageFile(null)
                                                    if (!editingPromotion) {
                                                        setPromotionForm({ ...promotionForm, image: '' })
                                                    }
                                                }
                                            }}
                                            style={{ marginBottom: '8px' }}
                                        />
                                        {promotionImageFile && (
                                            <p style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                                                File đã chọn: {promotionImageFile.name}
                                            </p>
                                        )}
                                        <small>Upload hình ảnh cho chương trình khuyến mãi (JPG, PNG, GIF)</small>
                                    </div>
                                    <div className='form-group'>
                                        <label>Loại giảm giá:</label>
                                        <select
                                            value={promotionForm.discountType}
                                            onChange={(e) => setPromotionForm({ ...promotionForm, discountType: e.target.value })}
                                        >
                                            <option value="percentage">Phần trăm (%)</option>
                                            <option value="fixed">Số tiền cố định (₫)</option>
                                        </select>
                                    </div>
                                    <div className='form-group'>
                                        <label>Giá trị giảm giá:</label>
                                        <input
                                            type="number"
                                            value={promotionForm.discountValue}
                                            onChange={(e) => setPromotionForm({ ...promotionForm, discountValue: parseFloat(e.target.value) || 0 })}
                                            placeholder={promotionForm.discountType === 'percentage' ? '20' : '50000'}
                                        />
                                        <small>{promotionForm.discountType === 'percentage' ? 'Nhập số phần trăm (ví dụ: 20 = 20%)' : 'Nhập số tiền giảm (ví dụ: 50000 = 50,000₫)'}</small>
                                    </div>
                                    <div className='form-group'>
                                        <label>Đơn hàng tối thiểu (₫):</label>
                                        <input
                                            type="number"
                                            value={promotionForm.minPurchase}
                                            onChange={(e) => setPromotionForm({ ...promotionForm, minPurchase: parseInt(e.target.value) || 0 })}
                                            placeholder="0"
                                        />
                                        <small>Đơn hàng phải đạt số tiền này mới được áp dụng khuyến mãi (0 = không yêu cầu)</small>
                                    </div>
                                    <div className='form-group'>
                                        <label>Ngày bắt đầu:</label>
                                        <input
                                            type="date"
                                            value={promotionForm.startDate}
                                            onChange={(e) => setPromotionForm({ ...promotionForm, startDate: e.target.value })}
                                        />
                                    </div>
                                    <div className='form-group'>
                                        <label>Ngày kết thúc:</label>
                                        <input
                                            type="date"
                                            value={promotionForm.endDate}
                                            onChange={(e) => setPromotionForm({ ...promotionForm, endDate: e.target.value })}
                                        />
                                    </div>
                                    <div className='form-group'>
                                        <label>
                                            <input
                                                type="checkbox"
                                                checked={promotionForm.isActive}
                                                onChange={(e) => setPromotionForm({ ...promotionForm, isActive: e.target.checked })}
                                            />
                                            {' '}Kích hoạt khuyến mãi
                                        </label>
                                    </div>
                                    <button
                                        className='save-button'
                                        onClick={handleSavePromotion}
                                        disabled={loading}
                                        style={{ marginTop: '20px' }}
                                    >
                                        {loading ? 'Đang lưu...' : 'Lưu'}
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className='promotions-list'>
                            {promotions.length === 0 ? (
                                <p className='empty-message'>Chưa có chương trình khuyến mãi nào</p>
                            ) : (
                                <div className='promotions-grid'>
                                    {promotions.map((promo, index) => {
                                        const isExpired = new Date(promo.endDate) < new Date()
                                        const isActive = promo.isActive && !isExpired
                                        return (
                                            <div key={promo._id || promo.id || index} className='promotion-card'>
                                                {promo.image && (
                                                    <div style={{ marginBottom: '12px', borderRadius: '8px', overflow: 'hidden' }}>
                                                        <img
                                                            src={promo.image}
                                                            alt={promo.title}
                                                            style={{
                                                                width: '100%',
                                                                height: 'auto',
                                                                maxHeight: '200px',
                                                                objectFit: 'cover',
                                                                display: 'block'
                                                            }}
                                                        />
                                                    </div>
                                                )}
                                                <div className='promotion-header'>
                                                    <h3>{promo.title}</h3>
                                                    <span className={`promotion-status ${isActive ? 'active' : 'inactive'}`}>
                                                        {isActive ? 'Đang hoạt động' : isExpired ? 'Đã hết hạn' : 'Tạm dừng'}
                                                    </span>
                                                </div>
                                                {promo.description && (
                                                    <p className='promotion-description'>{promo.description}</p>
                                                )}
                                                <div className='promotion-details'>
                                                    <p><strong>Giảm giá:</strong> {
                                                        promo.discountType === 'percentage'
                                                            ? `${promo.discountValue}%`
                                                            : `${promo.discountValue.toLocaleString('vi-VN')}₫`
                                                    }</p>
                                                    {promo.minPurchase > 0 && (
                                                        <p><strong>Đơn tối thiểu:</strong> {promo.minPurchase.toLocaleString('vi-VN')}₫</p>
                                                    )}
                                                    <p><strong>Thời gian:</strong> {
                                                        new Date(promo.startDate).toLocaleDateString('vi-VN')
                                                    } - {
                                                            new Date(promo.endDate).toLocaleDateString('vi-VN')
                                                        }</p>
                                                </div>
                                                <div className='promotion-actions'>
                                                    <button
                                                        className='edit-button'
                                                        onClick={() => handleOpenPromotionForm(promo)}
                                                    >
                                                        Sửa
                                                    </button>
                                                    <button
                                                        className='delete-button'
                                                        onClick={() => handleDeletePromotion(promo._id || promo.id)}
                                                        disabled={loading}
                                                    >
                                                        Xóa
                                                    </button>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'bank-info' && (
                    <div className='settings-section'>
                        <h2>Thông Tin Ngân Hàng</h2>
                        <div className='form-group'>
                            <label>Số tài khoản:</label>
                            <input
                                type="text"
                                value={bankInfo.accountNo}
                                onChange={(e) => setBankInfo({ ...bankInfo, accountNo: e.target.value })}
                                placeholder="Nhập số tài khoản"
                            />
                        </div>
                        <div className='form-group'>
                            <label>Tên ngân hàng:</label>
                            <input
                                type="text"
                                value={bankInfo.bankName}
                                onChange={(e) => setBankInfo({ ...bankInfo, bankName: e.target.value })}
                                placeholder="Ví dụ: Vietcombank, BIDV, Techcombank..."
                            />
                        </div>
                        <div className='form-group'>
                            <label>Mã ngân hàng:</label>
                            <input
                                type="text"
                                value={bankInfo.bankCode}
                                onChange={(e) => setBankInfo({ ...bankInfo, bankCode: e.target.value })}
                                placeholder="Ví dụ: VCB, BID, TCB..."
                            />
                        </div>
                        <div className='form-group'>
                            <label>Chủ tài khoản:</label>
                            <input
                                type="text"
                                value={bankInfo.accountName}
                                onChange={(e) => setBankInfo({ ...bankInfo, accountName: e.target.value })}
                                placeholder="Nhập tên chủ tài khoản"
                            />
                        </div>
                        <div className='form-group'>
                            <label>QR Code chuyển khoản:</label>
                            {bankInfo.qrCodeImage && (
                                <div style={{ marginBottom: '12px' }}>
                                    <img
                                        src={bankInfo.qrCodeImage}
                                        alt="QR Code"
                                        style={{
                                            maxWidth: '200px',
                                            maxHeight: '200px',
                                            border: '1px solid #ddd',
                                            borderRadius: '8px',
                                            padding: '8px',
                                            background: '#fff'
                                        }}
                                    />
                                </div>
                            )}
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setQrCodeFile(e.target.files[0])}
                                style={{ marginBottom: '8px' }}
                            />
                            <small>Upload ảnh QR code chuyển khoản của ngân hàng</small>
                        </div>
                        <button
                            className='save-button'
                            onClick={handleSaveBankInfo}
                            disabled={loading}
                        >
                            {loading ? 'Đang lưu...' : 'Lưu thông tin'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}

export default CaiDat


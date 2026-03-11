import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import './CSS/BoSuuTapMoi.css'

const BoSuuTapMoi = () => {
    const navigate = useNavigate()
    const [products, setProducts] = useState([])
    const [filteredProducts, setFilteredProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [activeFilter, setActiveFilter] = useState('all')
    const [currentPage, setCurrentPage] = useState(1)
    const productsPerPage = 12

    // Lấy sản phẩm từ API
    useEffect(() => {
        fetchNewProducts()
    }, [])

    const fetchNewProducts = async () => {
        try {
            setLoading(true)
            const response = await fetch('http://localhost:4000/all-sanpham')
            const data = await response.json()

            if (data.success && data.data) {
                // Lấy tất cả sản phẩm, ưu tiên sản phẩm có phan_loai "Bộ Sưu Tập mới"
                const allProducts = data.data

                // Sắp xếp: sản phẩm "Bộ Sưu Tập mới" lên đầu, sau đó theo ngày tạo mới nhất
                const sortedProducts = allProducts.sort((a, b) => {
                    // Ưu tiên sản phẩm có phan_loai chứa "Bộ Sưu Tập mới"
                    const aIsNew = a.phan_loai && a.phan_loai.toLowerCase().includes('bộ sưu tập mới')
                    const bIsNew = b.phan_loai && b.phan_loai.toLowerCase().includes('bộ sưu tập mới')

                    if (aIsNew && !bIsNew) return -1
                    if (!aIsNew && bIsNew) return 1

                    // Nếu cùng loại, sắp xếp theo ngày tạo
                    return new Date(b.date) - new Date(a.date)
                })

                setProducts(sortedProducts)
                setFilteredProducts(sortedProducts)

                console.log(`📦 Loaded ${sortedProducts.length} products for new collection page`)
            }
        } catch (error) {
            console.error('Error fetching products:', error)
        } finally {
            setLoading(false)
        }
    }

    // Lọc sản phẩm theo danh mục
    const handleFilterChange = (category) => {
        setActiveFilter(category)
        setCurrentPage(1)

        if (category === 'all') {
            setFilteredProducts(products)
        } else {
            // Ánh xạ danh mục lọc với danh mục sản phẩm thực tế
            let filterCategory = category
            if (category === 'men') filterCategory = 'Nam'
            if (category === 'women') filterCategory = 'Nữ'
            if (category === 'quan') filterCategory = 'Quần'

            const filtered = products.filter(product =>
                product.category === filterCategory
            )
            setFilteredProducts(filtered)
        }
    }

    // Chuyển hướng đến trang chi tiết sản phẩm
    const handleProductClick = (productId) => {
        navigate(`/Sản Phẩm/${productId}`)
    }

    // Phân trang
    const indexOfLastProduct = currentPage * productsPerPage
    const indexOfFirstProduct = indexOfLastProduct - productsPerPage
    const currentProducts = filteredProducts.slice(indexOfFirstProduct, indexOfLastProduct)
    const totalPages = Math.ceil(filteredProducts.length / productsPerPage)

    const handlePageChange = (pageNumber) => {
        setCurrentPage(pageNumber)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    // Định dạng giá
    const formatPrice = (price) => {
        return new Intl.NumberFormat('vi-VN').format(price) + '₫'
    }

    // Tính phần trăm giảm giá
    const getDiscountPercentage = (oldPrice, newPrice) => {
        if (!oldPrice || oldPrice <= newPrice) return 0
        return Math.round(((oldPrice - newPrice) / oldPrice) * 100)
    }

    if (loading) {
        return (
            <div className="bo-suu-tap-moi">
                <div className="loading">Đang tải bộ sưu tập mới...</div>
            </div>
        )
    }

    return (
        <div className="bo-suu-tap-moi">
            {/* Tiêu đề */}
            <div className="bo-suu-tap-moi-header">
                <h1>Bộ Sưu Tập Mới Nhất</h1>
                <p>
                    Khám phá những sản phẩm thời trang mới nhất từ Sigma Vie.
                    Cập nhật xu hướng và phong cách hiện đại cho tủ đồ của bạn.
                </p>
            </div>

            {/* Nút lọc */}
            <div className="filter-section">
                <button
                    className={`filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
                    onClick={() => handleFilterChange('all')}
                >
                    Tất cả
                </button>
                <button
                    className={`filter-btn ${activeFilter === 'men' ? 'active' : ''}`}
                    onClick={() => handleFilterChange('men')}
                >
                    Nam
                </button>
                <button
                    className={`filter-btn ${activeFilter === 'women' ? 'active' : ''}`}
                    onClick={() => handleFilterChange('women')}
                >
                    Nữ
                </button>
                <button
                    className={`filter-btn ${activeFilter === 'quan' ? 'active' : ''}`}
                    onClick={() => handleFilterChange('quan')}
                >
                    Quần
                </button>
            </div>

            {/* Lưới sản phẩm */}
            {currentProducts.length > 0 ? (
                <>
                    <div className="products-grid">
                        {currentProducts.map((product) => {
                            const discountPercent = getDiscountPercentage(product.old_price, product.new_price)

                            return (
                                <div
                                    key={product.id}
                                    className="product-card"
                                    onClick={() => handleProductClick(product.id)}
                                >
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="product-image"
                                    />
                                    <div className="product-info">
                                        <h3 className="product-name">{product.name}</h3>
                                        <div className="product-price">
                                            <span className="new-price">
                                                {formatPrice(product.new_price)}
                                            </span>
                                            {product.old_price && product.old_price > product.new_price && (
                                                <span className="old-price">
                                                    {formatPrice(product.old_price)}
                                                </span>
                                            )}
                                        </div>
                                        {discountPercent > 0 && (
                                            <span className="product-badge">
                                                -{discountPercent}%
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* Phân trang */}
                    {totalPages > 1 && (
                        <div className="pagination">
                            <button
                                className="pagination-btn"
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                            >
                                ← Trước
                            </button>

                            <span className="pagination-info">
                                Trang {currentPage} / {totalPages}
                            </span>

                            <button
                                className="pagination-btn"
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage === totalPages}
                            >
                                Sau →
                            </button>
                        </div>
                    )}
                </>
            ) : (
                <div className="no-products">
                    <h3>Không có sản phẩm mới</h3>
                    <p>Hiện tại chưa có sản phẩm mới nào trong bộ sưu tập này.</p>
                </div>
            )}
        </div>
    )
}

export default BoSuuTapMoi

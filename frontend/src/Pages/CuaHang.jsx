import React, { useState, useEffect } from 'react'
import './CSS/CuaHang.css'

const CuaHang = () => {
    const [storeInfo, setStoreInfo] = useState({
        storeName: 'Sigma Vie',
        address: '15 Đường 3/2, Quận 10, TP.Hồ Chí Minh',
        phone: '0384985984',
        email: 'sigmavie@gmail.com',
        description: '',
        facebook: '',
        instagram: '',
        zalo: ''
    })
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchStoreInfo()
    }, [])

    const fetchStoreInfo = async () => {
        try {
            console.log('Fetching store info from API...')
            const response = await fetch('http://localhost:4000/api/store-info')
            console.log('Response status:', response.status)
            if (response.ok) {
                const data = await response.json()
                console.log('Store info data:', data)
                if (data.success && data.data) {
                    setStoreInfo(data.data)
                    console.log('Store info updated:', data.data)
                } else {
                    console.warn('No store info data in response')
                }
            } else {
                console.error('Failed to fetch store info:', response.status, response.statusText)
            }
        } catch (error) {
            console.error('Error fetching store info:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="cua-hang-page">
                <div className="cua-hang-container">
                    <div style={{ textAlign: 'center', padding: '40px' }}>Đang tải...</div>
                </div>
            </div>
        )
    }

    return (
        <div className="cua-hang-page">
            <div className="cua-hang-container">
                <h1>Vị Trí Của Cửa Hàng</h1>
                <div className="store-info">
                    <div className="store-card">
                        <h2>{storeInfo.storeName || 'Cửa hàng của chúng tôi'}</h2>
                        <div className="store-details">
                            {storeInfo.address && (
                                <p><strong>Địa chỉ:</strong> {storeInfo.address}</p>
                            )}
                            {storeInfo.phone && (
                                <p><strong>Hotline:</strong> {storeInfo.phone}</p>
                            )}
                            {storeInfo.email && (
                                <p><strong>Email:</strong> {storeInfo.email}</p>
                            )}
                            <p><strong>Giờ làm việc:</strong> 8:00 - 22:00 (Thứ 2 - Chủ nhật)</p>
                            {storeInfo.description && (
                                <div style={{ marginTop: '20px' }}>
                                    <p style={{ lineHeight: '1.8' }}>{storeInfo.description}</p>
                                </div>
                            )}
                            {(storeInfo.facebook || storeInfo.instagram || storeInfo.zalo) && (
                                <div style={{ marginTop: '20px' }}>
                                    <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
                                        {storeInfo.facebook && (
                                            <a
                                                href={storeInfo.facebook}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="social-icon-link"
                                                aria-label="Facebook"
                                            >
                                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" fill="#1877F2" />
                                                </svg>
                                            </a>
                                        )}
                                        {storeInfo.instagram && (
                                            <a
                                                href={storeInfo.instagram}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="social-icon-link"
                                                aria-label="Instagram"
                                            >
                                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" fill="#E4405F" />
                                                </svg>
                                            </a>
                                        )}
                                        {storeInfo.zalo && (
                                            <a
                                                href={storeInfo.zalo.startsWith('http') ? storeInfo.zalo : `https://zalo.me/${storeInfo.zalo.replace(/[^0-9]/g, '')}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="social-icon-link zalo-link"
                                                aria-label="Zalo"
                                            >
                                                <span className="zalo-letter">Z</span>
                                            </a>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="store-card">
                        <div className="map-header">
                            <h2>Bản đồ</h2>
                            {storeInfo.address && (
                                <button
                                    className="directions-btn"
                                    onClick={() => {
                                        const address = encodeURIComponent(storeInfo.address)
                                        window.open(`https://www.google.com/maps/dir/?api=1&destination=${address}`, '_blank')
                                    }}
                                >
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="currentColor" />
                                    </svg>
                                    Chỉ đường
                                </button>
                            )}
                        </div>
                        {storeInfo.address ? (
                            <div className="map-container">
                                <iframe
                                    className="google-map"
                                    title="Bản đồ cửa hàng"
                                    src={`https://www.google.com/maps?q=${encodeURIComponent(storeInfo.address)}&output=embed`}
                                    allowFullScreen
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                />
                            </div>
                        ) : (
                            <div className="map-placeholder">
                                <p>Chưa có địa chỉ cửa hàng</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default CuaHang


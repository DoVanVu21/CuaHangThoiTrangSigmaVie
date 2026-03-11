import React, { useState, useEffect } from 'react'
import './Footer.css'
import footer_logo from '../Assets/logo_big.png'
import facebook_icon from '../Assets/facebook.svg'
import instagram_icon from '../Assets/instagram.svg'
import zalo_icon from '../Assets/zalo.svg'

const Footer = () => {
    const [socialLinks, setSocialLinks] = useState({
        facebook: '',
        instagram: '',
        zalo: ''
    })

    useEffect(() => {
        fetchStoreInfo()
    }, [])

    const fetchStoreInfo = async () => {
        try {
            const response = await fetch('http://localhost:4000/api/store-info')
            if (response.ok) {
                const data = await response.json()
                if (data.success && data.data) {
                    setSocialLinks({
                        facebook: data.data.facebook || '',
                        instagram: data.data.instagram || '',
                        zalo: data.data.zalo || ''
                    })
                }
            }
        } catch (error) {
            console.error('Error fetching store info:', error)
        }
    }

    const handleSocialClick = (platform, url) => {
        if (url && url.trim()) {
            // Đảm bảo URL có protocol
            let finalUrl = url.trim()
            if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
                if (platform === 'zalo') {
                    // Zalo có thể là số điện thoại hoặc link
                    if (/^\d+$/.test(finalUrl)) {
                        finalUrl = `https://zalo.me/${finalUrl}`
                    } else {
                        finalUrl = `https://${finalUrl}`
                    }
                } else {
                    finalUrl = `https://${finalUrl}`
                }
            }
            window.open(finalUrl, '_blank', 'noopener,noreferrer')
        }
    }

    return (
        <div className='footer'>
            <div className="footer-logo">
                <img src={footer_logo} alt="" />
                <p>Sigma Vie</p>
            </div>
            <ul className="footer-link">
                <li>Giới thiệu</li>
                <li>Sản phẩm</li>
                <li>Cửa hàng</li>
                <li>Về chúng tôi</li>
                <li>Liên hệ</li>
            </ul>
            <div className="footer-social-icon">
                <div
                    className={`footer-icons-container ${socialLinks.facebook ? 'clickable' : ''}`}
                    onClick={() => handleSocialClick('facebook', socialLinks.facebook)}
                    title={socialLinks.facebook ? 'Facebook' : ''}
                >
                    <img src={facebook_icon} alt="Facebook" />
                </div>
                <div
                    className={`footer-icons-container ${socialLinks.instagram ? 'clickable' : ''}`}
                    onClick={() => handleSocialClick('instagram', socialLinks.instagram)}
                    title={socialLinks.instagram ? 'Instagram' : ''}
                >
                    <img src={instagram_icon} alt="Instagram" />
                </div>
                <div
                    className={`footer-icons-container ${socialLinks.zalo ? 'clickable' : ''}`}
                    onClick={() => handleSocialClick('zalo', socialLinks.zalo)}
                    title={socialLinks.zalo ? 'Zalo' : ''}
                >
                    <span className="zalo-text">Z</span>
                </div>
            </div>
            <div className="footer-copyright">
                <p>Sigma Vie © 2024 - Nơi Phong Cách Bắt Đầu </p>
            </div>
        </div>
    )
}

export default Footer
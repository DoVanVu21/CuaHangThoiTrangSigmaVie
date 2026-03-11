import React, { useState } from 'react'
import './SimpleImage.css'

const SimpleImage = ({
    src,
    alt,
    className = '',
    fallbackSrc = null,
    ...props
}) => {
    const [hasError, setHasError] = useState(false)
    const [isLoading, setIsLoading] = useState(true)

    const handleError = (e) => {
        console.error('🖼️ Image load error:', {
            src,
            alt,
            error: e.target?.error || 'Unknown error'
        })
        setHasError(true)
        setIsLoading(false)
    }

    const handleLoad = () => {
        console.log('✅ Image loaded successfully:', src)
        setIsLoading(false)
    }

    // Fallback đơn giản - chỉ là màu xám
    const defaultFallback = fallbackSrc || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="400"%3E%3Crect width="100%25" height="100%25" fill="%23f0f0f0"/%3E%3Ctext x="200" y="200" text-anchor="middle" fill="%23999" font-size="16"%3EKh%C3%B4ng t%E1%BA%A3i %C4%91%C6%B0%E1%BB%A3c%3C/text%3E%3C/svg%3E'

    const imageSrc = hasError ? defaultFallback : src

    // Debug log
    if (src && src.includes('localhost:4000')) {
        console.log('🔍 Loading image from backend:', src)
    }

    return (
        <img
            src={imageSrc}
            alt={alt}
            className={`simple-image ${className} ${hasError ? 'error' : ''} ${isLoading ? 'loading' : ''}`}
            onError={handleError}
            onLoad={handleLoad}
            {...props}
        />
    )
}

export default SimpleImage


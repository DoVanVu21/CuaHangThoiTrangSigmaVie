import React, { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import './BoSuuTapMoi.css'
import SanPham from '../SanPham/SanPham'

const BoSuuTapMoi = () => {

    const [bosuutapmoi, setBosuutapmoi] = useState([]);
    const carouselRef = useRef(null);

    useEffect(() => {
        fetch('http://localhost:4000/bosuutapmoi')
            .then((response) => response.json())
            .then((data) => {
                if (data.success && data.data && data.data.length > 0) {
                    const transformedData = data.data.map(item => ({
                        ...item,
                        new_price: typeof item.new_price === 'string' ? parseFloat(item.new_price) : item.new_price,
                        old_price: typeof item.old_price === 'string' ? parseFloat(item.old_price) : item.old_price,
                        id: typeof item.id === 'string' ? parseInt(item.id) : item.id
                    }));
                    setBosuutapmoi(transformedData);
                } else {
                    setBosuutapmoi([]);
                }
            })
            .catch((err) => {
                console.error('Error fetching new collections:', err);
                setBosuutapmoi([]);
            });
    }, [])

    const displayData = bosuutapmoi;

    const scrollLeft = () => {
        if (carouselRef.current) {
            carouselRef.current.scrollBy({
                left: -400,
                behavior: 'smooth'
            });
        }
    };

    const scrollRight = () => {
        if (carouselRef.current) {
            carouselRef.current.scrollBy({
                left: 400,
                behavior: 'smooth'
            });
        }
    };

    return (
        <div className='bospmoi'>
            <div className="bospmoi-title-wrapper">
                <span className="bospmoi-title-bg">NEW</span>
                <h1 className="bospmoi-title">Sản Phẩm Mới</h1>
            </div>
            <div className="bospmoi-carousel-wrapper">
                <button className="carousel-arrow carousel-arrow-left" onClick={scrollLeft}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M15 18L9 12L15 6" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>
                <div className="BoSuuTap" ref={carouselRef}>
                    {displayData.length > 0 ? (
                        displayData.map((item, i) => (
                            <SanPham key={i}
                                id={item.id}
                                name={item.name}
                                image={item.image}
                                new_price={item.new_price}
                                old_price={item.old_price}
                                showRating={true}
                                showOnlyNewPrice={true}
                            />
                        ))
                    ) : (
                        <div style={{ padding: 20 }}>Chưa có sản phẩm mới</div>
                    )}
                </div>
                <button className="carousel-arrow carousel-arrow-right" onClick={scrollRight}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M9 18L15 12L9 6" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>
            </div>
            <div className="bospmoi-top-button">
                <Link to="/bo-suu-tap-moi" className="bospmoi-view-more-btn">
                    Xem Thêm Các Sản Phẩm Mới
                </Link>
            </div>
        </div>
    )
}

export default BoSuuTapMoi
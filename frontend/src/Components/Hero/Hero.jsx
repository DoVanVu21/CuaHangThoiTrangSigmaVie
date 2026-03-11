import React from 'react'
import { Link } from 'react-router-dom'
import './Hero.css'

const Hero = () => {
  return (
    <div className='hero'>
      <div className="hero-content">
        <div className="hero-brand">
          <h1 className="brand-name">Sigma Vie</h1>
        </div>

        <div className="hero-tagline">
          <h2 className="tagline-english">Your Style, Our Journey</h2>
        </div>

        <div className="hero-tagline-vietnamese">
          <p className="tagline-vn">Style của bạn, Hành trình của chúng tôi</p>
        </div>

        <Link to="/bo-suu-tap-moi" className="hero-latest-btn">
          <div>Bộ Sưu Tập Mới Nhất</div>
        </Link>
      </div>
    </div>
  )
}

export default Hero
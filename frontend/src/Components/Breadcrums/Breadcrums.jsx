import React from 'react'
import './Breadcrums.css'
import arrow_icon from '../Assets/breadcrum_arrow.png'

const Breadcrums = (props) => {
    const { product } = props;
    // Thay "Trẻ em" thành "Quần" trong breadcrumb
    const displayCategory = product?.category === "Trẻ em" || product?.category === "Trẻ Em" || product?.category === "trẻ em" ? "Quần" : product?.category;
    return (
        <div className="breadcrums">
            Trang Chủ <img src={arrow_icon} alt="" /> Cửa Hàng <img src={arrow_icon} alt="" /> {displayCategory} <img src={arrow_icon} alt="" /> {product.name}
        </div>
    )
}

export default Breadcrums
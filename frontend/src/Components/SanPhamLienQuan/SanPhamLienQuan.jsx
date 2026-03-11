import React, { useMemo } from 'react'
import './SanPhamLienQuan.css'
import SanPham from '../SanPham/SanPham'

const SanPhamLienQuan = ({ currentProduct, allProducts = [] }) => {
  // Filter sản phẩm cùng phân loại (phan_loai)
  const relatedProducts = useMemo(() => {
    if (!currentProduct || !allProducts || allProducts.length === 0) {
      return []
    }

    const currentPhanLoai = String(currentProduct.phan_loai || '').trim()
    const currentId = currentProduct.id

    // Nếu sản phẩm có phan_loai, filter theo phan_loai
    if (currentPhanLoai) {
      const filtered = allProducts.filter(product => {
        const productPhanLoai = String(product.phan_loai || '').trim()
        return (
          product.id !== currentId && // Loại trừ sản phẩm hiện tại
          productPhanLoai === currentPhanLoai // Cùng phân loại
        )
      })
      return filtered.slice(0, 4) // Lấy tối đa 4 sản phẩm
    }

    // Nếu không có phan_loai, filter theo category
    let currentCategory = String(currentProduct.category || '').trim()
    // Map "Trẻ em" thành "Quần"
    if (currentCategory === "Trẻ em" || currentCategory === "Trẻ Em" || currentCategory === "trẻ em") {
      currentCategory = "Quần"
    }
    if (currentCategory) {
      const filtered = allProducts.filter(product => {
        let productCategory = String(product.category || '').trim()
        // Map "Trẻ em" thành "Quần"
        if (productCategory === "Trẻ em" || productCategory === "Trẻ Em" || productCategory === "trẻ em") {
          productCategory = "Quần"
        }
        return (
          product.id !== currentId && // Loại trừ sản phẩm hiện tại
          productCategory === currentCategory // Cùng category
        )
      })
      return filtered.slice(0, 4) // Lấy tối đa 4 sản phẩm
    }

    // Fallback: lấy 4 sản phẩm bất kỳ (trừ sản phẩm hiện tại)
    return allProducts
      .filter(product => product.id !== currentId)
      .slice(0, 4)
  }, [currentProduct, allProducts])

  // Nếu không có sản phẩm liên quan, không hiển thị section
  if (relatedProducts.length === 0) {
    return null
  }

  return (
    <div className="san-pham-lien-quan">
      <h1>Cùng Gu Của Bạn</h1>
      <hr />
      <div className="san-pham-lien-quan-sanpham">
        {relatedProducts.map((sanpham) => {
          return <SanPham
            key={sanpham.id}
            id={sanpham.id}
            name={sanpham.name}
            image={sanpham.image}
            new_price={sanpham.new_price}
            old_price={sanpham.old_price}
          />
        })}
      </div>
    </div>
  )
}

export default SanPhamLienQuan
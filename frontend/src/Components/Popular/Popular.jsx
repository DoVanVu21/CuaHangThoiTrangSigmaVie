import React, { useState, useEffect } from 'react'
import './Popular.css'
import SanPham from '../SanPham/SanPham'

const Popular = () => {

  const [thinhhanhphunu, setThinhhanhphunu] = useState([]);

  useEffect(() => {
    fetch('http://localhost:4000/thinhhanhphunu')
      .then((response) => response.json())
      .then((data) => {
        console.log('Popular API Response:', data);
        if (data.success && data.data && Array.isArray(data.data)) {
          // Transform và filter dữ liệu hợp lệ
          const transformedData = data.data
            .map(item => {
              if (!item || !item.id || !item.name || !item.image) {
                return null;
              }
              const newPrice = typeof item.new_price === 'string' ? parseFloat(item.new_price) : Number(item.new_price);
              const oldPrice = typeof item.old_price === 'string' ? parseFloat(item.old_price) : Number(item.old_price);

              // Kiểm tra giá hợp lệ (không phải NaN và > 0)
              if (isNaN(newPrice) || isNaN(oldPrice) || newPrice <= 0 || oldPrice <= 0) {
                console.warn('Invalid price for product:', item.id, item.name);
                return null;
              }

              return {
                ...item,
                id: typeof item.id === 'string' ? parseInt(item.id) : item.id,
                new_price: newPrice,
                old_price: oldPrice,
              };
            })
            .filter(item => item !== null); // Lọc bỏ các item không hợp lệ

          console.log('Filtered products:', transformedData);
          setThinhhanhphunu(transformedData);
        } else {
          console.warn('Invalid API response:', data);
          setThinhhanhphunu([]);
        }
      })
      .catch((err) => {
        console.error('Error fetching popular products:', err);
        setThinhhanhphunu([]);
      });
  }, [])


  // Nếu không có sản phẩm nào, không hiển thị section này
  if (thinhhanhphunu.length === 0) {
    return null;
  }

  return (
    <div className='popular'>
      <h1>Thịnh Hành Cho Phụ Nữ</h1>
      <hr />
      <div className="popular-sanpham">
        {thinhhanhphunu.map((sanpham) => {
          return <SanPham
            key={sanpham.id}
            id={sanpham.id}
            name={sanpham.name || 'Tên sản phẩm'}
            image={sanpham.image}
            new_price={sanpham.new_price || 0}
            old_price={sanpham.old_price || 0}
          />
        })}
      </div>
    </div>
  )
}

export default Popular
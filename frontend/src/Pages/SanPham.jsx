import React, { useContext, useState, useEffect } from 'react'
import { ShopContext } from '../Context/ShopContext';
import { useParams } from 'react-router-dom';
import Breadcrums from '../Components/Breadcrums/Breadcrums';
import TrinhBaySanPham from '../Components/TrinhBaySanPham/TrinhBaySanPham';
import HopMoTa from '../Components/HopMoTa/HopMoTa';
import SanPhamLienQuan from '../Components/SanPhamLienQuan/SanPhamLienQuan';

const SanPham = () => {
  const { all_product } = useContext(ShopContext);
  const { SanPhamId } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allProducts, setAllProducts] = useState(all_product);

  useEffect(() => {
    if (!SanPhamId) {
      setLoading(false);
      setProduct(null);
      return;
    }

    const productId = Number(SanPhamId);
    console.log('Loading product with ID:', productId, 'from URL param:', SanPhamId);

    if (isNaN(productId)) {
      console.error('Invalid product ID:', SanPhamId);
      setLoading(false);
      setProduct(null);
      return;
    }

    // Tìm sản phẩm trong context trước
    let foundProduct = all_product.find((p) => p.id === productId);

    if (foundProduct) {
      console.log('Found product in context:', foundProduct.name);
      setProduct(foundProduct);
      setAllProducts(all_product);
      setLoading(false);
    } else {
      console.log('Product not found in context, fetching from API...');
      // Nếu không tìm thấy trong context, lấy từ API
      const fetchProduct = async () => {
        try {
          const response = await fetch('http://localhost:4000/all-sanpham');
          const data = await response.json();

          if (data.success && data.data) {
            const transformedData = data.data.map(item => ({
              ...item,
              id: typeof item.id === 'string' ? parseInt(item.id) : item.id,
              new_price: typeof item.new_price === 'string' ? parseFloat(item.new_price) : (typeof item.new_price === 'number' ? item.new_price : 0),
              old_price: typeof item.old_price === 'string' ? parseFloat(item.old_price) : (typeof item.old_price === 'number' ? item.old_price : 0),
            }));

            console.log('Fetched products from API:', transformedData.length);
            const found = transformedData.find((p) => p.id === productId);

            if (found) {
              console.log('Found product in API:', found.name);
              setProduct(found);
              setAllProducts(transformedData);
            } else {
              console.error('Product not found in API. Product ID:', productId);
              console.log('Available product IDs:', transformedData.map(p => p.id).slice(0, 10));
              setProduct(null);
            }
          } else {
            console.error('API response error:', data);
            setProduct(null);
          }
        } catch (error) {
          console.error('Error fetching product:', error);
          setProduct(null);
        } finally {
          setLoading(false);
        }
      };

      fetchProduct();
    }
  }, [SanPhamId, all_product]);

  if (loading) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Đang tải sản phẩm...</div>;
  }

  if (!product) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Sản phẩm không tồn tại</div>;
  }

  return (
    <div >
      <Breadcrums product={product} />
      <TrinhBaySanPham product={product} />
      <HopMoTa />
      <SanPhamLienQuan currentProduct={product} allProducts={allProducts} />
    </div>
  );
};

export default SanPham;

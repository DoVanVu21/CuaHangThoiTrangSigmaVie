import React, { createContext, useState, useEffect, useCallback } from 'react'
import all_product_data from '../Components/Assets/all_product'

export const ShopContext = createContext(null);
const getDefaultCart = () => {
    let cart = {};
    for (let i = 0; i < 300 + 1; i++) {
        cart[i] = 0;
    }
    return {};
}

const ShopContextProvider = ({ children }) => {

    const [all_product, setAllProduct] = useState(all_product_data);
    const [cartItems, setCartItems] = useState(getDefaultCart());

    // Load products từ database khi component mount
    useEffect(() => {
        const loadProductsFromDB = async () => {
            try {
                const response = await fetch('http://localhost:4000/all-sanpham');
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const data = await response.json();

                if (data.success && data.data && Array.isArray(data.data) && data.data.length > 0) {
                    // Transform data từ backend để đảm bảo format đúng
                    const transformedData = data.data
                        .filter(item => item && item.id && item.name && item.image) // Lọc các item không hợp lệ
                        .map(item => ({
                            ...item,
                            id: typeof item.id === 'string' ? parseInt(item.id) : item.id,
                            new_price: typeof item.new_price === 'string' ? parseFloat(item.new_price) : (typeof item.new_price === 'number' ? item.new_price : 0),
                            old_price: typeof item.old_price === 'string' ? parseFloat(item.old_price) : (typeof item.old_price === 'number' ? item.old_price : 0),
                        }))
                        .filter(item => !isNaN(item.id) && !isNaN(item.new_price) && item.new_price > 0); // Lọc các item có dữ liệu hợp lệ

                    if (transformedData.length > 0) {
                        console.log('Loaded products from database:', transformedData.length);
                        setAllProduct(transformedData);
                    } else {
                        console.warn('No valid products from API, using fallback data');
                        // Giữ nguyên fallback data (all_product_data đã được set ở useState ban đầu)
                    }
                } else {
                    console.warn('No products from API (empty or invalid response), using fallback data');
                    console.log('API Response:', data);
                    // Giữ nguyên fallback data (all_product_data đã được set ở useState ban đầu)
                }
            } catch (error) {
                console.error('Error loading products from DB:', error);
                console.warn('Using fallback product data');
                // Giữ nguyên fallback data (all_product_data đã được set ở useState ban đầu)
            }
        };

        loadProductsFromDB();
    }, []);

    // Safety check: Nếu all_product trống, khôi phục fallback data
    useEffect(() => {
        if (all_product.length === 0 && all_product_data && all_product_data.length > 0) {
            console.warn('all_product is empty, restoring fallback data');
            setAllProduct(all_product_data);
        }
    }, [all_product]);

    // Lọc các sản phẩm không tồn tại trong database khỏi giỏ hàng
    useEffect(() => {
        if (all_product.length > 0) {
            setCartItems((prev) => {
                const validProductIds = new Set(all_product.map(p => p.id));
                const filteredCart = {};
                let removedCount = 0;

                for (const itemKey in prev) {
                    const cartItem = prev[itemKey];
                    if (cartItem && cartItem.quantity > 0) {
                        const itemId = parseInt(itemKey.split('-')[0]);
                        if (validProductIds.has(itemId)) {
                            filteredCart[itemKey] = cartItem;
                        } else {
                            removedCount++;
                            console.warn(`Removed invalid product from cart: id=${itemId}`);
                        }
                    }
                }

                if (removedCount > 0) {
                    console.log(`Removed ${removedCount} invalid product(s) from cart`);
                }

                return filteredCart;
            });
        }
    }, [all_product]);

    // Function để clear cart (xóa tất cả sản phẩm trong giỏ hàng)
    const clearCart = useCallback(() => {
        setCartItems({});
    }, []);

    // Function để load cart từ MongoDB (có thể gọi từ bên ngoài)
    const loadCartFromDB = useCallback(async () => {
        const token = localStorage.getItem('auto-token') || localStorage.getItem('token');
        if (!token) {
            // Nếu không có token, clear cart
            setCartItems({});
            return;
        }

        try {
            const response = await fetch('http://localhost:4000/getcart', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();

            if (data.success && data.data) {
                // Convert từ format MongoDB {"12": 1} sang format frontend {"12-M": {quantity: 1, size: "M"}}
                const convertedCart = {};
                for (const productId in data.data) {
                    const quantity = Number(data.data[productId]);
                    if (quantity > 0) {
                        // Tạo key với format "id-size", mặc định size là "M"
                        const key = `${productId}-M`;
                        convertedCart[key] = {
                            quantity: quantity,
                            size: 'M'
                        };
                    }
                }
                setCartItems(convertedCart);
            } else {
                // Nếu không có dữ liệu, clear cart
                setCartItems({});
            }
        } catch (error) {
            console.error('Error loading cart from DB:', error);
            // Nếu có lỗi, clear cart
            setCartItems({});
        }
    }, []);

    // Load cart từ MongoDB khi component mount
    useEffect(() => {
        loadCartFromDB();
    }, [loadCartFromDB]);

    // Lắng nghe sự kiện đăng nhập thành công để reload cart
    useEffect(() => {
        const handleLoginSuccess = () => {
            // Khi đăng nhập thành công, reload cart từ DB
            loadCartFromDB();
        };

        const handleLogout = () => {
            // Khi đăng xuất, clear cart
            clearCart();
        };

        // Lắng nghe custom events
        window.addEventListener('login-success', handleLoginSuccess);
        window.addEventListener('logout', handleLogout);

        // Lắng nghe storage event để phát hiện thay đổi token từ tab/window khác
        const handleStorageChange = (e) => {
            if (e.key === 'auto-token' || e.key === 'token') {
                if (e.newValue) {
                    // Có token mới, reload cart
                    loadCartFromDB();
                } else {
                    // Token bị xóa, clear cart
                    clearCart();
                }
            }
        };
        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('login-success', handleLoginSuccess);
            window.removeEventListener('logout', handleLogout);
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [loadCartFromDB, clearCart]);

    const addToCart = (itemId, size = 'M', quantity = 1) => {
        setCartItems((prev) => {
            const key = `${itemId}-${size}`;
            return {
                ...prev,
                [key]: {
                    ...prev[key],
                    quantity: (prev[key]?.quantity || 0) + quantity,
                    size: size
                }
            };
        });
        const token = localStorage.getItem('auto-token') || localStorage.getItem('token');
        if (token) {
            fetch('http://localhost:4000/them-sanpham', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ itemId, size, quantity }),
            })
                .then((response) => response.json())
                .then((data) => console.log(data));
        }
    }

    const removeFromCart = (itemKey) => {
        setCartItems((prev) => {
            const newCart = { ...prev };
            delete newCart[itemKey];
            return newCart;
        });
        const token = localStorage.getItem('auto-token') || localStorage.getItem('token');
        if (token) {
            // Parse itemKey to get itemId (format: "itemId-size")
            const parts = itemKey.split('-');
            const itemId = parseInt(parts[0]);
            if (!isNaN(itemId)) {
                fetch('http://localhost:4000/cart-remove-all', {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ itemId }),
                })
                    .then((response) => response.json())
                    .then((data) => console.log(data))
                    .catch((err) => console.error('Error removing item:', err));
            }
        }
    }

    const updateCartItemCount = (newAmount, itemKey) => {
        setCartItems((prev) => ({
            ...prev,
            [itemKey]: { ...prev[itemKey], quantity: Math.max(0, newAmount) }
        }));
    }

    const getTotalCartAmount = () => {
        let totalAmount = 0;
        for (const itemKey in cartItems) {
            const cartItem = cartItems[itemKey];
            if (cartItem && cartItem.quantity > 0) {
                const itemId = parseInt(itemKey.split('-')[0]);
                let itemInfo = all_product.find((product) => product.id === itemId);
                if (itemInfo) {
                    totalAmount += cartItem.quantity * itemInfo.new_price;
                }
            }
        }
        return totalAmount;
    }

    const getTotalCartItems = () => {
        let totalItems = 0;
        for (const itemKey in cartItems) {
            const cartItem = cartItems[itemKey];
            if (cartItem && cartItem.quantity > 0) {
                totalItems += cartItem.quantity;
            }
        }
        return totalItems;
    }

    const contextValue = {
        getTotalCartItems,
        getTotalCartAmount,
        all_product,
        cartItems,
        addToCart,
        removeFromCart,
        updateCartItemCount,
        clearCart,
        loadCartFromDB
    };
    return (
        <ShopContext.Provider value={contextValue}>
            {children}
        </ShopContext.Provider>
    )
}

export default ShopContextProvider;
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import './CSS/HoSo.css'

const HoSo = () => {
    const navigate = useNavigate()
    const [userInfo, setUserInfo] = useState({
        name: '',
        email: ''
    })
    const [isEditingName, setIsEditingName] = useState(false)
    const [editedName, setEditedName] = useState('')
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingAddressId, setEditingAddressId] = useState(null)
    const [addresses, setAddresses] = useState([])
    const [addressForm, setAddressForm] = useState({
        country: 'Việt Nam',
        fullName: '',
        address: '',
        city: '',
        phone: '',
        isDefault: false
    })

    useEffect(() => {
        // Check if user is logged in
        const token = localStorage.getItem('auto-token') || localStorage.getItem('token')
        if (!token) {
            navigate('/dang-nhap')
            return
        }

        // Get user info from localStorage
        const username = localStorage.getItem('username') || ''
        const email = localStorage.getItem('email') || 'dovanvu2174@gmail.com'

        setUserInfo({
            name: username,
            email: email
        })
        setEditedName(username)

        // Load saved addresses from localStorage
        const savedAddresses = JSON.parse(localStorage.getItem('userAddresses') || '[]')
        setAddresses(savedAddresses)
    }, [navigate])

    const handleEditName = () => {
        setIsEditingName(true)
    }

    const handleSaveName = () => {
        if (editedName.trim()) {
            setUserInfo({ ...userInfo, name: editedName })
            localStorage.setItem('username', editedName)
        }
        setIsEditingName(false)
    }

    const handleCancelEdit = () => {
        setEditedName(userInfo.name)
        setIsEditingName(false)
    }

    const handleAddAddress = () => {
        setEditingAddressId(null)
        setAddressForm({
            country: 'Việt Nam',
            fullName: '',
            address: '',
            city: '',
            phone: '',
            isDefault: false
        })
        setIsModalOpen(true)
    }

    const handleEditAddress = (addressId) => {
        const address = addresses.find(addr => addr.id === addressId)
        if (address) {
            setEditingAddressId(addressId)
            // Remove +84 prefix for display
            const phoneDisplay = address.phone.startsWith('+84') ? address.phone.substring(3) : address.phone
            setAddressForm({
                country: address.country || 'Việt Nam',
                fullName: address.fullName || '',
                address: address.address || '',
                city: address.city || '',
                phone: phoneDisplay,
                isDefault: address.isDefault || false
            })
            setIsModalOpen(true)
        }
    }

    const handleCloseModal = () => {
        setIsModalOpen(false)
        setEditingAddressId(null)
        // Reset form
        setAddressForm({
            country: 'Việt Nam',
            fullName: '',
            address: '',
            city: '',
            phone: '',
            isDefault: false
        })
    }

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target
        setAddressForm(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }))
    }

    const handleSaveAddress = () => {
        // Validate required fields
        if (!addressForm.fullName.trim() || !addressForm.address.trim() || !addressForm.city.trim() || !addressForm.phone.trim()) {
            alert('Vui lòng điền đầy đủ thông tin')
            return
        }

        // Format phone number
        const formattedPhone = addressForm.phone.startsWith('+84') ? addressForm.phone : `+84${addressForm.phone.replace(/^0/, '')}`

        if (editingAddressId) {
            // Update existing address
            const updatedAddress = {
                id: editingAddressId,
                ...addressForm,
                phone: formattedPhone
            }

            // If this is default, unset other defaults
            if (updatedAddress.isDefault) {
                setAddresses(prev => prev.map(addr => ({ ...addr, isDefault: false })))
            }

            // Update address in list
            setAddresses(prev => prev.map(addr =>
                addr.id === editingAddressId ? updatedAddress : addr
            ))

            // Save to localStorage
            const savedAddresses = JSON.parse(localStorage.getItem('userAddresses') || '[]')
            const updatedAddresses = savedAddresses.map(addr =>
                addr.id === editingAddressId ? updatedAddress : addr
            )
            localStorage.setItem('userAddresses', JSON.stringify(updatedAddresses))
        } else {
            // Create new address
            const newAddress = {
                id: Date.now(),
                ...addressForm,
                phone: formattedPhone
            }

            // If this is default, unset other defaults
            if (newAddress.isDefault) {
                setAddresses(prev => prev.map(addr => ({ ...addr, isDefault: false })))
            }

            // Add to addresses list
            setAddresses(prev => [...prev, newAddress])

            // Save to localStorage
            const savedAddresses = JSON.parse(localStorage.getItem('userAddresses') || '[]')
            savedAddresses.push(newAddress)
            localStorage.setItem('userAddresses', JSON.stringify(savedAddresses))
        }

        // Close modal
        handleCloseModal()
    }

    const handleDeleteAddress = () => {
        if (!editingAddressId) return

        if (window.confirm('Bạn có chắc chắn muốn xóa địa chỉ này?')) {
            const newAddresses = addresses.filter(addr => addr.id !== editingAddressId)
            setAddresses(newAddresses)
            localStorage.setItem('userAddresses', JSON.stringify(newAddresses))
            handleCloseModal()
        }
    }

    const handleModalBackdropClick = (e) => {
        if (e.target === e.currentTarget) {
            handleCloseModal()
        }
    }

    return (
        <div className="ho-so-page">
            <div className="ho-so-container">
                <h1 className="ho-so-title">Hồ sơ</h1>

                <div className="ho-so-content">
                    {/* First Card - User Information */}
                    <div className="ho-so-card">
                        <div className="ho-so-info-row">
                            <span className="ho-so-label">Tên</span>
                            {isEditingName ? (
                                <div className="ho-so-edit-group">
                                    <input
                                        type="text"
                                        className="ho-so-edit-input"
                                        value={editedName}
                                        onChange={(e) => setEditedName(e.target.value)}
                                        autoFocus
                                    />
                                    <button
                                        className="ho-so-save-btn"
                                        onClick={handleSaveName}
                                    >
                                        Lưu
                                    </button>
                                    <button
                                        className="ho-so-cancel-btn"
                                        onClick={handleCancelEdit}
                                    >
                                        Hủy
                                    </button>
                                </div>
                            ) : (
                                <div className="ho-so-info-value">
                                    <span>{userInfo.name || 'Chưa có tên'}</span>
                                    <button
                                        className="ho-so-edit-icon"
                                        onClick={handleEditName}
                                        title="Chỉnh sửa"
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="ho-so-info-row">
                            <span className="ho-so-label">Email</span>
                            <span className="ho-so-info-value-text">{userInfo.email}</span>
                        </div>
                    </div>

                    {/* Second Card - Address Information */}
                    <div className="ho-so-card">
                        <div className="ho-so-info-row">
                            <span className="ho-so-label">Địa chỉ</span>
                            <button
                                className="ho-so-add-btn"
                                onClick={handleAddAddress}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M12 5v14M5 12h14" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                <span>Thêm</span>
                            </button>
                        </div>
                        {addresses.length === 0 ? (
                            <div className="ho-so-address-empty">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <circle cx="12" cy="12" r="10" stroke="#9ca3af" strokeWidth="2" />
                                    <path d="M12 8v4M12 16h.01" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" />
                                </svg>
                                <span>Chưa thêm địa chỉ nào</span>
                            </div>
                        ) : (
                            <div className="ho-so-address-list">
                                {addresses.map((address) => (
                                    <div key={address.id} className="ho-so-address-item">
                                        <div className="ho-so-address-header">
                                            {address.isDefault && (
                                                <span className="ho-so-address-default-label">Địa chỉ mặc định</span>
                                            )}
                                            <button
                                                className="ho-so-address-edit-btn"
                                                title="Chỉnh sửa"
                                                onClick={() => handleEditAddress(address.id)}
                                            >
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                </svg>
                                            </button>
                                        </div>
                                        <div className="ho-so-address-details">
                                            <p>{address.fullName}</p>
                                            <p>{address.city}</p>
                                            <p>{address.address}</p>
                                            <p>{address.country}</p>
                                            <p>{address.phone}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal Thêm địa chỉ */}
            {isModalOpen && (
                <div className="ho-so-modal-backdrop" onClick={handleModalBackdropClick}>
                    <div className="ho-so-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="ho-so-modal-header">
                            <h2 className="ho-so-modal-title">{editingAddressId ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ'}</h2>
                            <button className="ho-so-modal-close" onClick={handleCloseModal}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M18 6L6 18M6 6l12 12" stroke="#000000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </button>
                        </div>

                        <div className="ho-so-modal-content">
                            <div className="ho-so-modal-checkbox">
                                <input
                                    type="checkbox"
                                    id="isDefault"
                                    name="isDefault"
                                    checked={addressForm.isDefault}
                                    onChange={handleInputChange}
                                />
                                <label htmlFor="isDefault">Đây là địa chỉ mặc định của tôi</label>
                            </div>

                            <div className="ho-so-modal-form">
                                <div className="ho-so-form-row">
                                    <div className="ho-so-form-group ho-so-form-group-full">
                                        <label>Quốc gia/khu vực</label>
                                        <div className="ho-so-select-wrapper">
                                            <select
                                                name="country"
                                                value={addressForm.country}
                                                onChange={handleInputChange}
                                                className="ho-so-form-input"
                                            >
                                                <option value="Việt Nam">Việt Nam</option>
                                            </select>
                                            <svg className="ho-so-select-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <path d="M6 9l6 6 6-6" stroke="#000000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>

                                <div className="ho-so-form-row">
                                    <div className="ho-so-form-group ho-so-form-group-full">
                                        <label>Họ và Tên</label>
                                        <input
                                            type="text"
                                            name="fullName"
                                            value={addressForm.fullName}
                                            onChange={handleInputChange}
                                            placeholder="Họ và Tên"
                                            className="ho-so-form-input"
                                        />
                                    </div>
                                </div>

                                <div className="ho-so-form-row">
                                    <div className="ho-so-form-group ho-so-form-group-full">
                                        <label>Địa chỉ</label>
                                        <input
                                            type="text"
                                            name="address"
                                            value={addressForm.address}
                                            onChange={handleInputChange}
                                            placeholder="Địa chỉ"
                                            className="ho-so-form-input"
                                        />
                                    </div>
                                </div>

                                <div className="ho-so-form-row">
                                    <div className="ho-so-form-group ho-so-form-group-full">
                                        <label>Thành phố</label>
                                        <input
                                            type="text"
                                            name="city"
                                            value={addressForm.city}
                                            onChange={handleInputChange}
                                            placeholder="Thành phố"
                                            className="ho-so-form-input"
                                        />
                                    </div>
                                </div>

                                <div className="ho-so-form-row">
                                    <div className="ho-so-form-group ho-so-form-group-full">
                                        <label>Điện thoại</label>
                                        <input
                                            type="tel"
                                            name="phone"
                                            value={addressForm.phone}
                                            onChange={handleInputChange}
                                            placeholder="Điện thoại"
                                            className="ho-so-form-input"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="ho-so-modal-footer">
                            {editingAddressId && (
                                <button className="ho-so-modal-delete" onClick={handleDeleteAddress}>
                                    Xóa
                                </button>
                            )}
                            <div className="ho-so-modal-footer-right">
                                <button className="ho-so-modal-cancel" onClick={handleCloseModal}>
                                    Hủy
                                </button>
                                <button className="ho-so-modal-save" onClick={handleSaveAddress}>
                                    Lưu
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default HoSo


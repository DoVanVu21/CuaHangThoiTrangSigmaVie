import React, { useState, useRef, useEffect, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShopContext } from '../../Context/ShopContext'
import OutfitCard from '../OutfitCard/OutfitCard'
import './Chatbot.css'

const Chatbot = () => {
    const navigate = useNavigate()
    const { addToCart } = useContext(ShopContext)
    const [isOpen, setIsOpen] = useState(false)
    const [messages, setMessages] = useState([
        {
            type: 'ai',
            content: 'Chào bạn, cửa hàng thời trang Sigma Vie có thể hỗ trợ gì cho bạn hôm nay? Bạn đang quan tâm đến sản phẩm dành cho Nam hay Nữ, chương trình khuyến mãi hay cần tư vấn về dịch vụ?',
            timestamp: new Date()
        }
    ])
    const [inputMessage, setInputMessage] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const messagesEndRef = useRef(null)
    const inputRef = useRef(null)

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus()
        }
    }, [isOpen])

    const handleSendMessage = async () => {
        if (!inputMessage.trim() || isLoading) return

        const userMessage = {
            type: 'user',
            content: inputMessage,
            timestamp: new Date()
        }

        setMessages(prev => [...prev, userMessage])
        const currentInput = inputMessage.trim()
        setInputMessage('')
        setIsLoading(true)

        try {
            // TẠM TẮT: Tính năng AI outfit suggestions đã được tắt để nghiên cứu
            // Gọi trực tiếp endpoint chat thường
            const response = await fetch('http://localhost:4000/chatbot/message', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    message: currentInput,
                    conversationHistory: messages.slice(-5).map(m => ({
                        role: m.type === 'user' ? 'user' : 'assistant',
                        content: m.content
                    }))
                })
            })

            const data = await response.json()

            if (data.success) {
                if (data.isMultiple && Array.isArray(data.response)) {
                    const firstMessage = {
                        type: 'ai',
                        content: data.response[0],
                        timestamp: new Date()
                    }
                    setMessages(prev => [...prev, firstMessage])

                    if (data.response.length > 1) {
                        setTimeout(() => {
                            const secondMessage = {
                                type: 'ai',
                                content: data.response[1],
                                timestamp: new Date()
                            }
                            setMessages(prev => [...prev, secondMessage])
                        }, 2000)
                    }
                } else {
                    const aiMessage = {
                        type: 'ai',
                        content: data.response,
                        timestamp: new Date()
                    }
                    setMessages(prev => [...prev, aiMessage])
                }
            } else {
                const errorMessage = {
                    type: 'ai',
                    content: 'Xin lỗi, tôi gặp sự cố. Vui lòng thử lại sau.',
                    timestamp: new Date()
                }
                setMessages(prev => [...prev, errorMessage])
            }
        } catch (error) {
            console.error('Chatbot error:', error)
            const errorMessage = {
                type: 'ai',
                content: 'Xin lỗi, có lỗi xảy ra. Vui lòng thử lại sau.',
                timestamp: new Date()
            }
            setMessages(prev => [...prev, errorMessage])
        } finally {
            setIsLoading(false)
        }
    }

    const handleQuickReply = async (value) => {
        // TẠM TẮT: Tính năng quick reply cho outfit đã được tắt
        // Chuyển value vào input và gửi như tin nhắn thường
        setInputMessage(value)
        // Auto send sau một chút
        setTimeout(() => {
            handleSendMessage()
        }, 100)
    }

    const handleAddAllToCart = (items) => {
        items.forEach(item => {
            const productId = item.id || item.productId
            if (productId) {
                addToCart(productId, 'M', 1)
            }
        })
        alert(`Đã thêm ${items.length} sản phẩm vào giỏ hàng!`)
    }

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSendMessage()
        }
    }

    const formatTime = (date) => {
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        return `${hours}:${minutes}:${String(date.getSeconds()).padStart(2, '0')}`
    }

    return (
        <div className="chatbot-container">
            {/* Chat Button - Floating Circle */}
            {!isOpen && (
                <button
                    className="chatbot-toggle-btn"
                    onClick={() => setIsOpen(true)}
                    aria-label="Mở chat tư vấn"
                >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M20 2H4C2.9 2 2 2.9 2 4V22L6 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2ZM20 16H6L4 18V4H20V16Z" fill="currentColor" />
                        <path d="M7 9H17V11H7V9ZM7 12H14V14H7V12Z" fill="currentColor" />
                    </svg>
                </button>
            )}

            {/* Chat Window */}
            {isOpen && (
                <div className="chatbot-window">
                    {/* Header */}
                    <div className="chatbot-header">
                        <div className="chatbot-header-left">
                            <div className="chatbot-logo">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    {/* Shield with Y */}
                                    <path d="M12 2L4 5V11C4 16.55 7.16 21.74 12 23C16.84 21.74 20 16.55 20 11V5L12 2Z" fill="currentColor" opacity="0.9" />
                                    <path d="M12 7L9 10H11V14H13V10H15L12 7Z" fill="white" />
                                </svg>
                            </div>
                            <div className="chatbot-header-info">
                                <h3>Stylist AI Tư Vấn</h3>
                            </div>
                        </div>
                        <button
                            className="chatbot-close-btn"
                            onClick={() => setIsOpen(false)}
                            aria-label="Đóng chat"
                        >
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="chatbot-messages">
                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={`chatbot-message ${message.type === 'user' ? 'user-message' : 'ai-message'}`}
                            >
                                {message.type === 'outfits' ? (
                                    <div className="outfits-container">
                                        {message.outfits && message.outfits.map((outfit, idx) => (
                                            <OutfitCard
                                                key={idx}
                                                outfit={outfit}
                                                onAddAllToCart={handleAddAllToCart}
                                            />
                                        ))}
                                        {message.tips && (
                                            <div className="styling-tips">
                                                <h4>💡 Styling Tips:</h4>
                                                <p>{message.tips}</p>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <div className="message-content">
                                            {message.type === 'ai' ? (
                                                <div style={{ whiteSpace: 'pre-line' }}>
                                                    {message.content.split('\n').map((line, lineIndex) => {
                                                        // Parse markdown links [text](url)
                                                        const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
                                                        const parts = [];
                                                        let lastIndex = 0;
                                                        let match;

                                                        while ((match = linkRegex.exec(line)) !== null) {
                                                            if (match.index > lastIndex) {
                                                                parts.push(line.substring(lastIndex, match.index));
                                                            }

                                                            const linkUrl = match[2];
                                                            const linkText = match[1];

                                                            // Parse URL để lấy product ID nếu là link sản phẩm
                                                            const handleLinkClick = (e) => {
                                                                e.preventDefault();

                                                                try {
                                                                    // Kiểm tra xem có phải là link sản phẩm không
                                                                    // Format: http://localhost:3000/Sản Phẩm/123 hoặc /Sản Phẩm/123
                                                                    // Regex match cả URL đầy đủ và relative path
                                                                    const productMatch = linkUrl.match(/(?:https?:\/\/[^\/]+)?\/Sản Phẩm\/(\d+)/i) ||
                                                                        linkUrl.match(/(?:https?:\/\/[^\/]+)?\/San Pham\/(\d+)/i) ||
                                                                        linkUrl.match(/(?:https?:\/\/[^\/]+)?\/product\/(\d+)/i);

                                                                    if (productMatch && productMatch[1]) {
                                                                        // Chuyển hướng đến trang chi tiết sản phẩm
                                                                        const productId = productMatch[1];
                                                                        navigate(`/Sản Phẩm/${productId}`);
                                                                        window.scrollTo(0, 0); // Scroll lên đầu trang
                                                                        setIsOpen(false); // Đóng chatbox sau khi chuyển hướng
                                                                    } else if (linkUrl.startsWith('http://') || linkUrl.startsWith('https://')) {
                                                                        // External link - mở tab mới
                                                                        window.open(linkUrl, '_blank', 'noopener,noreferrer');
                                                                    } else {
                                                                        // Internal link khác - dùng navigate
                                                                        navigate(linkUrl);
                                                                        window.scrollTo(0, 0);
                                                                    }
                                                                } catch (error) {
                                                                    console.error('Error handling link click:', error);
                                                                    // Fallback: mở link như bình thường
                                                                    if (linkUrl.startsWith('http://') || linkUrl.startsWith('https://')) {
                                                                        window.open(linkUrl, '_blank', 'noopener,noreferrer');
                                                                    } else {
                                                                        navigate(linkUrl);
                                                                    }
                                                                }
                                                            };

                                                            parts.push(
                                                                <a
                                                                    key={`link-${lineIndex}-${match.index}`}
                                                                    href={linkUrl}
                                                                    style={{
                                                                        color: '#667eea',
                                                                        textDecoration: 'underline',
                                                                        fontWeight: '600',
                                                                        cursor: 'pointer'
                                                                    }}
                                                                    onClick={handleLinkClick}
                                                                >
                                                                    {linkText}
                                                                </a>
                                                            );
                                                            lastIndex = match.index + match[0].length;
                                                        }
                                                        if (lastIndex < line.length) {
                                                            parts.push(line.substring(lastIndex));
                                                        }

                                                        if (parts.length === 0) {
                                                            parts.push(line);
                                                        }

                                                        const processedParts = parts.map((part, partIndex) => {
                                                            if (typeof part === 'string') {
                                                                const boldRegex = /\*\*([^*]+)\*\*/g;
                                                                const boldParts = [];
                                                                let boldLastIndex = 0;
                                                                let boldMatch;

                                                                while ((boldMatch = boldRegex.exec(part)) !== null) {
                                                                    if (boldMatch.index > boldLastIndex) {
                                                                        boldParts.push(part.substring(boldLastIndex, boldMatch.index));
                                                                    }
                                                                    boldParts.push(
                                                                        <strong key={`bold-${lineIndex}-${partIndex}-${boldMatch.index}`}>
                                                                            {boldMatch[1]}
                                                                        </strong>
                                                                    );
                                                                    boldLastIndex = boldMatch.index + boldMatch[0].length;
                                                                }
                                                                if (boldLastIndex < part.length) {
                                                                    boldParts.push(part.substring(boldLastIndex));
                                                                }
                                                                return boldParts.length > 0 ? boldParts : part;
                                                            }
                                                            return part;
                                                        });

                                                        return (
                                                            <div key={lineIndex} style={{ marginBottom: '4px' }}>
                                                                {processedParts}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                message.content
                                            )}
                                        </div>
                                        {message.quickReplies && (
                                            <div className="quick-replies">
                                                {message.quickReplies.map((reply, idx) => (
                                                    <button
                                                        key={idx}
                                                        onClick={() => handleQuickReply(reply.value)}
                                                        className="quick-reply-btn"
                                                    >
                                                        {reply.label}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        <div className="message-time">
                                            {formatTime(message.timestamp)}
                                        </div>
                                    </>
                                )}
                            </div>
                        ))}
                        {isLoading && (
                            <div className="chatbot-message ai-message">
                                <div className="message-content">
                                    <div className="typing-indicator">
                                        <span></span>
                                        <span></span>
                                        <span></span>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <div className="chatbot-input-container">
                        <button className="chatbot-input-icon" aria-label="Emoji">
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M10 18C14.4183 18 18 14.4183 18 10C18 5.58172 14.4183 2 10 2C5.58172 2 2 5.58172 2 10C2 14.4183 5.58172 18 10 18Z" stroke="currentColor" strokeWidth="1.5" />
                                <path d="M7 8C7.55228 8 8 7.55228 8 7C8 6.44772 7.55228 6 7 6C6.44772 6 6 6.44772 6 7C6 7.55228 6.44772 8 7 8Z" fill="currentColor" />
                                <path d="M13 8C13.5523 8 14 7.55228 14 7C14 6.44772 13.5523 6 13 6C12.4477 6 12 6.44772 12 7C12 7.55228 12.4477 8 13 8Z" fill="currentColor" />
                                <path d="M7 12C7 13 8.5 14 10 14C11.5 14 13 13 13 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                        </button>
                        <input
                            ref={inputRef}
                            type="text"
                            className="chatbot-input"
                            placeholder="Send a message"
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            onKeyPress={handleKeyPress}
                            disabled={isLoading}
                        />
                        <button className="chatbot-input-icon" aria-label="Camera">
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M17 6H13L11 4H9L7 6H3C2.44772 6 2 6.44772 2 7V15C2 15.5523 2.44772 16 3 16H17C17.5523 16 18 15.5523 18 15V7C18 6.44772 17.5523 6 17 6Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M10 13C11.6569 13 13 11.6569 13 10C13 8.34315 11.6569 7 10 7C8.34315 7 7 8.34315 7 10C7 11.6569 8.34315 13 10 13Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                        <button
                            className="chatbot-send-btn"
                            onClick={handleSendMessage}
                            disabled={!inputMessage.trim() || isLoading}
                            aria-label="Gửi tin nhắn"
                        >
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M18 2L9 11M18 2L12 18L9 11M18 2L2 8L9 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Chatbot
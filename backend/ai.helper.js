const OpenAI = require('openai');

// Khởi tạo OpenAI client (chỉ khi có API key)
let openai = null;
const openaiApiKey = process.env.OPENAI_API_KEY;

// Debug: Kiểm tra xem có API key không (không log ra giá trị thực)
if (openaiApiKey &&
    openaiApiKey !== 'YOUR_OPENAI_API_KEY' &&
    openaiApiKey.trim() !== '' &&
    openaiApiKey.startsWith('sk-')) { // OpenAI API key thường bắt đầu bằng "sk-"
    try {
        openai = new OpenAI({
            apiKey: openaiApiKey
        });
        console.log('✅ OpenAI client initialized in ai.helper.js');
    } catch (error) {
        console.error('❌ Error initializing OpenAI client:', error.message);
        console.log('⚠️ AI features will be limited.');
    }
} else {
    if (!openaiApiKey) {
        console.log('⚠️ OPENAI_API_KEY not found in .env file.');
    } else if (openaiApiKey === 'YOUR_OPENAI_API_KEY' || openaiApiKey.trim() === '') {
        console.log('⚠️ OPENAI_API_KEY is empty or set to placeholder value.');
    } else if (!openaiApiKey.startsWith('sk-')) {
        console.log('⚠️ OPENAI_API_KEY format seems incorrect (should start with "sk-").');
    }
    console.log('💡 To enable AI features, add OPENAI_API_KEY=sk-your-key-here to .env file');
    console.log('⚠️ AI features will be limited (keyword-based fallback only).');
}

/**
 * Chatbot tư vấn sản phẩm
 * @param {String} userMessage - Tin nhắn từ người dùng
 * @param {Array} conversationHistory - Lịch sử hội thoại
 * @param {Array} products - Danh sách sản phẩm có sẵn
 * @returns {Promise<String>} - Phản hồi từ AI
 */
async function chatbotConsultant(userMessage, conversationHistory = [], products = []) {
    if (!openai) {
        throw new Error('OpenAI API key not configured. Please add OPENAI_API_KEY to .env file.');
    }

    try {
        // Tạo context về sản phẩm
        const productsContext = products.length > 0
            ? `\n\nDanh sách sản phẩm hiện có:\n${products.map(p =>
                `- ${p.name}: ${p.new_price || p.price}đ${p.description ? ` - ${p.description}` : ''}`
            ).join('\n')}`
            : '';

        const systemMessage = {
            role: "system",
            content: `Bạn là trợ lý tư vấn thời trang thông minh và thân thiện của một cửa hàng thời trang trực tuyến. 
            
Nhiệm vụ của bạn:
- Tư vấn sản phẩm phù hợp với nhu cầu khách hàng
- Gợi ý phối đồ, xu hướng thời trang
- Trả lời câu hỏi về sản phẩm, giá cả, chất liệu
- Luôn lịch sự, nhiệt tình và hữu ích
- Trả lời ngắn gọn, súc tích (2-4 câu)
${productsContext}`
        };

        const messages = [
            systemMessage,
            ...conversationHistory,
            { role: "user", content: userMessage }
        ];

        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: messages,
            max_tokens: 300,
            temperature: 0.7
        });

        return response.choices[0].message.content;
    } catch (error) {
        console.error('Chatbot error:', error);
        throw new Error('Lỗi khi xử lý tin nhắn: ' + error.message);
    }
}

/**
 * Gợi ý sản phẩm thông minh
 * @param {Object} userPreferences - Sở thích người dùng
 * @param {Array} products - Danh sách sản phẩm
 * @returns {Promise<Array>} - Danh sách sản phẩm được gợi ý
 */
async function smartProductRecommendation(userPreferences, products) {
    try {
        const prompt = `Dựa trên thông tin sau, hãy gợi ý 5 sản phẩm phù hợp nhất:

Sở thích khách hàng:
- Phong cách: ${userPreferences.style || 'không xác định'}
- Ngân sách: ${userPreferences.budget || 'không giới hạn'}
- Dịp sử dụng: ${userPreferences.occasion || 'hàng ngày'}
- Màu sắc yêu thích: ${userPreferences.color || 'không ràng buộc'}

Danh sách sản phẩm:
${products.map((p, idx) => `${idx + 1}. ${p.name} - ${p.price}đ - ${p.category || 'N/A'}`).join('\n')}

Hãy trả về CHỈ danh sách số thứ tự của 5 sản phẩm phù hợp nhất, cách nhau bởi dấu phẩy (ví dụ: 1,3,5,7,9).
Chỉ trả về các số, không giải thích thêm.`;

        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: prompt }],
            max_tokens: 50,
            temperature: 0.3
        });

        const recommendedIndices = response.choices[0].message.content
            .trim()
            .split(',')
            .map(n => parseInt(n.trim()) - 1)
            .filter(idx => idx >= 0 && idx < products.length);

        return recommendedIndices.map(idx => products[idx]);
    } catch (error) {
        console.error('Recommendation error:', error);
        throw new Error('Lỗi khi tạo gợi ý: ' + error.message);
    }
}

/**
 * Tạo mô tả sản phẩm tự động
 * @param {Object} productInfo - Thông tin sản phẩm
 * @returns {Promise<String>} - Mô tả sản phẩm
 */
async function generateProductDescription(productInfo) {
    try {
        const prompt = `Tạo mô tả sản phẩm hấp dẫn, chuyên nghiệp cho:

Tên sản phẩm: ${productInfo.name}
Danh mục: ${productInfo.category || 'Thời trang'}
Giá: ${productInfo.price}đ
Chất liệu: ${productInfo.material || 'Chất liệu cao cấp'}
Màu sắc: ${productInfo.color || 'Đa dạng'}

Yêu cầu:
- Mô tả ngắn gọn, súc tích (3-4 câu)
- Nhấn mạnh ưu điểm, đặc điểm nổi bật
- Phù hợp với khách hàng Việt Nam
- Tạo cảm giác muốn mua`;

        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: prompt }],
            max_tokens: 200,
            temperature: 0.8
        });

        return response.choices[0].message.content.trim();
    } catch (error) {
        console.error('Description generation error:', error);
        throw new Error('Lỗi khi tạo mô tả: ' + error.message);
    }
}

/**
 * AI trả lời câu hỏi khách hàng
 * @param {String} question - Câu hỏi từ khách hàng
 * @param {Object} context - Ngữ cảnh (sản phẩm, đơn hàng, chính sách...)
 * @returns {Promise<String>} - Câu trả lời
 */
async function answerCustomerQuestion(question, context = {}) {
    try {
        const contextInfo = `
Thông tin cửa hàng:
- Chính sách đổi trả: ${context.returnPolicy || '7 ngày đổi trả miễn phí'}
- Phí vận chuyển: ${context.shippingFee || 'Miễn phí cho đơn từ 500k'}
- Thời gian giao hàng: ${context.deliveryTime || '2-5 ngày'}
- Phương thức thanh toán: ${context.paymentMethods || 'COD, Chuyển khoản, VNPAY'}
${context.productInfo ? `\nThông tin sản phẩm: ${JSON.stringify(context.productInfo)}` : ''}
`;

        const prompt = `Bạn là nhân viên chăm sóc khách hàng của cửa hàng thời trang.

${contextInfo}

Câu hỏi khách hàng: ${question}

Hãy trả lời một cách chuyên nghiệp, thân thiện và hữu ích (2-3 câu).`;

        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: prompt }],
            max_tokens: 200,
            temperature: 0.7
        });

        return response.choices[0].message.content.trim();
    } catch (error) {
        console.error('Answer question error:', error);
        throw new Error('Lỗi khi trả lời câu hỏi: ' + error.message);
    }
}

/**
 * Gợi ý outfit phối đồ dựa trên nhu cầu người dùng
 * @param {Object} userIntent - { occasion, style, budget, gender, preferences }
 * @param {Array} availableProducts - Danh sách sản phẩm từ DB
 * @returns {Promise<Object>} - { outfits: [], explanation: string, stylingTips: string }
 */
async function suggestOutfitCombinations(userIntent, availableProducts) {
    if (!openai) {
        return {
            success: false,
            error: 'OpenAI API key not configured. Please add OPENAI_API_KEY to .env file.',
            outfits: []
        };
    }

    try {
        const { occasion, style, budget, gender, colorPreference } = userIntent;

        // Lọc sản phẩm phù hợp
        const filteredProducts = filterProductsByIntent(availableProducts, userIntent);

        // Tạo prompt cho OpenAI
        const systemPrompt = `Bạn là chuyên gia tư vấn thời trang Việt Nam. 
        Nhiệm vụ: Gợi ý 2-3 BỘ OUTFIT HOÀN CHỈNH từ danh sách sản phẩm có sẵn.
        
        Mỗi outfit phải bao gồm:
        - 1 item UPPER (áo, áo khoác)
        - 1 item LOWER (quần, váy, hoặc đầm)
        - Accessories nếu có (giày, túi, phụ kiện)
        
        Response format JSON:
        {
            "outfits": [
                {
                    "name": "Tên outfit",
                    "totalPrice": số tiền,
                    "items": [
                        { "productId": id, "productName": tên, "price": giá, "role": "upper/lower/accessory" }
                    ],
                    "reasoning": "Giải thích tại sao outfit này phù hợp"
                }
            ],
            "generalTips": "Tips chung về cách phối đồ"
        }`;

        const userPrompt = `
        NHU CẦU:
        - Dịp: ${occasion || 'không xác định'}
        - Phong cách: ${style || 'bất kỳ'}
        - Budget tối đa: ${budget ? budget.toLocaleString() + ' VNĐ' : 'không giới hạn'}
        - Giới tính: ${gender || 'unisex'}
        - Màu ưa thích: ${colorPreference || 'bất kỳ'}
        
        SẢN PHẨM CÓ SẴN:
        ${JSON.stringify(filteredProducts.map(p => ({
            id: p.id,
            name: p.name,
            category: p.category,
            phan_loai: p.phan_loai,
            price: p.new_price,
            image: p.image
        })), null, 2)}
        
        Hãy gợi ý 2-3 outfit tốt nhất, đảm bảo mỗi outfit có đủ items để phối và tổng giá không vượt budget.
        `;

        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt }
            ],
            temperature: 0.7,
            response_format: { type: "json_object" }
        });

        const result = JSON.parse(completion.choices[0].message.content);

        // Enrich với thông tin đầy đủ từ DB
        const enrichedOutfits = enrichOutfitsWithProductData(result.outfits, availableProducts);

        return {
            success: true,
            outfits: enrichedOutfits,
            generalTips: result.generalTips
        };

    } catch (error) {
        console.error('Error suggesting outfits:', error);
        return {
            success: false,
            error: 'Không thể tạo gợi ý outfit lúc này',
            outfits: []
        };
    }
}

// Helper: Lọc sản phẩm theo ý định
function filterProductsByIntent(products, intent) {
    return products.filter(p => {
        if (!p.available) return false;
        if (intent.budget && p.new_price > intent.budget) return false;
        if (intent.gender && p.category !== intent.gender && p.category !== 'Unisex') return false;
        return true;
    });
}

// Helper: Làm giàu outfit với data đầy đủ
function enrichOutfitsWithProductData(outfits, allProducts) {
    return outfits.map(outfit => {
        const enrichedItems = outfit.items.map(item => {
            const fullProduct = allProducts.find(p => p.id === item.productId || p.id === parseInt(item.productId));
            if (fullProduct) {
                return {
                    ...item,
                    ...fullProduct,
                    role: item.role
                };
            }
            return item;
        });

        return {
            ...outfit,
            items: enrichedItems
        };
    });
}

// Helper: Phân tích intent từ câu hỏi tự nhiên
async function analyzeUserIntent(userMessage) {
    // Nếu không có OpenAI, dùng fallback đơn giản
    if (!openai) {
        const lowerMessage = userMessage.toLowerCase();
        const hasOutfitKeywords = lowerMessage.includes('outfit') ||
            lowerMessage.includes('bộ đồ') ||
            lowerMessage.includes('phối đồ') ||
            lowerMessage.includes('set đồ') ||
            (lowerMessage.includes('đi làm') && (lowerMessage.includes('gợi ý') || lowerMessage.includes('tư vấn') || lowerMessage.includes('cần'))) ||
            (lowerMessage.includes('dự tiệc') && (lowerMessage.includes('gợi ý') || lowerMessage.includes('tư vấn') || lowerMessage.includes('cần')));

        let occasion = null;
        let style = null;
        let gender = null;

        if (hasOutfitKeywords) {
            if (lowerMessage.includes('đi làm') || lowerMessage.includes('công sở')) occasion = 'đi làm';
            else if (lowerMessage.includes('dự tiệc') || lowerMessage.includes('tiệc')) occasion = 'dự tiệc';
            else if (lowerMessage.includes('đi chơi')) occasion = 'đi chơi';
            else if (lowerMessage.includes('hẹn hò')) occasion = 'hẹn hò';

            if (lowerMessage.includes('thanh lịch') || lowerMessage.includes('lịch sự')) style = 'thanh lịch';
            else if (lowerMessage.includes('tối giản') || lowerMessage.includes('đơn giản')) style = 'tối giản';
            else if (lowerMessage.includes('năng động')) style = 'năng động';
            else if (lowerMessage.includes('nữ tính')) style = 'nữ tính';

            if (lowerMessage.includes('cho nữ') || lowerMessage.includes('nữ')) gender = 'Nữ';
            else if (lowerMessage.includes('cho nam') || lowerMessage.includes('nam')) gender = 'Nam';
        }

        return {
            hasOutfitIntent: hasOutfitKeywords,
            occasion,
            style,
            budget: null,
            gender,
            colorPreference: null
        };
    }

    try {
        const prompt = `Bạn là AI phân tích intent về thời trang. Phân tích câu hỏi của user và xác định xem họ có muốn gợi ý OUTFIT (bộ đồ hoàn chỉnh) không.

QUAN TRỌNG: Nếu câu hỏi chứa các từ khóa sau, hãy đặt hasOutfitIntent = true:
- "outfit", "bộ đồ", "phối đồ", "set đồ", "combo"
- "đi làm", "đi chơi", "dự tiệc", "hẹn hò", "casual", "công sở"
- "gợi ý", "tư vấn" kèm theo dịp sử dụng
- "cho nữ", "cho nam" kèm theo dịp

Ví dụ có hasOutfitIntent = true:
- "Tôi cần outfit đi làm thanh lịch"
- "Outfit dự tiệc cho nữ"
- "Gợi ý bộ đồ đi chơi"
- "Phối đồ đi làm"

Ví dụ có hasOutfitIntent = false:
- "Áo thun giá bao nhiêu"
- "Có áo sơ mi không"
- "Size M là bao nhiêu"

User: "${userMessage}"

Trả về JSON với format:
{
    "hasOutfitIntent": true/false,
    "occasion": "đi làm" | "đi chơi" | "dự tiệc" | "hẹn hò" | "casual" | "công sở" | null,
    "style": "tối giản" | "thanh lịch" | "năng động" | "nữ tính" | "streetwear" | "chuyên nghiệp" | null,
    "budget": số hoặc null (ví dụ: 1000000 cho 1 triệu),
    "gender": "Nam" | "Nữ" | null,
    "colorPreference": màu sắc hoặc null,
    "additionalInfo": thông tin khác
}`;

        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.3,
            response_format: { type: "json_object" }
        });

        const result = JSON.parse(completion.choices[0].message.content);
        return result;
    } catch (error) {
        console.error('Error analyzing intent:', error);
        // Fallback: Kiểm tra từ khóa đơn giản
        const lowerMessage = userMessage.toLowerCase();
        const hasOutfitKeywords = lowerMessage.includes('outfit') ||
            lowerMessage.includes('bộ đồ') ||
            lowerMessage.includes('phối đồ') ||
            lowerMessage.includes('set đồ') ||
            (lowerMessage.includes('đi làm') && (lowerMessage.includes('gợi ý') || lowerMessage.includes('tư vấn'))) ||
            (lowerMessage.includes('dự tiệc') && (lowerMessage.includes('gợi ý') || lowerMessage.includes('tư vấn')));

        return {
            hasOutfitIntent: hasOutfitKeywords,
            occasion: null,
            style: null,
            budget: null,
            gender: null,
            colorPreference: null
        };
    }
}

module.exports = {
    chatbotConsultant,
    smartProductRecommendation,
    generateProductDescription,
    answerCustomerQuestion,
    suggestOutfitCombinations,
    analyzeUserIntent
};
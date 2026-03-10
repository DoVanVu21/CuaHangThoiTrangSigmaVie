require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');

// Schema sản phẩm
const SanphamSchema = new mongoose.Schema({
    id: Number,
    name: String,
    image: String,
    images: [String],
    category: String,
    new_price: Number,
    old_price: Number,
    date: Date,
    available: Boolean,
    phan_loai: String,
    stock: { type: Number, default: 0 }
});

const Sanpham = mongoose.model('Sanpham', SanphamSchema);

// Hàm random số từ min đến max
function randomStock(min = 8, max = 10) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function updateAllStock() {
    try {
        // Kết nối MongoDB
        const mongoUri = process.env.MONGO_URI || "mongodb+srv://dovanvu:Dovanvu2174@cluster0.yngti7y.mongodb.net/ThuongMaiDienTu";

        console.log('🔌 Đang kết nối MongoDB...');
        await mongoose.connect(mongoUri);
        console.log('✅ Đã kết nối MongoDB thành công!\n');

        // Lấy tất cả sản phẩm
        const products = await Sanpham.find({});
        console.log(`📦 Tìm thấy ${products.length} sản phẩm\n`);

        let updated = 0;

        // Cập nhật từng sản phẩm
        for (const product of products) {
            const newStock = randomStock(8, 10);

            await Sanpham.updateOne(
                { _id: product._id },
                { $set: { stock: newStock } }
            );

            console.log(`✅ ID ${product.id}: ${product.name.substring(0, 40)}... → Stock: ${newStock}`);
            updated++;
        }

        console.log(`\n🎉 Hoàn thành! Đã cập nhật ${updated} sản phẩm với stock từ 8-10`);

    } catch (error) {
        console.error('❌ Lỗi:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('\n🔌 Đã ngắt kết nối MongoDB');
    }
}

// Chạy script
updateAllStock();


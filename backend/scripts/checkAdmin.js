require('dotenv').config();
const mongoose = require('mongoose');

// Simple User schema
const userSchema = new mongoose.Schema({
    name: String,
    email: String,
    password: String,
    phone: String,
    role: String,
    isActive: Boolean,
    createdAt: Date,
    updatedAt: Date
});

const User = mongoose.model('User', userSchema);

const checkAdminAccount = async () => {
    try {
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI || "mongodb+srv://dovanvu:Dovanvu2174@cluster0.yngti7y.mongodb.net/ThuongMaiDienTu");
        console.log('✅ Connected to MongoDB');

        // Tìm tất cả admin accounts
        const admins = await User.find({ role: 'admin' });

        console.log('👨‍💼 ===== ADMIN ACCOUNTS FOUND =====');
        console.log(`📊 Total admin accounts: ${admins.length}`);
        console.log('');

        admins.forEach((admin, index) => {
            console.log(`👤 Admin #${index + 1}:`);
            console.log(`   📧 Email: ${admin.email}`);
            console.log(`   👤 Name: ${admin.name}`);
            console.log(`   📱 Phone: ${admin.phone || 'N/A'}`);
            console.log(`   ✅ Active: ${admin.isActive ? 'Yes' : 'No'}`);
            console.log(`   📅 Created: ${admin.createdAt}`);
            console.log('');
        });

        if (admins.length === 0) {
            console.log('⚠️  No admin accounts found!');
            console.log('💡 You may need to create one manually.');
        } else {
            console.log('🎉 You can login with any of the above admin accounts!');
            console.log('🔑 Default password is usually: Admin@123456');
        }

    } catch (error) {
        console.error('❌ Error checking admin accounts:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
        process.exit(0);
    }
};

console.log('🔍 Checking existing admin accounts...');
checkAdminAccount();

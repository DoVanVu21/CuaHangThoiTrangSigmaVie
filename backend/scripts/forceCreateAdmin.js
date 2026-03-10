require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const createAdminDirectly = async () => {
    try {
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI || "mongodb+srv://dovanvu:Dovanvu2174@cluster0.yngti7y.mongodb.net/ThuongMaiDienTu");
        console.log('✅ Connected to MongoDB');

        // Sử dụng collection trực tiếp
        const db = mongoose.connection.db;
        const usersCollection = db.collection('users');

        // Xóa admin cũ nếu có
        await usersCollection.deleteOne({ email: 'admin@sigmavie.com' });
        console.log('🗑️  Removed old admin account (if exists)');

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('Admin@123456', salt);

        // Tạo admin mới trực tiếp
        const adminData = {
            name: 'Super Admin',
            email: 'admin@sigmavie.com',
            password: hashedPassword,
            role: 'admin',
            cartData: {},
            isActive: true,
            date: new Date()
        };

        const result = await usersCollection.insertOne(adminData);

        console.log('🎉 ===== ADMIN CREATED SUCCESSFULLY! =====');
        console.log('📧 Email: admin@sigmavie.com');
        console.log('🔑 Password: Admin@123456');
        console.log('👤 Role: admin');
        console.log('🆔 ID:', result.insertedId);
        console.log('✅ Status: Active');
        console.log('==========================================');

        // Verify admin was created
        const createdAdmin = await usersCollection.findOne({ email: 'admin@sigmavie.com' });
        console.log('');
        console.log('🔍 Verification:');
        console.log('   Email:', createdAdmin.email);
        console.log('   Role:', createdAdmin.role);
        console.log('   Active:', createdAdmin.isActive);
        console.log('');
        console.log('🚀 You can now login with:');
        console.log('   Email: admin@sigmavie.com');
        console.log('   Password: Admin@123456');

    } catch (error) {
        console.error('❌ Error creating admin:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
        process.exit(0);
    }
};

console.log('🚀 Force creating admin account...');
createAdminDirectly();


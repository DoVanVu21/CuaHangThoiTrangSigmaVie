require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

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

const resetAdminPassword = async () => {
    try {
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI || "mongodb+srv://dovanvu:Dovanvu2174@cluster0.yngti7y.mongodb.net/ThuongMaiDienTu");
        console.log('✅ Connected to MongoDB');

        // Tìm admin account
        const admin = await User.findOne({ email: 'admin@sigmavie.com' });

        if (!admin) {
            console.log('❌ Admin account not found!');
            console.log('💡 Creating new admin account...');

            // Tạo admin mới
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash('Admin@123456', salt);

            const newAdmin = await User.create({
                name: 'Super Admin',
                email: 'admin@sigmavie.com',
                password: hashedPassword,
                phone: '0384985984',
                role: 'admin',
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date()
            });

            console.log('🎉 New admin account created!');
            console.log('📧 Email: admin@sigmavie.com');
            console.log('🔑 Password: Admin@123456');

        } else {
            console.log('👤 Admin account found! Resetting password...');

            // Reset password
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash('Admin@123456', salt);

            admin.password = hashedPassword;
            admin.isActive = true;
            admin.updatedAt = new Date();
            await admin.save();

            console.log('🔄 Password reset successfully!');
            console.log('📧 Email: admin@sigmavie.com');
            console.log('🔑 New Password: Admin@123456');
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
        process.exit(0);
    }
};

console.log('🔄 Resetting admin password...');
resetAdminPassword();


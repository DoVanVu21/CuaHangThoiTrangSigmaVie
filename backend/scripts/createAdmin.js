require('dotenv').config();
const mongoose = require('mongoose');

// Simple User schema for admin creation
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        trim: true
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },
    cartData: {
        type: Object,
        default: {}
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Hash password before saving
const bcrypt = require('bcrypt');
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        next();
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

const User = mongoose.model('User', userSchema);

const createAdminAccount = async () => {
    try {
        // Kết nối database
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI || "mongodb+srv://dovanvu:Dovanvu2174@cluster0.yngti7y.mongodb.net/ThuongMaiDienTu");
        console.log('✅ Connected to MongoDB');

        // Kiểm tra admin đã tồn tại chưa
        const existingAdmin = await User.findOne({
            email: 'admin@sigmavie.com',
            role: 'admin'
        });

        if (existingAdmin) {
            console.log('⚠️  Admin account already exists!');
            console.log('📧 Email:', existingAdmin.email);
            console.log('👤 Role:', existingAdmin.role);
            console.log('📅 Created:', existingAdmin.createdAt);
            return;
        }

        // Tạo tài khoản admin mặc định
        const adminData = {
            name: 'Super Admin',
            email: 'admin@sigmavie.com',
            password: 'Admin@123456', // Sẽ được hash tự động
            phone: '0384985984',
            role: 'admin',
            isActive: true
        };

        console.log('🔨 Creating admin account...');
        const admin = await User.create(adminData);

        console.log('🎉 ===== ADMIN ACCOUNT CREATED SUCCESSFULLY! =====');
        console.log('📧 Email:', admin.email);
        console.log('🔑 Password: Admin@123456');
        console.log('👤 Role:', admin.role);
        console.log('🆔 ID:', admin._id);
        console.log('📅 Created:', admin.createdAt);
        console.log('===============================================');
        console.log('');
        console.log('🚀 You can now login to admin panel with:');
        console.log('   Email: admin@sigmavie.com');
        console.log('   Password: Admin@123456');
        console.log('');

    } catch (error) {
        console.error('❌ Error creating admin account:', error.message);
        if (error.code === 11000) {
            console.log('💡 Admin account may already exist with this email.');
        }
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
        process.exit(0);
    }
};

// Chạy script
console.log('🚀 Starting admin creation script...');
createAdminAccount();


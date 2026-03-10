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

const checkAllUsers = async () => {
    try {
        console.log('🔌 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI || "mongodb+srv://dovanvu:Dovanvu2174@cluster0.yngti7y.mongodb.net/ThuongMaiDienTu");
        console.log('✅ Connected to MongoDB');

        // Tìm tất cả users
        const users = await User.find({});

        console.log('👥 ===== ALL USERS IN DATABASE =====');
        console.log(`📊 Total users: ${users.length}`);
        console.log('');

        if (users.length === 0) {
            console.log('⚠️  No users found in database!');
            console.log('💡 Database might be empty or using different collection name.');
        } else {
            users.forEach((user, index) => {
                console.log(`👤 User #${index + 1}:`);
                console.log(`   📧 Email: ${user.email}`);
                console.log(`   👤 Name: ${user.name || 'N/A'}`);
                console.log(`   🎭 Role: ${user.role || 'N/A'}`);
                console.log(`   ✅ Active: ${user.isActive ? 'Yes' : 'No'}`);
                console.log(`   📅 Created: ${user.createdAt || 'N/A'}`);
                console.log('');
            });

            // Tìm user với email admin
            const adminUser = users.find(u => u.email === 'admin@sigmavie.com');
            if (adminUser) {
                console.log('🔍 FOUND admin@sigmavie.com:');
                console.log(`   Current role: ${adminUser.role}`);
                console.log(`   Status: ${adminUser.isActive ? 'Active' : 'Inactive'}`);

                if (adminUser.role !== 'admin') {
                    console.log('⚠️  This user exists but role is NOT admin!');
                    console.log('💡 Run "npm run reset-admin" to fix this.');
                }
            } else {
                console.log('❌ admin@sigmavie.com not found in database.');
                console.log('💡 Run "npm run reset-admin" to create admin account.');
            }
        }

    } catch (error) {
        console.error('❌ Error checking users:', error.message);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
        process.exit(0);
    }
};

console.log('🔍 Checking all users in database...');
checkAllUsers();


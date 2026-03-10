// Load environment variables
require('dotenv').config();

const port = process.env.PORT || 4000;
const express = require('express');
const app = express();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const fs = require('fs');
const bcrypt = require('bcrypt');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const Joi = require('joi');
const qs = require('qs');
const crypto = require('crypto');
const moment = require('moment');

// Security: Helmet for security headers
// Allow images to be loaded from a different origin (frontend at :3000)
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Security: CORS configuration - chỉ cho phép các origin được phép
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:5173').split(',');
app.use(cors({
    origin: function (origin, callback) {
        // Cho phép request không có origin (mobile apps, Postman, etc.) trong development
        if (!origin || allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}));

app.use(express.json({ limit: '10mb' })); // Giới hạn kích thước request
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Security: Rate limiting cho API
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 phút
    max: 100, // Giới hạn 100 requests mỗi IP trong 15 phút
    message: 'Quá nhiều request từ IP này, vui lòng thử lại sau.',
    standardHeaders: true,
    legacyHeaders: false,
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 phút
    max: 5, // Giới hạn 5 lần đăng nhập/đăng ký mỗi IP trong 15 phút
    message: 'Quá nhiều lần thử đăng nhập, vui lòng thử lại sau 15 phút.',
});

app.use('/api/', limiter); // Áp dụng cho tất cả API
app.use('/login', authLimiter);
app.use('/signup', authLimiter);
app.use('/DangNhapDangKy', authLimiter);

// Tránh treo request khi DB chưa kết nối
mongoose.set('bufferCommands', false);

// Middleware xác thực người dùng từ token và gắn vào req.user
function fetchUser(req, res, next) {
    // Hỗ trợ nhiều cách truyền token: 'auto-token', 'token', hoặc 'Authorization: Bearer <token>'
    const authHeader = req.headers['authorization'];
    let token = req.headers['auto-token'] || req.headers['token'];
    if (!token && authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.slice(7);
    }
    if (!token) {
        return res.status(401).send({ error: 'Vui lòng đăng nhập bằng token hợp lệ' });
    }
    try {
        const jwtSecret = process.env.JWT_SECRET || 'secret_ecom_change_this';
        const data = jwt.verify(token, jwtSecret);
        req.user = data.user;
        return next();
    } catch (err) {
        return res.status(401).send({ error: 'Vui lòng đăng nhập bằng token hợp lệ' });
    }
}

// Middleware kiểm tra quyền admin
async function requireAdmin(req, res, next) {
    try {
        // Lấy thông tin user từ token
        const authHeader = req.headers['authorization'];
        let token = req.headers['auto-token'] || req.headers['token'];
        if (!token && authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.slice(7);
        }
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Vui lòng đăng nhập để truy cập'
            });
        }

        const jwtSecret = process.env.JWT_SECRET || 'secret_ecom_change_this';
        const decoded = jwt.verify(token, jwtSecret);

        // Tìm user trong database để kiểm tra role hiện tại
        const user = await User.findById(decoded.id || decoded.user?.id);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Người dùng không tồn tại'
            });
        }

        // Kiểm tra quyền admin và trạng thái active
        if (user.role !== 'admin' || !user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Bạn không có quyền truy cập chức năng này'
            });
        }

        req.admin = user;
        next();
    } catch (error) {
        console.error('Admin auth error:', error);
        return res.status(401).json({
            success: false,
            message: 'Token không hợp lệ'
        });
    }
}

// Tạo thư mục nếu chưa tồn tại
const uploadDir = './upload/hinhanh';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Kết nối cơ sở dữ liệu với MongoDB
// Chỉ khởi động server sau khi đã kết nối MongoDB để tránh các request bị treo
const mongoUri = process.env.MONGO_URI || "mongodb+srv://dovanvu:Dovanvu2174@cluster0.yngti7y.mongodb.net/ThuongMaiDienTu";
mongoose
    .connect(mongoUri, {
        serverSelectionTimeoutMS: 10000, // báo lỗi nhanh
    })
    .then(() => {
        console.log("MongoDB connected");
    })
    .catch((err) => {
        console.error("MongoDB connection error:", err.message);
    })
    .finally(() => {
        // Luôn khởi động server để không bị treo request
        app.listen(port, (err) => {
            if (!err) {
                console.log("Server Running on port " + port);
            } else {
                console.log("Error: " + err);
            }
        });
    });

// API Creation
app.get("/", (req, res) => {
    res.send("Express is running");
})

// Test endpoint để kiểm tra sản phẩm trong database
app.get("/test-products", async (req, res) => {
    try {
        const totalProducts = await Sanpham.countDocuments();
        const sampleProducts = await Sanpham.find().limit(10).select('id name new_price').lean();
        return res.json({
            success: true,
            totalProducts: totalProducts,
            sampleProducts: sampleProducts
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            error: err.message
        });
    }
})

// Lưu trữ hình ảnh
const storage = multer.diskStorage({
    destination: './upload/hinhanh',
    filename: (req, file, cb) => {
        // Tạo tên file duy nhất với timestamp + random + tên gốc
        const timestamp = Date.now();
        const randomSuffix = Math.round(Math.random() * 1E9);
        const sanitizedOriginalName = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
        const filename = `${file.fieldname}_VND_${timestamp}_${randomSuffix}_${sanitizedOriginalName}`;
        console.log(`📁 Generated filename: ${filename}`);
        return cb(null, filename);
    }
})

const upload = multer({ storage: storage });

// Tạo endpoint Upload cho ảnh
// Ensure images can be fetched from the frontend origin (port 3000)
app.use('/hinhanh', (req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
}, express.static('./upload/hinhanh'));

app.post("/upload", upload.single('sanpham'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: 0,
            message: "No file uploaded"
        });
    }

    res.json({
        success: 1,
        image_url: `http://localhost:${port}/hinhanh/${req.file.filename}`
    })
})

// Tạo endpoint Upload cho nhiều ảnh (tối đa 6 hình)
app.post("/upload-multiple", upload.array('sanpham', 6), (req, res) => {
    console.log(`📤 Upload-multiple called with ${req.files?.length || 0} files`);

    if (!req.files || req.files.length === 0) {
        console.log('❌ No files received');
        return res.status(400).json({
            success: 0,
            message: "No files uploaded"
        });
    }

    // Log chi tiết các file được upload
    req.files.forEach((file, index) => {
        console.log(`  File ${index + 1}: ${file.filename} (${Math.round(file.size / 1024)}KB)`);
    });

    const imageUrls = req.files.map(file => {
        const url = `http://localhost:${port}/hinhanh/${file.filename}`;
        return url;
    });

    // Kiểm tra và loại bỏ URL trùng lặp (phòng trường hợp)
    const uniqueUrls = [...new Set(imageUrls)];

    if (uniqueUrls.length !== imageUrls.length) {
        console.log(`⚠️  Duplicate URLs detected: ${imageUrls.length} → ${uniqueUrls.length}`);
    }

    console.log(`✅ Upload successful: ${uniqueUrls.length} unique URLs generated`);

    res.json({
        success: 1,
        image_urls: uniqueUrls,
        count: uniqueUrls.length,
        original_count: imageUrls.length
    })
})

// Tạo endpoint Upload cho ảnh chuyển khoản
const bankTransferStorage = multer.diskStorage({
    destination: './upload/hinhanh',
    filename: (req, file, cb) => {
        return cb(null, `bank_transfer_${Date.now()}${path.extname(file.originalname)}`);
    }
})

const bankTransferUpload = multer({ storage: bankTransferStorage });

app.post("/upload/bank-transfer", fetchUser, bankTransferUpload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "No file uploaded"
        });
    }

    res.json({
        success: true,
        data: {
            url: `http://localhost:${port}/hinhanh/${req.file.filename}`
        }
    })
})

// API: Lấy thông tin ngân hàng (Public - không cần authentication)
app.get('/api/bank-info', async (req, res) => {
    try {
        const bankInfo = await getSetting('bankInfo', {
            accountNo: '1234567890',
            accountName: 'CÔNG TY TNHH THƯƠNG MẠI ĐIỆN TỬ',
            bankName: 'Vietcombank',
            bankCode: 'VCB',
            qrCodeImage: ''
        });
        return res.json({ success: true, data: bankInfo });
    } catch (err) {
        console.error('/api/bank-info GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Lấy thông tin ngân hàng (Admin - cần authentication)
app.get('/admin/settings/bank-info', fetchUser, async (req, res) => {
    try {
        const bankInfo = await getSetting('bankInfo', {
            accountNo: '1234567890',
            accountName: 'CÔNG TY TNHH THƯƠNG MẠI ĐIỆN TỬ',
            bankName: 'Vietcombank',
            bankCode: 'VCB',
            qrCodeImage: ''
        });
        return res.json({ success: true, data: bankInfo });
    } catch (err) {
        console.error('/admin/settings/bank-info GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Cập nhật thông tin ngân hàng
app.put('/admin/settings/bank-info', fetchUser, async (req, res) => {
    try {
        const bankInfo = req.body;
        if (!bankInfo || typeof bankInfo !== 'object') {
            return res.status(400).json({
                success: false,
                message: 'Dữ liệu không hợp lệ'
            });
        }
        await setSetting('bankInfo', bankInfo);
        return res.json({ success: true, message: 'Cập nhật thông tin ngân hàng thành công' });
    } catch (err) {
        console.error('/admin/settings/bank-info PUT error:', err);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi cập nhật thông tin ngân hàng',
            error: err.message
        });
    }
});

// API: Upload QR code image
app.post('/admin/settings/bank-info/upload-qr', fetchUser, upload.single('qrCode'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No file uploaded"
            });
        }

        const qrCodeUrl = `http://localhost:${port}/hinhanh/${req.file.filename}`;

        // Cập nhật QR code vào bank info
        const bankInfo = await getSetting('bankInfo', {
            accountNo: '1234567890',
            accountName: 'CÔNG TY TNHH THƯƠNG MẠI ĐIỆN TỬ',
            bankName: 'Vietcombank',
            bankCode: 'VCB',
            qrCodeImage: ''
        });

        bankInfo.qrCodeImage = qrCodeUrl;
        await setSetting('bankInfo', bankInfo);

        res.json({
            success: true,
            data: {
                url: qrCodeUrl
            }
        });
    } catch (err) {
        console.error('/admin/settings/bank-info/upload-qr POST error:', err);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi upload QR code',
            error: err.message
        });
    }
});

// Schema để tạo Sản phẩm
const Sanpham = mongoose.model("Sanpham", {
    id: {
        type: Number,
        required: true,
        unique: true,
    },
    name: {
        type: String,
        required: true
    },
    image: {
        type: String,
        required: true,
    },
    images: {
        type: [String],
        default: [],
    },
    category: {
        type: String,
        required: true,
    },
    new_price: {
        type: Number,
        required: true,
    },
    old_price: {
        type: Number,
        required: true,
    },
    date: {
        type: Date,
        default: Date.now,
    },
    available: {
        type: Boolean,
        default: true,
    },
    phan_loai: {
        type: String,
        default: '',
    },
    stock: {
        type: Number,
        default: 0,
        min: 0
    },
})

// API để thêm sản phẩm
app.post("/add-sanpham", async (req, res) => {
    console.log(req.body);
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ success: false, message: "Database not connected" });
        }

        const requiredFields = ["name", "image", "category", "new_price", "old_price"];
        const missing = requiredFields.filter((k) => req.body[k] === undefined || req.body[k] === null);
        if (missing.length > 0) {
            return res.status(400).json({ success: false, message: `Missing fields: ${missing.join(", ")}` });
        }
        // Auto-generate next sequential id based on the highest current id
        const lastProduct = await Sanpham.findOne().sort({ id: -1 }).lean();
        const nextId = lastProduct ? lastProduct.id + 1 : 1;

        const product = new Sanpham({
            id: nextId,
            name: req.body.name,
            image: req.body.image,
            images: req.body.images || [],
            category: req.body.category,
            phan_loai: req.body.phan_loai || '',
            new_price: req.body.new_price,
            old_price: req.body.old_price,
            stock: req.body.stock !== undefined ? Number(req.body.stock) : 0,
        });

        await product.save();
        console.log("Sản phẩm đã được thêm vào giỏ hàng");
        return res.status(201).json({ success: true, data: product });
    } catch (err) {
        if (err && err.code === 11000) {
            return res.status(409).json({ success: false, message: "Product id already exists" });
        }
        console.error("/add-sanpham error:", err);
        return res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
})

// API để cập nhật sản phẩm
app.put('/update-sanpham/:id', async (req, res) => {
    try {
        const productId = parseInt(req.params.id);
        if (isNaN(productId)) {
            return res.status(400).json({ success: false, message: "Invalid product ID" });
        }

        const updateData = {};
        if (req.body.name) updateData.name = req.body.name;
        if (req.body.image) updateData.image = req.body.image;
        if (req.body.images) updateData.images = req.body.images;
        if (req.body.category) updateData.category = req.body.category;
        if (req.body.phan_loai !== undefined) updateData.phan_loai = req.body.phan_loai;
        if (req.body.new_price) updateData.new_price = req.body.new_price;
        if (req.body.old_price) updateData.old_price = req.body.old_price;
        if (req.body.available !== undefined) updateData.available = req.body.available;
        if (req.body.stock !== undefined) updateData.stock = Number(req.body.stock);

        const updated = await Sanpham.findOneAndUpdate(
            { id: productId },
            { $set: updateData },
            { new: true }
        );

        if (!updated) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        return res.json({ success: true, data: updated, message: "Cập nhật sản phẩm thành công" });
    } catch (err) {
        console.error("/update-sanpham error:", err);
        return res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
});

// Tạo API để xóa Sản phẩm
app.post('/delete-sanpham', async (req, res) => {
    try {
        const { id } = req.body || {};
        if (id === undefined || id === null) {
            return res.status(400).json({ success: false, message: "Missing field: id" });
        }

        const deleted = await Sanpham.findOneAndDelete({ id });
        if (!deleted) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        console.log("Sản phẩm đã được xóa");
        return res.json({ success: true, data: deleted });
    } catch (err) {
        console.error("/delete-sanpham error:", err);
        return res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
})

// Tạo API lấy danh sách tất cả sản phẩm
app.get('/all-sanpham', async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            console.warn('/all-sanpham: Database not connected');
            return res.status(503).json({ success: false, message: "Database not connected" });
        }
        const sanpham = await Sanpham.find({}).sort({ id: 1 }).lean();
        console.log(`Đã chọn tất cả sản phẩm: ${sanpham.length} sản phẩm`);
        return res.json({ success: true, data: sanpham });
    } catch (err) {
        console.error('/all-sanpham error:', err);
        return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
    }
})

// Bộ sưu tập mới: trả về 8 sản phẩm mới nhất
app.get('/bosuutapmoi', async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ success: false, message: "Database not connected" });
        }
        let items = await Sanpham.find({ phan_loai: "Bộ Sưu Tập mới" }).sort({ date: -1, id: -1 }).limit(8).lean();
        // Fallback: nếu chưa gắn phân loại, trả về 8 sản phẩm mới nhất bất kỳ
        if (!items || items.length === 0) {
            items = await Sanpham.find({}).sort({ date: -1, id: -1 }).limit(8).lean();
        }
        return res.json({ success: true, data: items });
    } catch (err) {
        console.error('/bosuutapmoi error:', err);
        return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
    }
})

// Tạo endpoint cho dữ liệu thịnh hành cho phụ nữ
app.get('/thinhhanhphunu', async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ success: false, message: "Database not connected" });
        }

        // Tìm sản phẩm có phân loại "Thịnh Hành Cho Phụ Nữ"
        let sanpham = await Sanpham.find({
            phan_loai: "Thịnh Hành Cho Phụ Nữ"
        }).sort({ date: -1, id: -1 }).limit(4).lean();

        // Nếu không có sản phẩm với phân loại "Thịnh Hành Cho Phụ Nữ", 
        // tìm sản phẩm thuộc category "Nữ"
        if (!sanpham || sanpham.length === 0) {
            sanpham = await Sanpham.find({
                category: "Nữ"
            }).sort({ date: -1, id: -1 }).limit(4).lean();
        }

        // Nếu vẫn không có, trả về mảng rỗng thay vì sản phẩm bất kỳ
        if (!sanpham || sanpham.length === 0) {
            sanpham = [];
        }

        console.log(`/thinhhanhphunu: Found ${sanpham.length} products for women`);
        return res.json({ success: true, data: sanpham });
    } catch (err) {
        console.error('/thinhhanhphunu error:', err);
        return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
    }
})

// Tạo Schema cho model Người dùng
const User = mongoose.model("User", {
    name: {
        type: String,
    },
    email: {
        type: String,
        unique: true,
    },
    password: {
        type: String,
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },
    cartData: {
        type: Object,
    },
    isActive: {
        type: Boolean,
        default: true
    },
    date: {
        type: Date,
        default: Date.now,
    }
})

// Validation schemas với Joi
const signupSchema = Joi.object({
    username: Joi.string().min(3).max(50).required().messages({
        'string.min': 'Tên người dùng phải có ít nhất 3 ký tự',
        'string.max': 'Tên người dùng không được quá 50 ký tự',
        'any.required': 'Tên người dùng là bắt buộc'
    }),
    email: Joi.string().email().required().messages({
        'string.email': 'Email không hợp lệ',
        'any.required': 'Email là bắt buộc'
    }),
    password: Joi.string().min(6).max(100).required().messages({
        'string.min': 'Mật khẩu phải có ít nhất 6 ký tự',
        'string.max': 'Mật khẩu không được quá 100 ký tự',
        'any.required': 'Mật khẩu là bắt buộc'
    })
});

const loginSchema = Joi.object({
    email: Joi.string().email().required().messages({
        'string.email': 'Email không hợp lệ',
        'any.required': 'Email là bắt buộc'
    }),
    password: Joi.string().required().messages({
        'any.required': 'Mật khẩu là bắt buộc'
    })
});

// Tạo API endpoint cho chức năng đăng ký
async function signUpHandler(req, res) {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ success: false, message: "Database not connected" });
        }

        // Validation input
        const { error, value } = signupSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            });
        }

        const { username, email, password } = value;

        const check = await User.findOne({ email });
        if (check) {
            return res.status(400).json({ success: false, message: "Email đã được dùng để đăng ký" });
        }

        // Hash password với bcrypt
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const cart = {};
        for (let i = 0; i < 300; i++) {
            cart[i] = 0;
        }
        const user = new User({ name: username, email, password: hashedPassword, cartData: cart });
        await user.save();
        const data = { user: { id: user._id } };
        const jwtSecret = process.env.JWT_SECRET || 'secret_ecom_change_this';
        const token = jwt.sign(data, jwtSecret);
        return res.json({ success: true, message: "Đăng ký thành công", token });
    } catch (err) {
        console.error("/signup error:", err);
        return res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
}

app.post("/signup", signUpHandler);
app.post("/DangNhapDangKy", signUpHandler);

// Tạo API endpoint cho chức năng đăng nhập
app.post("/login", async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ success: false, message: "Database not connected" });
        }

        // Validation input
        const { error, value } = loginSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            });
        }

        const { email, password } = value;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ success: false, message: "Email không tồn tại" });
        }

        // So sánh password với bcrypt
        // Nếu password cũ (plaintext) thì cho phép đăng nhập và hash lại
        let passMatch = false;
        if (user.password.startsWith('$2b$') || user.password.startsWith('$2a$')) {
            // Password đã được hash
            passMatch = await bcrypt.compare(password, user.password);
        } else {
            // Password cũ (plaintext) - cho phép đăng nhập nhưng sẽ hash lại
            passMatch = password === user.password;
            if (passMatch) {
                // Hash lại password cũ
                const saltRounds = 10;
                user.password = await bcrypt.hash(password, saltRounds);
                await user.save();
            }
        }

        if (!passMatch) {
            return res.status(400).json({ success: false, message: "Mật khẩu không chính xác" });
        }

        const data = { user: { id: user._id } };
        const jwtSecret = process.env.JWT_SECRET || 'secret_ecom_change_this';
        const token = jwt.sign(data, jwtSecret);
        return res.json({ success: true, message: "Đăng nhập thành công", token });
    } catch (err) {
        console.error("/login error:", err);
        return res.status(500).json({ success: false, message: "Internal server error", error: err.message });
    }
})

// Tạo endpoint cho dữ liệu bộ sưu tập mới
app.get('/new-collections', async (req, res) => {
    let sanpham = await Sanpham.find({});
    let new_collections = sanpham.slice(0).slice(-8);
    console.log("Đã chọn bộ sưu tập mới");
    res.send(new_collections);
})

// API cho bộ sưu tập mới (component)
app.get('/bosuutapmoi', async (req, res) => {
    try {
        // Lấy sản phẩm có phan_loai = "Bộ Sưu Tập mới" hoặc 8 sản phẩm mới nhất
        let newProducts = await Sanpham.find({
            phan_loai: { $regex: /bộ sưu tập mới/i }
        }).sort({ date: -1 }).limit(8);

        // Nếu không có sản phẩm nào được đánh dấu "Bộ Sưu Tập mới", lấy 8 sản phẩm mới nhất
        if (newProducts.length === 0) {
            newProducts = await Sanpham.find({}).sort({ date: -1 }).limit(8);
        }

        console.log(`📦 Bộ sưu tập mới: ${newProducts.length} sản phẩm`);

        res.json({
            success: true,
            data: newProducts,
            count: newProducts.length
        });
    } catch (error) {
        console.error('Error fetching new collection:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy bộ sưu tập mới',
            error: error.message
        });
    }
})

// Endpoint thêm sản phẩm vào giỏ hàng
app.post('/them-sanpham', fetchUser, async (req, res) => {
    try {
        const { itemId, size = 'M', quantity = 1 } = req.body || {};
        const parsedItemId = parseInt(itemId);
        console.log(parsedItemId);

        const user = await User.findOne({ _id: req.user.id });
        if (!user) {
            return res.status(404).json({ success: false, message: 'User không tồn tại' });
        }

        if (!user.cartData) {
            user.cartData = {};
        }
        // Lưu theo schema cũ: dùng key là id sản phẩm (không kèm size)
        const cartKey = String(parsedItemId);
        const prevQty = Number(user.cartData[cartKey]) || 0;
        const addQty = Number(quantity) || 1;
        const nextQty = prevQty + addQty;
        user.cartData[cartKey] = nextQty;
        user.markModified('cartData');

        await user.save();
        return res.json({ success: true, message: 'Đã thêm sản phẩm vào giỏ hàng', key: cartKey, before: prevQty, after: nextQty });
    } catch (err) {
        console.error('/them-sanpham error:', err);
        return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
    }
})

// Tạo API endpoint để xóa sản phẩm ra khỏi dữ liệu giỏ hàng
// XÓA SẢN PHẨM KHỎI GIỎ (không đụng tới endpoint xóa sản phẩm trong kho)
app.post('/cart-remove', fetchUser, async (req, res) => {
    try {
        const { itemId, quantity = 1 } = req.body || {};
        const parsedItemId = String(parseInt(itemId));
        if (!parsedItemId || parsedItemId === 'NaN') {
            return res.status(400).json({ success: false, message: 'Missing/invalid field: itemId' });
        }

        const user = await User.findOne({ _id: req.user.id });
        if (!user) {
            return res.status(404).json({ success: false, message: 'User không tồn tại' });
        }

        if (!user.cartData) {
            user.cartData = {};
        }

        const prevQty = Number(user.cartData[parsedItemId]) || 0;
        const removeQty = Math.max(1, Number(quantity) || 1);
        const nextQty = Math.max(0, prevQty - removeQty);

        // Khi về 0 vẫn giữ key và set = 0 theo yêu cầu
        // Dùng updateOne với $set để đảm bảo lưu chính xác, kể cả khi = 0
        await User.updateOne(
            { _id: req.user.id },
            { $set: { [`cartData.${parsedItemId}`]: nextQty } }
        );
        return res.json({ success: true, message: 'Đã xóa sản phẩm khỏi giỏ hàng', key: parsedItemId, before: prevQty, after: nextQty });
    } catch (err) {
        console.error('/cart-remove error:', err);
        return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
    }
})

// XÓA HẾT SẢN PHẨM (đưa về 0 ngay)
app.post('/cart-remove-all', fetchUser, async (req, res) => {
    try {
        const { itemId } = req.body || {};
        const parsedItemId = String(parseInt(itemId));
        if (!parsedItemId || parsedItemId === 'NaN') {
            return res.status(400).json({ success: false, message: 'Missing/invalid field: itemId' });
        }

        const user = await User.findOne({ _id: req.user.id });
        if (!user) {
            return res.status(404).json({ success: false, message: 'User không tồn tại' });
        }

        if (!user.cartData) {
            user.cartData = {};
        }

        const before = Number(user.cartData[parsedItemId]) || 0;
        // Đưa về 0 nhưng KHÔNG xóa key - dùng $set để đảm bảo lưu chính xác
        await User.updateOne(
            { _id: req.user.id },
            { $set: { [`cartData.${parsedItemId}`]: 0 } }
        );

        return res.json({ success: true, message: 'Đã đưa số lượng về 0 (giữ key)', key: parsedItemId, before, after: 0 });
    } catch (err) {
        console.error('/cart-remove-all error:', err);
        return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
    }
})

app.post('/getcart', fetchUser, async (req, res) => {
    console.log("GetCart");
    let userData = await User.findOne({ _id: req.user.id });
    res.json({ success: true, data: userData.cartData });
})

// ==================== ORDER MANAGEMENT ====================

// Schema cho Đơn hàng
const Order = mongoose.model("Order", {
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    orderNumber: {
        type: String,
        unique: true,
        required: true
    },
    items: [{
        productId: { type: Number, required: true },
        name: { type: String, required: true },
        image: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
        size: { type: String, default: 'M' }
    }],
    subtotal: {
        type: Number,
        required: true
    },
    shippingFee: {
        type: Number,
        default: 0
    },
    discount: {
        type: Number,
        default: 0
    },
    total: {
        type: Number,
        required: true
    },
    shippingAddress: {
        fullName: { type: String, required: true },
        phone: { type: String, required: true },
        address: { type: String, required: true },
        ward: { type: String, default: '' },
        district: { type: String, default: '' },
        city: { type: String, required: true },
        note: { type: String, default: '' }
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
        default: 'pending'
    },
    paymentMethod: {
        type: String,
        enum: ['cod', 'bank_transfer', 'e_wallet', 'credit_card', 'zalopay', 'vnpay'],
        default: 'cod'
    },
    bankTransferInfo: {
        imageUrl: { type: String, default: '' },
        note: { type: String, default: '' },
        submittedAt: { type: Date }
    },
    paymentStatus: {
        type: String,
        enum: ['unpaid', 'paid', 'refunded'],
        default: 'unpaid'
    },
    trackingNumber: {
        type: String,
        default: ''
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
})

// Validation schema cho Order
const orderSchema = Joi.object({
    shippingAddress: Joi.object({
        fullName: Joi.string().min(3).max(100).required().messages({
            'string.min': 'Họ tên phải có ít nhất 3 ký tự',
            'any.required': 'Họ tên là bắt buộc'
        }),
        phone: Joi.string().pattern(/^[0-9]{10,11}$/).required().messages({
            'string.pattern.base': 'Số điện thoại không hợp lệ (10-11 số)',
            'any.required': 'Số điện thoại là bắt buộc'
        }),
        address: Joi.string().min(10).max(200).required().messages({
            'string.min': 'Địa chỉ phải có ít nhất 10 ký tự',
            'any.required': 'Địa chỉ là bắt buộc'
        }),
        ward: Joi.string().allow(''),
        district: Joi.string().allow(''),
        city: Joi.string().min(2).max(50).required().messages({
            'any.required': 'Thành phố/Tỉnh là bắt buộc'
        }),
        note: Joi.string().allow('').max(500)
    }).required(),
    paymentMethod: Joi.string().valid('cod', 'bank_transfer', 'e_wallet', 'credit_card', 'zalopay', 'vnpay').default('cod'),
    shippingFee: Joi.number().min(0).default(0),
    discount: Joi.number().min(0).default(0),
    cartItems: Joi.array().items(
        Joi.object({
            productId: Joi.number().integer().positive().required(),
            quantity: Joi.number().integer().positive().required(),
            size: Joi.string().default('M')
        })
    ).optional()
});

// Tạo đơn hàng từ giỏ hàng (Checkout)
app.post('/orders', fetchUser, async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ success: false, message: "Database not connected" });
        }

        // Validation input
        const { error, value } = orderSchema.validate(req.body, { abortEarly: false });
        if (error) {
            const errorMessages = error.details.map(detail => detail.message).join(', ');
            console.error('Order validation error:', errorMessages);
            console.error('Request body:', JSON.stringify(req.body, null, 2));
            return res.status(400).json({
                success: false,
                message: `Thông tin không hợp lệ: ${errorMessages}`,
                errors: error.details.map(detail => ({
                    field: detail.path.join('.'),
                    message: detail.message
                }))
            });
        }

        const user = await User.findOne({ _id: req.user.id });
        if (!user) {
            return res.status(404).json({ success: false, message: 'User không tồn tại' });
        }

        // Ưu tiên dùng cartItems từ request body (từ frontend), nếu không có thì đọc từ MongoDB
        let cartItems = [];

        if (value.cartItems && Array.isArray(value.cartItems) && value.cartItems.length > 0) {
            // Dùng cartItems từ frontend
            console.log('Using cartItems from request body:', JSON.stringify(value.cartItems));
            cartItems = value.cartItems;
        } else {
            // Fallback: Đọc từ MongoDB
            console.log('Reading cartItems from MongoDB...');
            let cartData = {};
            if (user.cartData) {
                if (typeof user.cartData.toObject === 'function') {
                    cartData = user.cartData.toObject();
                } else if (user.cartData instanceof Object) {
                    cartData = { ...user.cartData };
                }
            }

            console.log('Cart data from DB:', JSON.stringify(cartData));

            // Convert từ format MongoDB {"12": 1} sang format cartItems
            for (const key in cartData) {
                if (key.startsWith('_') || key === 'toObject' || key === 'toJSON') continue;

                const quantity = Number(cartData[key]);
                const productId = parseInt(key);

                if (!isNaN(quantity) && quantity > 0 && !isNaN(productId) && productId > 0) {
                    cartItems.push({
                        productId: productId,
                        quantity: quantity,
                        size: 'M'
                    });
                }
            }

            console.log('Parsed cart items from DB:', JSON.stringify(cartItems));
        }

        if (cartItems.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Giỏ hàng trống hoặc không có sản phẩm hợp lệ'
            });
        }

        // Lấy thông tin sản phẩm từ database
        const orderItems = [];
        let subtotal = 0;

        for (const cartItem of cartItems) {
            const productIdStr = String(cartItem.productId).trim();
            const productIdNum = parseInt(productIdStr);
            const quantity = Number(cartItem.quantity);

            console.log(`Looking for product: id=${productIdNum} (from string "${productIdStr}")`);

            if (isNaN(productIdNum) || productIdNum <= 0) {
                console.warn(`Invalid productId: "${productIdStr}" -> ${productIdNum}`);
                continue;
            }

            if (quantity <= 0) {
                console.warn(`Invalid quantity for product ${productIdNum}: ${quantity}`);
                continue;
            }

            // Tìm sản phẩm với id là số
            let product = await Sanpham.findOne({ id: productIdNum });

            if (!product) {
                console.warn(`Product with id=${productIdNum} not found. Trying alternative methods...`);

                // Thử tìm với id là string
                product = await Sanpham.findOne({ id: productIdStr });

                if (!product) {
                    // List tất cả id có trong database để debug
                    const allIds = await Sanpham.find().select('id name').lean();
                    console.error(`❌ Product id=${productIdNum} NOT FOUND in database!`);
                    console.error(`Available product IDs in DB:`,
                        allIds.map(p => `id=${p.id} (${p.name})`).join(', ')
                    );
                    continue;
                } else {
                    console.log(` Found product with alternative method: id=${product.id}, name=${product.name}`);
                }
            }

            // Đảm bảo giá là số hợp lệ
            const price = Number(product.new_price) || 0;
            if (price <= 0) {
                console.warn(`Invalid price for product ${productIdNum}: ${price}`);
                continue;
            }

            // Kiểm tra số lượng tồn kho (nếu có field stock)
            if (product.stock !== undefined && product.stock < quantity) {
                return res.status(400).json({
                    success: false,
                    message: `Sản phẩm "${product.name}" không đủ số lượng trong kho. Số lượng còn lại: ${product.stock}`
                });
            }

            const itemTotal = price * quantity;
            subtotal += itemTotal;

            console.log(`Added product to order: id=${product.id}, name=${product.name}, quantity=${quantity}, price=${price}, stock=${product.stock}`);

            orderItems.push({
                productId: product.id,
                name: product.name,
                image: product.image,
                price: price,
                quantity: quantity,
                size: 'M' // Mặc định, có thể mở rộng sau
            });
        }

        console.log(`Total order items: ${orderItems.length}, subtotal: ${subtotal}`);

        if (orderItems.length === 0) {
            console.error('No valid products found after processing.');
            console.error('Cart items received:', JSON.stringify(cartItems));
            console.error('Total products in database:', await Sanpham.countDocuments());

            // Thử tìm một vài sản phẩm mẫu để debug
            const sampleProducts = await Sanpham.find().limit(5).select('id name');
            console.error('Sample products in DB:', sampleProducts.map(p => ({ id: p.id, name: p.name })));

            return res.status(400).json({
                success: false,
                message: 'Không có sản phẩm hợp lệ trong giỏ hàng. Vui lòng kiểm tra lại giỏ hàng của bạn.'
            });
        }

        // Áp dụng khuyến mãi tự động
        let appliedDiscount = value.discount || 0;
        let appliedPromotion = null;
        const currentDate = new Date();

        try {
            const activePromotions = await Promotion.find({
                isActive: true,
                startDate: { $lte: currentDate },
                endDate: { $gte: currentDate }
            }).sort({ discountValue: -1 }); // Ưu tiên khuyến mãi có giá trị cao nhất

            // Tìm khuyến mãi phù hợp nhất
            for (const promo of activePromotions) {
                if (subtotal >= promo.minPurchase) {
                    let discountAmount = 0;
                    if (promo.discountType === 'percentage') {
                        discountAmount = Math.floor((subtotal * promo.discountValue) / 100);
                    } else {
                        discountAmount = promo.discountValue;
                    }

                    // Chọn khuyến mãi có giá trị cao nhất
                    if (discountAmount > appliedDiscount) {
                        appliedDiscount = discountAmount;
                        appliedPromotion = {
                            id: promo._id,
                            title: promo.title,
                            discountType: promo.discountType,
                            discountValue: promo.discountValue
                        };
                    }
                }
            }
        } catch (promoError) {
            console.error('Error applying promotion:', promoError);
            // Tiếp tục tạo đơn hàng dù có lỗi khi áp dụng khuyến mãi
        }

        // Tính tổng tiền
        const shippingFee = value.shippingFee || 0;
        const total = subtotal + shippingFee - appliedDiscount;

        // Tạo order number (YYYYMMDDHHMMSS + random)
        const now = new Date();
        const orderNumber = `ORD${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

        // Tạo transaction ID nếu là ZaloPay
        let transactionId = '';
        if (value.paymentMethod === 'zalopay') {
            transactionId = `TXN${Date.now()}${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`
        }

        // Tạo đơn hàng
        const order = new Order({
            userId: user._id,
            orderNumber: orderNumber,
            items: orderItems,
            subtotal: subtotal,
            shippingFee: shippingFee,
            discount: appliedDiscount,
            total: total,
            shippingAddress: value.shippingAddress,
            paymentMethod: value.paymentMethod || 'cod',
            status: 'pending',
            paymentStatus: 'unpaid',
            trackingNumber: transactionId || '', // Lưu transaction ID vào trackingNumber
            bankTransferInfo: value.bankTransferInfo ? {
                imageUrl: value.bankTransferInfo.imageUrl || '',
                note: value.bankTransferInfo.note || '',
                submittedAt: new Date()
            } : undefined
        });

        await order.save();

        // Nếu là ZaloPay, trả về order với transaction ID
        if (value.paymentMethod === 'zalopay') {
            // Xóa giỏ hàng
            user.cartData = {};
            await user.save();

            return res.status(201).json({
                success: true,
                message: 'Đơn hàng đã được tạo. Vui lòng thanh toán.',
                data: {
                    ...order.toObject(),
                    transactionId: transactionId
                }
            });
        }

        // Nếu thanh toán trực tuyến, tạo payment URL và trả về
        if (value.paymentMethod !== 'cod') {
            // Tạo payment URL
            const paymentUrl = `http://localhost:3000/payment/${order._id}`;

            const responseData = {
                success: true,
                message: 'Đơn hàng đã được tạo. Vui lòng thanh toán.',
                data: order,
                paymentUrl: paymentUrl,
                requiresPayment: true
            };

            if (appliedPromotion) {
                responseData.promotion = appliedPromotion;
            }

            return res.status(201).json(responseData);
        }

        // Nếu COD, trừ số lượng sản phẩm và xóa giỏ hàng ngay
        // Trừ số lượng sản phẩm trong kho khi thanh toán thành công (COD)
        for (const orderItem of orderItems) {
            const product = await Sanpham.findOne({ id: orderItem.productId });
            if (product && product.stock !== undefined) {
                product.stock = Math.max(0, product.stock - orderItem.quantity);
                await product.save();
                console.log(`Đã trừ ${orderItem.quantity} sản phẩm ID ${orderItem.productId} khỏi kho. Số lượng còn lại: ${product.stock}`);
            }
        }

        user.cartData = {};
        await user.save();

        const responseData = {
            success: true,
            message: 'Đơn hàng đã được tạo thành công',
            data: order
        };

        if (appliedPromotion) {
            responseData.promotion = appliedPromotion;
            responseData.message += `. Đã áp dụng khuyến mãi: ${appliedPromotion.title}`;
        }

        return res.status(201).json(responseData);
    } catch (err) {
        console.error('/orders POST error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// ==================== VNPAY ORDER WITH PAYMENT URL (Tích hợp từ code) ====================
// API tạo đơn hàng và lấy URL thanh toán VNPAY
app.post('/orders/with-payment-url', fetchUser, async (req, res) => {
    const {
        address,
        phone,
        items,
        totalAmount,
        subtotalAmount,
        shippingFee,
        couponDiscount
    } = req.body;

    const user_id = req.user.id;

    try {
        console.log(' Bắt đầu tạo đơn hàng và lấy URL thanh toán cho user:', user_id);

        // --- 1. Tạo đơn hàng trong MongoDB ---
        const user = await User.findById(user_id);
        if (!user) {
            return res.status(404).json({ msg: 'User không tồn tại' });
        }

        // Tạo orderNumber
        const now = new Date();
        const orderNumber = `ORD${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

        // Tạo order items từ items array
        const orderItems = [];
        for (const item of items) {
            // Lấy thông tin sản phẩm từ database
            const product = await Sanpham.findOne({ id: item.product_id });
            if (!product) {
                return res.status(404).json({ msg: `Sản phẩm ID ${item.product_id} không tồn tại` });
            }

            // Kiểm tra số lượng tồn kho (nếu có field stock)
            if (product.stock !== undefined && product.stock < item.quantity) {
                return res.status(400).json({ msg: `Sản phẩm ${product.name} không đủ số lượng trong kho` });
            }

            orderItems.push({
                productId: item.product_id,
                name: product.name,
                image: product.image,
                price: item.price,
                quantity: item.quantity,
                size: item.size || 'M'
            });

            // Giảm số lượng trong kho (nếu có field stock)
            if (product.stock !== undefined) {
                product.stock = product.stock - item.quantity;
                await product.save();
                console.log(`Đã trừ ${item.quantity} sản phẩm ID ${item.product_id} khỏi kho`);
            }
        }

        // Tạo đơn hàng
        const order = new Order({
            userId: user._id,
            orderNumber: orderNumber,
            items: orderItems,
            subtotal: subtotalAmount,
            shippingFee: shippingFee,
            discount: couponDiscount || 0,
            total: totalAmount,
            shippingAddress: {
                fullName: address.fullName || '',
                phone: phone,
                address: address.address || address,
                ward: address.ward || '',
                district: address.district || '',
                city: address.city || '',
                note: address.note || ''
            },
            paymentMethod: 'vnpay',
            status: 'pending',
            paymentStatus: 'pending'
        });

        await order.save();
        const orderId = order._id.toString();

        console.log('Đã tạo đơn hàng, ID:', orderId);

        // --- 2. Tạo dữ liệu VNPAY ---
        const createDate = moment().format('YYYYMMDDHHmmss');
        // Đảm bảo giá tiền là số nguyên và tính bằng xu (x100)
        const amount = Math.round(totalAmount);

        // Cấu hình VNPAY từ env variables
        const tmnCode = process.env.VNP_TMNCODE || '40C3JZUT';
        const secretKey = process.env.VNP_HASH_SECRET || 'LOF3S0AYTTPJAXN2NGSJ6VY9L2PFYPKV';
        const vnpUrl = process.env.VNP_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
        const returnUrl = process.env.VNP_RETURN_URL || `${process.env.BACKEND_URL || 'http://localhost:4000'}/vnpay_return`;

        // Lấy thông tin website cửa hàng từ env hoặc dùng mặc định
        const storeWebsite = process.env.STORE_WEBSITE || process.env.FRONTEND_URL || 'http://localhost:3000';
        const storeName = process.env.STORE_NAME || 'Sigma Vie';

        let ipAddr = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        ipAddr = ipAddr.includes('::ffff:') ? ipAddr.replace('::ffff:', '') : ipAddr;

        let vnp_Params = {
            vnp_Version: '2.1.0',
            vnp_Command: 'pay',
            vnp_TmnCode: tmnCode,
            vnp_Locale: 'vn',
            vnp_CurrCode: 'VND',
            vnp_TxnRef: orderId,
            vnp_OrderInfo: `Thanh toan don hang ${orderId} - ${storeName} - ${storeWebsite}`,
            vnp_OrderType: 'other',
            vnp_Amount: amount * 100, // Chuyển từ VND sang xu (x100)
            vnp_ReturnUrl: returnUrl,
            vnp_IpAddr: ipAddr,
            vnp_CreateDate: createDate,
            vnp_BankCode: 'NCB',
        };

        // --- 3. Ký và tạo link ---
        const sortedParams = sortObject(vnp_Params);
        const signData = qs.stringify(sortedParams, { encode: false }); // KHÔNG ENCODE
        const hmac = crypto.createHmac('sha512', secretKey);
        const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

        console.log('Chuỗi để ký:', signData);
        // Thêm chữ ký vào object
        sortedParams['vnp_SecureHash'] = signed;

        // Tạo URL
        const paymentUrl = `${vnpUrl}?${qs.stringify(sortedParams, { encode: false })}`;

        console.log(`URL thanh toán cho orderId ${orderId}: ${paymentUrl}`);

        //  Trả về cho frontend
        res.status(200).json({
            orderId,
            paymentUrl
        });

    } catch (err) {
        console.error('Lỗi khi tạo đơn hàng hoặc lấy URL thanh toán:', err);
        res.status(500).json({
            msg: 'Lỗi khi tạo đơn hàng hoặc lấy URL thanh toán',
            error: err.message
        });
    }
});

// Lấy danh sách đơn hàng của user
app.get('/orders', fetchUser, async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.user.id })
            .sort({ createdAt: -1 })
            .lean();

        return res.json({
            success: true,
            data: orders
        });
    } catch (err) {
        console.error('/orders GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Lấy chi tiết đơn hàng (user chỉ xem được đơn của mình, admin xem được tất cả)
app.get('/orders/:id', fetchUser, async (req, res) => {
    try {
        // Tìm đơn hàng, user thường chỉ xem được đơn của mình
        // Nhưng nếu không tìm thấy, có thể là admin đang xem đơn của user khác
        let order = await Order.findOne({
            _id: req.params.id,
            userId: req.user.id
        }).lean();

        // Nếu không tìm thấy với userId, thử tìm không có điều kiện userId (cho admin)
        if (!order) {
            order = await Order.findOne({
                _id: req.params.id
            }).lean();
        }

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Đơn hàng không tồn tại'
            });
        }

        return res.json({
            success: true,
            data: order
        });
    } catch (err) {
        console.error('/orders/:id GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Cập nhật trạng thái đơn hàng
// User có thể hủy đơn của chính họ nếu đơn ở trạng thái 'pending'
// Admin có thể cập nhật mọi trạng thái
app.patch('/orders/:id/status', fetchUser, async (req, res) => {
    try {
        const { status, trackingNumber } = req.body;
        const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

        if (status && !validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Trạng thái không hợp lệ. Chỉ chấp nhận: ${validStatuses.join(', ')}`
            });
        }

        const order = await Order.findOne({ _id: req.params.id });
        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Đơn hàng không tồn tại'
            });
        }

        // Kiểm tra quyền: User chỉ có thể hủy đơn của chính họ khi đơn ở trạng thái 'pending'
        // Admin có thể cập nhật mọi trạng thái
        // Kiểm tra role từ database để đảm bảo chính xác
        let isAdmin = false;
        try {
            const user = await User.findById(req.user.id);
            if (user && user.role === 'admin' && user.isActive) {
                isAdmin = true;
            }
        } catch (userError) {
            console.error('Error checking admin role:', userError);
        }

        const isOrderOwner = order.userId.toString() === req.user.id;

        if (!isAdmin) {
            // Nếu không phải admin, chỉ cho phép hủy đơn của chính họ
            if (!isOrderOwner) {
                return res.status(403).json({
                    success: false,
                    message: 'Bạn không có quyền cập nhật đơn hàng này'
                });
            }

            // User chỉ có thể hủy đơn khi đơn ở trạng thái 'pending'
            if (status === 'cancelled' && order.status !== 'pending') {
                return res.status(400).json({
                    success: false,
                    message: 'Chỉ có thể hủy đơn hàng khi đơn đang ở trạng thái "Chờ xử lý"'
                });
            }

            // User không thể cập nhật các trạng thái khác (chỉ admin mới có quyền)
            if (status && status !== 'cancelled') {
                return res.status(403).json({
                    success: false,
                    message: 'Bạn không có quyền cập nhật trạng thái này'
                });
            }
        }

        if (status) order.status = status;
        if (trackingNumber) order.trackingNumber = trackingNumber;
        order.updatedAt = new Date();

        await order.save();

        return res.json({
            success: true,
            message: 'Cập nhật trạng thái đơn hàng thành công',
            data: order
        });
    } catch (err) {
        console.error('/orders/:id/status PATCH error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// ==================== ADMIN STATISTICS API ====================

// Lấy tổng quan thống kê
app.get('/admin/stats', fetchUser, async (req, res) => {
    try {
        // Tổng số sản phẩm
        const totalProducts = await Sanpham.countDocuments();

        // Tổng số khách hàng
        const totalCustomers = await User.countDocuments();

        // Tổng số đơn hàng
        const totalOrders = await Order.countDocuments();

        // Tổng doanh thu (từ các đơn hàng đã giao)
        const revenueResult = await Order.aggregate([
            {
                $match: {
                    status: { $in: ['delivered', 'shipped', 'processing', 'confirmed'] },
                    paymentStatus: { $ne: 'refunded' }
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$total' },
                    totalOrders: { $sum: 1 }
                }
            }
        ]);

        const totalRevenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;
        const paidOrders = revenueResult.length > 0 ? revenueResult[0].totalOrders : 0;

        // Đơn hàng theo trạng thái
        const ordersByStatus = await Order.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        const statusCounts = {
            pending: 0,
            confirmed: 0,
            processing: 0,
            shipped: 0,
            delivered: 0,
            cancelled: 0
        };

        ordersByStatus.forEach(item => {
            statusCounts[item._id] = item.count;
        });

        // Doanh thu hôm nay
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayRevenue = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: today },
                    status: { $in: ['delivered', 'shipped', 'processing', 'confirmed'] },
                    paymentStatus: { $ne: 'refunded' }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$total' }
                }
            }
        ]);

        const todayRevenueAmount = todayRevenue.length > 0 ? todayRevenue[0].total : 0;

        // Đơn hàng hôm nay
        const todayOrders = await Order.countDocuments({
            createdAt: { $gte: today }
        });

        return res.json({
            success: true,
            data: {
                totalCustomers,
                totalProducts,
                totalOrders,
                totalRevenue,
                paidOrders,
                todayRevenue: todayRevenueAmount,
                todayOrders,
                ordersByStatus: statusCounts
            }
        });
    } catch (err) {
        console.error('/admin/stats GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Doanh thu theo thời gian (7 ngày, 30 ngày, 12 tháng)
app.get('/admin/stats/revenue', fetchUser, async (req, res) => {
    try {
        const { period = '7days' } = req.query; // 7days, 30days, 12months

        let startDate = new Date();
        let groupFormat = {};

        if (period === '7days') {
            startDate.setDate(startDate.getDate() - 7);
            groupFormat = {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' },
                day: { $dayOfMonth: '$createdAt' }
            };
        } else if (period === '30days') {
            startDate.setDate(startDate.getDate() - 30);
            groupFormat = {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' },
                day: { $dayOfMonth: '$createdAt' }
            };
        } else if (period === '12months') {
            startDate.setMonth(startDate.getMonth() - 12);
            groupFormat = {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' }
            };
        }

        const revenueData = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate },
                    status: { $in: ['delivered', 'shipped', 'processing', 'confirmed'] },
                    paymentStatus: { $ne: 'refunded' }
                }
            },
            {
                $group: {
                    _id: groupFormat,
                    revenue: { $sum: '$total' },
                    orders: { $sum: 1 }
                }
            },
            {
                $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
            }
        ]);

        return res.json({
            success: true,
            data: revenueData
        });
    } catch (err) {
        console.error('/admin/stats/revenue GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Top sản phẩm bán chạy
app.get('/admin/stats/top-products', fetchUser, async (req, res) => {
    try {
        const { limit = 10 } = req.query;

        const topProducts = await Order.aggregate([
            {
                $unwind: '$items'
            },
            {
                $group: {
                    _id: '$items.productId',
                    productName: { $first: '$items.name' },
                    productImage: { $first: '$items.image' },
                    totalSold: { $sum: '$items.quantity' },
                    totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
                }
            },
            {
                $sort: { totalSold: -1 }
            },
            {
                $limit: parseInt(limit)
            }
        ]);

        return res.json({
            success: true,
            data: topProducts
        });
    } catch (err) {
        console.error('/admin/stats/top-products GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Đơn hàng mới nhất
app.get('/admin/stats/recent-orders', fetchUser, async (req, res) => {
    try {
        const { limit = 10 } = req.query;

        const recentOrders = await Order.find()
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .populate('userId', 'name email')
            .lean();

        return res.json({
            success: true,
            data: recentOrders
        });
    } catch (err) {
        console.error('/admin/stats/recent-orders GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Lấy danh sách tất cả khách hàng (với filter và pagination)
app.get('/admin/customers', fetchUser, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 20,
            search = '',
            sortBy = 'date',
            sortOrder = 'desc'
        } = req.query;

        // Build query
        const query = {};
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        // Calculate pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const sortOptions = {};
        sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

        // Get customers with pagination
        const customers = await User.find(query)
            .select('name email date _id')
            .sort(sortOptions)
            .skip(skip)
            .limit(parseInt(limit))
            .lean();

        // Get total count for pagination
        const totalCustomers = await User.countDocuments(query);

        // Get statistics for each customer
        const customersWithStats = await Promise.all(
            customers.map(async (customer) => {
                const orders = await Order.find({ userId: customer._id }).lean();
                const totalOrders = orders.length;
                const successfulOrders = orders.filter(o => o.status === 'delivered').length;
                const totalSpent = orders
                    .filter(o => o.status === 'delivered')
                    .reduce((sum, o) => sum + (o.total || 0), 0);

                return {
                    _id: customer._id,
                    id: `#${customer._id.toString().slice(-6)}`,
                    name: customer.name || 'N/A',
                    email: customer.email || 'N/A',
                    date: customer.date,
                    totalOrders,
                    successfulOrders,
                    totalSpent
                };
            })
        );

        return res.json({
            success: true,
            data: customersWithStats,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: totalCustomers,
                totalPages: Math.ceil(totalCustomers / parseInt(limit))
            }
        });
    } catch (err) {
        console.error('/admin/customers GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Test endpoint để kiểm tra API hoạt động
app.get('/admin/customers/test', fetchUser, async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        return res.json({
            success: true,
            message: 'API hoạt động bình thường',
            totalUsers: totalUsers
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Lấy danh sách khách hàng mới (PHẢI ĐẶT TRƯỚC route /admin/customers/:id để tránh conflict)
app.get('/admin/customers/new', fetchUser, async (req, res) => {
    try {
        // Kiểm tra kết nối database
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({
                success: false,
                message: 'Database not connected'
            });
        }

        const { limit = 10 } = req.query;

        // Lấy user không phải admin (role !== 'admin' hoặc role không tồn tại/null)
        const newCustomers = await User.find({
            $or: [
                { role: { $ne: 'admin' } },
                { role: { $exists: false } },
                { role: null }
            ]
        })
            .select('name email date _id createdAt role')
            .sort({ createdAt: -1, date: -1 })
            .limit(parseInt(limit))
            .lean();

        console.log(`Found ${newCustomers.length} new customers`);

        // Đếm số đơn hàng thành công của mỗi khách hàng
        const customersWithOrders = await Promise.all(
            newCustomers.map(async (customer) => {
                const successfulOrders = await Order.countDocuments({
                    userId: customer._id,
                    status: 'delivered'
                });
                return {
                    id: `#${customer._id.toString().slice(-6)}`,
                    name: customer.name || 'N/A',
                    email: customer.email || 'N/A',
                    date: customer.date || customer.createdAt,
                    createdAt: customer.createdAt,
                    orders: successfulOrders
                };
            })
        );

        return res.json({
            success: true,
            data: customersWithOrders
        });
    } catch (err) {
        console.error('/admin/customers/new GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Lấy chi tiết khách hàng
app.get('/admin/customers/:id', fetchUser, async (req, res) => {
    try {
        const customer = await User.findById(req.params.id)
            .select('name email date _id')
            .lean();

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Khách hàng không tồn tại'
            });
        }

        // Get all orders
        const orders = await Order.find({ userId: customer._id })
            .sort({ createdAt: -1 })
            .lean();

        const totalOrders = orders.length;
        const successfulOrders = orders.filter(o => o.status === 'delivered').length;
        const totalSpent = orders
            .filter(o => o.status === 'delivered')
            .reduce((sum, o) => sum + (o.total || 0), 0);

        return res.json({
            success: true,
            data: {
                ...customer,
                totalOrders,
                successfulOrders,
                totalSpent,
                orders: orders.slice(0, 10) // Chỉ trả về 10 đơn hàng gần nhất
            }
        });
    } catch (err) {
        console.error('/admin/customers/:id GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Lấy lịch sử đơn hàng của khách hàng (ĐẶT SAU route /admin/customers/new)
app.get('/admin/customers/:id/orders', fetchUser, async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const orders = await Order.find({ userId: req.params.id })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .lean();

        const totalOrders = await Order.countDocuments({ userId: req.params.id });

        return res.json({
            success: true,
            data: orders,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: totalOrders,
                totalPages: Math.ceil(totalOrders / parseInt(limit))
            }
        });
    } catch (err) {
        console.error('/admin/customers/:id/orders GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// ==================== SYSTEM SETTINGS API ====================

// Schema cho System Settings
const SystemSettings = mongoose.model("SystemSettings", {
    key: {
        type: String,
        required: true,
        unique: true
    },
    value: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Helper function để lấy/cập nhật settings
const getSetting = async (key, defaultValue = null) => {
    try {
        const setting = await SystemSettings.findOne({ key });
        return setting ? setting.value : defaultValue;
    } catch (error) {
        console.error(`Error getting setting ${key}:`, error);
        return defaultValue;
    }
};

const setSetting = async (key, value) => {
    try {
        console.log(`Setting ${key} with value:`, value);
        const result = await SystemSettings.findOneAndUpdate(
            { key },
            { key, value, updatedAt: new Date() },
            { upsert: true, new: true }
        );
        console.log(`Setting ${key} saved:`, result);
        return true;
    } catch (error) {
        console.error(`Error setting ${key}:`, error);
        throw error; // Throw error để API có thể catch và trả về lỗi
    }
};

// API: Lấy thông tin cửa hàng (Public - không cần authentication)
app.get('/api/store-info', async (req, res) => {
    try {
        console.log('Fetching store info from database...');
        const storeInfo = await getSetting('storeInfo', {
            storeName: 'Sigma Vie',
            logo: '',
            address: '15 Đường 3/2, Quận 10, TP.Hồ Chí Minh',
            phone: '0384985984',
            email: 'sigmavie@gmail.com',
            description: '',
            facebook: '',
            instagram: '',
            zalo: ''
        });
        console.log('Store info retrieved:', storeInfo);
        return res.json({ success: true, data: storeInfo });
    } catch (err) {
        console.error('/api/store-info GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Lấy thông tin cửa hàng (Admin - cần authentication)
app.get('/admin/settings/store', fetchUser, async (req, res) => {
    try {
        const storeInfo = await getSetting('storeInfo', {
            storeName: 'Sigma Vie',
            logo: '',
            address: '',
            phone: '',
            email: '',
            description: '',
            facebook: '',
            instagram: '',
            zalo: ''
        });
        return res.json({ success: true, data: storeInfo });
    } catch (err) {
        console.error('/admin/settings/store GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Cập nhật thông tin cửa hàng
app.put('/admin/settings/store', fetchUser, async (req, res) => {
    try {
        const storeInfo = req.body;
        console.log('Updating store info:', storeInfo);
        if (!storeInfo || typeof storeInfo !== 'object') {
            return res.status(400).json({
                success: false,
                message: 'Dữ liệu không hợp lệ'
            });
        }
        const result = await setSetting('storeInfo', storeInfo);
        console.log('Store info saved successfully:', result);
        return res.json({ success: true, message: 'Cập nhật thông tin cửa hàng thành công' });
    } catch (err) {
        console.error('/admin/settings/store PUT error:', err);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi cập nhật thông tin cửa hàng',
            error: err.message
        });
    }
});

// API: Lấy danh sách danh mục
app.get('/admin/settings/categories', fetchUser, async (req, res) => {
    try {
        // Lấy từ settings nếu có, nếu không thì lấy từ sản phẩm
        let categories = await getSetting('categories', null);

        if (!categories || categories.length === 0) {
            // Lấy từ sản phẩm hiện có
            const products = await Sanpham.find({}, 'category').lean();
            const uniqueCategories = [...new Set(products.map(p => p.category).filter(Boolean))];
            categories = uniqueCategories.map(cat => ({ name: cat, order: 0 }));
        }

        return res.json({ success: true, data: categories });
    } catch (err) {
        console.error('/admin/settings/categories GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Thêm danh mục mới
app.post('/admin/settings/categories', fetchUser, async (req, res) => {
    try {
        const { name } = req.body;
        if (!name || !name.trim()) {
            return res.status(400).json({ success: false, message: 'Tên danh mục không được để trống' });
        }

        let categories = await getSetting('categories', []);
        if (!Array.isArray(categories)) {
            categories = [];
        }

        // Kiểm tra danh mục đã tồn tại chưa
        const categoryExists = categories.some(cat =>
            (cat.name || cat).toLowerCase() === name.trim().toLowerCase()
        );

        if (categoryExists) {
            return res.status(400).json({ success: false, message: 'Danh mục đã tồn tại' });
        }

        categories.push({ name: name.trim(), order: categories.length });
        await setSetting('categories', categories);

        return res.json({ success: true, message: 'Thêm danh mục thành công' });
    } catch (err) {
        console.error('/admin/settings/categories POST error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Xóa danh mục
app.delete('/admin/settings/categories/:categoryName', fetchUser, async (req, res) => {
    try {
        const categoryName = decodeURIComponent(req.params.categoryName);
        let categories = await getSetting('categories', []);

        if (!Array.isArray(categories)) {
            return res.status(400).json({ success: false, message: 'Không tìm thấy danh mục' });
        }

        // Kiểm tra xem có sản phẩm nào đang dùng danh mục này không
        const productsWithCategory = await Sanpham.countDocuments({ category: categoryName });
        if (productsWithCategory > 0) {
            return res.status(400).json({
                success: false,
                message: `Không thể xóa danh mục này vì có ${productsWithCategory} sản phẩm đang sử dụng`
            });
        }

        categories = categories.filter(cat => (cat.name || cat) !== categoryName);
        await setSetting('categories', categories);

        return res.json({ success: true, message: 'Xóa danh mục thành công' });
    } catch (err) {
        console.error('/admin/settings/categories DELETE error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Lấy cấu hình vận chuyển
app.get('/admin/settings/shipping', fetchUser, async (req, res) => {
    try {
        const shippingConfig = await getSetting('shippingConfig', {
            defaultFee: 30000,
            freeShippingThreshold: 500000,
            estimatedDays: 3
        });
        return res.json({ success: true, data: shippingConfig });
    } catch (err) {
        console.error('/admin/settings/shipping GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Cập nhật cấu hình vận chuyển
app.put('/admin/settings/shipping', fetchUser, async (req, res) => {
    try {
        const shippingConfig = req.body;
        await setSetting('shippingConfig', shippingConfig);
        return res.json({ success: true, message: 'Cập nhật cấu hình vận chuyển thành công' });
    } catch (err) {
        console.error('/admin/settings/shipping PUT error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// ==================== PROMOTIONS API ====================

// Schema cho Promotions
const Promotion = mongoose.model("Promotion", {
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ''
    },
    image: {
        type: String,
        default: ''
    },
    discountType: {
        type: String,
        enum: ['percentage', 'fixed'],
        default: 'percentage'
    },
    discountValue: {
        type: Number,
        required: true,
        min: 0
    },
    minPurchase: {
        type: Number,
        default: 0,
        min: 0
    },
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        required: true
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

// API: Lấy danh sách khuyến mãi
// API Public: Lấy danh sách khuyến mãi đang hoạt động (cho frontend)
app.get('/promotions', async (req, res) => {
    try {
        const currentDate = new Date();
        console.log('Fetching promotions, current date:', currentDate);

        // Lấy tất cả khuyến mãi active (không filter theo thời gian để test)
        // Sau đó filter ở frontend nếu cần
        const allPromotions = await Promotion.find({
            isActive: true
        }).sort({ createdAt: -1 }).lean();

        console.log('Total active promotions found:', allPromotions.length);

        // Filter khuyến mãi đang diễn ra hoặc sắp diễn ra
        const activePromotions = allPromotions.filter(promo => {
            const startDate = new Date(promo.startDate);
            const endDate = new Date(promo.endDate);
            const isCurrentlyActive = startDate <= currentDate && endDate >= currentDate;
            const isUpcoming = startDate > currentDate;

            console.log(`Promotion "${promo.title}": start=${startDate}, end=${endDate}, active=${isCurrentlyActive}, upcoming=${isUpcoming}`);

            // Hiển thị cả khuyến mãi đang diễn ra và sắp diễn ra
            return isCurrentlyActive || isUpcoming;
        });

        console.log('Active/upcoming promotions:', activePromotions.length);

        return res.json({
            success: true,
            data: activePromotions,
            debug: {
                totalActive: allPromotions.length,
                filtered: activePromotions.length,
                currentDate: currentDate
            }
        });
    } catch (err) {
        console.error('/promotions GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API Admin: Lấy tất cả khuyến mãi (kể cả không hoạt động)
app.get('/admin/settings/promotions', fetchUser, async (req, res) => {
    try {
        const promotions = await Promotion.find().sort({ createdAt: -1 }).lean();
        return res.json({ success: true, data: promotions });
    } catch (err) {
        console.error('/admin/settings/promotions GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Upload hình ảnh khuyến mãi
// Lưu ý: Route này phải được đặt TRƯỚC route POST '/admin/settings/promotions' để tránh conflict
app.post('/admin/settings/promotions/upload-image', fetchUser, upload.single('promotionImage'), async (req, res) => {
    try {
        console.log('Upload promotion image endpoint called');
        console.log('Request file:', req.file);
        console.log('Request body:', req.body);

        if (!req.file) {
            console.error('No file uploaded');
            return res.status(400).json({
                success: false,
                message: 'Không có file được upload'
            });
        }

        const port = process.env.PORT || 4000;
        const imageUrl = `http://localhost:${port}/hinhanh/${req.file.filename}`;
        console.log('Image uploaded successfully:', imageUrl);

        return res.json({
            success: true,
            message: 'Upload hình ảnh thành công',
            data: { url: imageUrl }
        });
    } catch (err) {
        console.error('/admin/settings/promotions/upload-image POST error:', err);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi upload hình ảnh',
            error: err.message
        });
    }
});

// API: Thêm khuyến mãi mới
app.post('/admin/settings/promotions', fetchUser, async (req, res) => {
    try {
        const promotionData = req.body;

        // Validate
        if (!promotionData.title || !promotionData.startDate || !promotionData.endDate) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng điền đầy đủ thông tin'
            });
        }

        if (new Date(promotionData.endDate) < new Date(promotionData.startDate)) {
            return res.status(400).json({
                success: false,
                message: 'Ngày kết thúc phải sau ngày bắt đầu'
            });
        }

        const promotion = new Promotion({
            title: promotionData.title,
            description: promotionData.description || '',
            image: promotionData.image || '',
            discountType: promotionData.discountType || 'percentage',
            discountValue: promotionData.discountValue || 0,
            minPurchase: promotionData.minPurchase || 0,
            startDate: new Date(promotionData.startDate),
            endDate: new Date(promotionData.endDate),
            isActive: promotionData.isActive !== undefined ? promotionData.isActive : true
        });

        await promotion.save();
        return res.json({ success: true, message: 'Thêm khuyến mãi thành công', data: promotion });
    } catch (err) {
        console.error('/admin/settings/promotions POST error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Cập nhật khuyến mãi
app.put('/admin/settings/promotions/:id', fetchUser, async (req, res) => {
    try {
        const { id } = req.params;
        const promotionData = req.body;

        if (!promotionData.title || !promotionData.startDate || !promotionData.endDate) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng điền đầy đủ thông tin'
            });
        }

        if (new Date(promotionData.endDate) < new Date(promotionData.startDate)) {
            return res.status(400).json({
                success: false,
                message: 'Ngày kết thúc phải sau ngày bắt đầu'
            });
        }

        const promotion = await Promotion.findByIdAndUpdate(
            id,
            {
                title: promotionData.title,
                description: promotionData.description || '',
                image: promotionData.image !== undefined ? promotionData.image : undefined,
                discountType: promotionData.discountType || 'percentage',
                discountValue: promotionData.discountValue || 0,
                minPurchase: promotionData.minPurchase || 0,
                startDate: new Date(promotionData.startDate),
                endDate: new Date(promotionData.endDate),
                isActive: promotionData.isActive !== undefined ? promotionData.isActive : true,
                updatedAt: new Date()
            },
            { new: true }
        );

        if (!promotion) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy khuyến mãi'
            });
        }

        return res.json({ success: true, message: 'Cập nhật khuyến mãi thành công', data: promotion });
    } catch (err) {
        console.error('/admin/settings/promotions PUT error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Xóa khuyến mãi
app.delete('/admin/settings/promotions/:id', fetchUser, async (req, res) => {
    try {
        const { id } = req.params;
        const promotion = await Promotion.findByIdAndDelete(id);

        if (!promotion) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy khuyến mãi'
            });
        }

        return res.json({ success: true, message: 'Xóa khuyến mãi thành công' });
    } catch (err) {
        console.error('/admin/settings/promotions DELETE error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Lấy tất cả đơn hàng cho admin (với filter và pagination)
app.get('/admin/orders', fetchUser, async (req, res) => {
    try {
        const {
            status,
            page = 1,
            limit = 20,
            search = '',
            sortBy = 'createdAt',
            sortOrder = 'desc'
        } = req.query;

        // Build query
        const query = {};
        if (status && status !== 'all') {
            query.status = status;
        }

        // Search by order number or customer name
        if (search) {
            query.$or = [
                { orderNumber: { $regex: search, $options: 'i' } },
                { 'shippingAddress.fullName': { $regex: search, $options: 'i' } },
                { 'shippingAddress.phone': { $regex: search, $options: 'i' } }
            ];
        }

        // Calculate pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const sortOptions = {};
        sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

        // Get orders with pagination
        const orders = await Order.find(query)
            .sort(sortOptions)
            .skip(skip)
            .limit(parseInt(limit))
            .populate('userId', 'name email')
            .lean();

        // Get total count for pagination
        const totalOrders = await Order.countDocuments(query);

        return res.json({
            success: true,
            data: orders,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: totalOrders,
                totalPages: Math.ceil(totalOrders / parseInt(limit))
            }
        });
    } catch (err) {
        console.error('/admin/orders GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// ==================== PAYMENT API ====================

// Lấy thông tin đơn hàng cần thanh toán (public - không cần auth để user có thể thanh toán)
app.get('/payment/order/:orderId', async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId).lean();

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Đơn hàng không tồn tại'
            });
        }

        // Trả về đầy đủ thông tin đơn hàng
        return res.json({
            success: true,
            data: {
                _id: order._id,
                orderId: order._id,
                orderNumber: order.orderNumber,
                total: order.total,
                paymentMethod: order.paymentMethod,
                paymentStatus: order.paymentStatus,
                status: order.status,
                transactionId: order.trackingNumber || ''
            }
        });
    } catch (err) {
        console.error('/payment/order/:orderId GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Mock Payment Gateway đã được xóa - chỉ sử dụng VNPay

// Xác nhận thanh toán trực tiếp từ orderId (cho ZaloPay và các phương thức khác không có transaction)
// Lưu ý: Endpoint này vẫn hoạt động cho ZaloPay (QR Code ngân hàng)
// Có thể dùng bởi cả user và admin (không cần auth để user có thể tự xác nhận, nhưng admin cũng có thể dùng)
app.post('/payment/confirm/:orderId', async (req, res) => {
    try {
        const { orderId } = req.params;
        const { status, paymentMethod } = req.body;

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Đơn hàng không tồn tại'
            });
        }

        if (order.paymentStatus === 'paid') {
            return res.json({
                success: true,
                message: 'Đơn hàng đã được thanh toán trước đó',
                data: {
                    orderId: order._id,
                    orderNumber: order.orderNumber,
                    paymentStatus: 'paid'
                }
            });
        }

        if (status === 'success') {
            // Cập nhật trạng thái thanh toán
            order.paymentStatus = 'paid';
            order.status = 'confirmed'; // Tự động xác nhận khi thanh toán thành công
            order.updatedAt = new Date();
            await order.save();

            // Trừ số lượng sản phẩm trong kho khi thanh toán thành công
            for (const orderItem of order.items) {
                const product = await Sanpham.findOne({ id: orderItem.productId });
                if (product && product.stock !== undefined) {
                    product.stock = Math.max(0, product.stock - orderItem.quantity);
                    await product.save();
                    console.log(`Đã trừ ${orderItem.quantity} sản phẩm ID ${orderItem.productId} khỏi kho. Số lượng còn lại: ${product.stock}`);
                }
            }

            // Xóa giỏ hàng nếu chưa xóa
            const user = await User.findById(order.userId);
            if (user && user.cartData) {
                user.cartData = {};
                await user.save();
            }

            // Lưu thông báo thanh toán mới cho admin (khi admin xác nhận)
            try {
                await setSetting('latestPaymentNotification', {
                    orderId: order._id.toString(),
                    orderNumber: order.orderNumber,
                    total: order.total,
                    customerName: order.shippingAddress?.fullName || 'N/A',
                    timestamp: new Date()
                });
            } catch (notifyError) {
                console.error('Error saving payment notification:', notifyError);
            }

            return res.json({
                success: true,
                message: 'Thanh toán thành công',
                data: {
                    orderId: order._id,
                    orderNumber: order.orderNumber,
                    paymentStatus: 'paid',
                    status: 'confirmed'
                }
            });
        } else {
            return res.json({
                success: false,
                message: 'Thanh toán thất bại',
                data: {
                    orderId: order._id,
                    orderNumber: order.orderNumber,
                    paymentStatus: 'unpaid'
                }
            });
        }
    } catch (err) {
        console.error('/payment/confirm/:orderId POST error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Thông báo thanh toán mới cho admin (public - để frontend có thể gọi)
app.post('/admin/notify-payment', async (req, res) => {
    try {
        const { orderId, orderNumber, total } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu orderId'
            });
        }

        // Lưu thông báo thanh toán mới
        await setSetting('latestPaymentNotification', {
            orderId: orderId,
            orderNumber: orderNumber || '',
            total: total || 0,
            timestamp: new Date()
        });

        return res.json({
            success: true,
            message: 'Thông báo đã được gửi'
        });
    } catch (err) {
        console.error('/admin/notify-payment POST error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// API: Lấy thông báo thanh toán mới (Admin)
app.get('/admin/payment-notifications', fetchUser, async (req, res) => {
    try {
        const notification = await getSetting('latestPaymentNotification', null);
        return res.json({
            success: true,
            data: notification
        });
    } catch (err) {
        console.error('/admin/payment-notifications GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Kiểm tra trạng thái thanh toán
app.get('/payment/status/:orderId', async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId).lean();

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Đơn hàng không tồn tại'
            });
        }

        return res.json({
            success: true,
            data: {
                orderId: order._id,
                orderNumber: order.orderNumber,
                paymentStatus: order.paymentStatus,
                status: order.status,
                total: order.total
            }
        });
    } catch (err) {
        console.error('/payment/status/:orderId GET error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// ==================== VNPAY PAYMENT API ====================

// Tạo URL thanh toán VNPay
app.post('/payment/vnpay/create', async (req, res) => {
    try {
        const { orderId, bankCode } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu orderId'
            });
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Đơn hàng không tồn tại'
            });
        }

        if (order.paymentStatus === 'paid') {
            return res.status(400).json({
                success: false,
                message: 'Đơn hàng đã được thanh toán'
            });
        }

        // Lấy IP của khách hàng
        const clientIp = req.headers['x-forwarded-for'] ||
            req.headers['x-real-ip'] ||
            req.connection.remoteAddress ||
            req.socket.remoteAddress ||
            '127.0.0.1';

        // Tạo payment URL từ VNPay
        const tmnCode = process.env.VNP_TMNCODE || '40C3JZUT';
        const secretKey = process.env.VNP_HASH_SECRET || 'LOF3S0AYTTPJAXN2NGSJ6VY9L2PFYPKV';
        const vnpUrl = process.env.VNP_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
        const returnUrl = process.env.VNP_RETURN_URL || `${process.env.BACKEND_URL || 'http://localhost:4000'}/vnpay_return`;

        if (!tmnCode || !secretKey) {
            return res.status(400).json({
                success: false,
                message: 'Lỗi cấu hình VNPay. Vui lòng kiểm tra file .env (VNP_TMNCODE, VNP_HASH_SECRET)'
            });
        }

        const createDate = moment().format('YYYYMMDDHHmmss');
        // Đảm bảo giá tiền là số nguyên và tính bằng xu (x100)
        const amount = Math.round(order.total);

        // Lấy thông tin website cửa hàng từ env hoặc dùng mặc định
        const storeWebsite = process.env.STORE_WEBSITE || process.env.FRONTEND_URL || 'http://localhost:3000';
        const storeName = process.env.STORE_NAME || 'Sigma Vie';

        let vnp_Params = {
            vnp_Version: '2.1.0',
            vnp_Command: 'pay',
            vnp_TmnCode: tmnCode,
            vnp_Locale: 'vn',
            vnp_CurrCode: 'VND',
            vnp_TxnRef: order._id.toString(),
            vnp_OrderInfo: `Thanh toan don hang ${order.orderNumber} - ${storeName} - ${storeWebsite}`,
            vnp_OrderType: 'other',
            vnp_Amount: amount * 100, // Chuyển từ VND sang xu (x100)
            vnp_ReturnUrl: returnUrl,
            vnp_IpAddr: clientIp,
            vnp_CreateDate: createDate
        };

        if (bankCode && bankCode !== '') {
            vnp_Params['vnp_BankCode'] = bankCode;
        }

        // Sắp xếp và ký
        const sortedParams = sortObject(vnp_Params);
        const signData = qs.stringify(sortedParams, { encode: false });
        const hmac = crypto.createHmac('sha512', secretKey);
        const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
        sortedParams['vnp_SecureHash'] = signed;

        // Tạo URL
        const paymentUrl = `${vnpUrl}?${qs.stringify(sortedParams, { encode: false })}`;

        // Lưu transaction ID vào order (dùng orderId làm vnp_TxnRef)
        order.trackingNumber = order._id.toString();
        await order.save();

        return res.json({
            success: true,
            data: {
                paymentUrl: paymentUrl,
                orderId: order._id,
                orderNumber: order.orderNumber,
                amount: order.total
            }
        });
    } catch (err) {
        console.error('/payment/vnpay/create POST error:', err);
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: err.message
        });
    }
});

// Xử lý callback từ VNPay (Return URL - khi user quay lại từ VNPay) - Endpoint mới theo code của bạn
app.get('/vnpay_return', async (req, res) => {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    try {
        let vnp_Params = req.query;

        // Kiểm tra responseCode NGAY ĐẦU - nếu hủy/thất bại thì redirect luôn
        const responseCode = vnp_Params['vnp_ResponseCode'];
        if (!responseCode || responseCode !== '00') {
            // Khi hủy thanh toán hoặc thất bại, redirect về trang chủ ngay
            console.log('VNPay return - Hủy/Thất bại. ResponseCode:', responseCode);
            return res.redirect(frontendUrl);
        }

        const secureHash = vnp_Params['vnp_SecureHash'];
        delete vnp_Params['vnp_SecureHash'];
        delete vnp_Params['vnp_SecureHashType'];

        // ✅ Kiểm tra chữ ký
        const tmnCode = process.env.VNP_TMNCODE || '40C3JZUT';
        const secretKey = process.env.VNP_HASH_SECRET || 'LOF3S0AYTTPJAXN2NGSJ6VY9L2PFYPKV';

        const sortedParams = sortObject(vnp_Params);
        const signData = qs.stringify(sortedParams, { encode: false });
        const hmac = crypto.createHmac('sha512', secretKey);
        const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

        if (secureHash !== signed) {
            // Nếu sai chữ ký, redirect về trang chủ
            console.log('VNPay return - Sai chữ ký');
            return res.redirect(frontendUrl);
        }

        const txnRef = vnp_Params['vnp_TxnRef']; // chính là order_id
        const transactionNo = vnp_Params['vnp_TransactionNo'];
        const bankCode = vnp_Params['vnp_BankCode'];

        // Tìm đơn hàng và cập nhật trạng thái
        const order = await Order.findById(txnRef);
        if (order && order.paymentStatus !== 'paid') {
            order.paymentStatus = 'paid';
            order.status = 'confirmed';
            order.trackingNumber = transactionNo;
            order.updatedAt = new Date();
            await order.save();

            // Trừ số lượng sản phẩm trong kho khi thanh toán thành công
            for (const orderItem of order.items) {
                const product = await Sanpham.findOne({ id: orderItem.productId });
                if (product && product.stock !== undefined) {
                    product.stock = Math.max(0, product.stock - orderItem.quantity);
                    await product.save();
                    console.log(`Đã trừ ${orderItem.quantity} sản phẩm ID ${orderItem.productId} khỏi kho. Số lượng còn lại: ${product.stock}`);
                }
            }

            // Xóa giỏ hàng
            const user = await User.findById(order.userId);
            if (user && user.cartData) {
                user.cartData = {};
                await user.save();
            }

            // Thông báo cho admin
            try {
                // Kiểm tra nếu là thanh toán bằng thẻ test NCB
                const isTestCard = bankCode === 'NCB';
                const paymentMessage = isTestCard ? 'Đã chuyển khoản' : 'Đã thanh toán';

                await setSetting('latestPaymentNotification', {
                    orderId: order._id.toString(),
                    orderNumber: order.orderNumber,
                    total: order.total,
                    customerName: order.shippingAddress?.fullName || 'N/A',
                    paymentMethod: order.paymentMethod || 'vnpay',
                    paymentStatus: paymentMessage,
                    bankCode: bankCode || '',
                    timestamp: new Date()
                });
            } catch (notifyError) {
                console.error('Error saving payment notification:', notifyError);
            }
        }

        // ✅ Trả về giao diện xác nhận thành công
        return res.send(`
            <h2 style="color:green;">✅ Thanh toán thành công!</h2>
            <p>Đơn hàng: ${txnRef}</p>
            <p>Mã giao dịch: ${transactionNo}</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}">Quay lại trang chủ</a>
        `);

    } catch (error) {
        console.error('❌ Lỗi xử lý callback VNPAY:', error);
        // Khi có lỗi, redirect về trang chủ thay vì hiển thị lỗi
        return res.redirect(frontendUrl);
    }
});

// Xử lý callback từ VNPay (Return URL - khi user quay lại từ VNPay) - Endpoint cũ (giữ lại để tương thích)
app.get('/payment/vnpay-return', async (req, res) => {
    try {
        const vnp_Params = req.query;

        // Xác thực chữ ký
        const secureHash = vnp_Params['vnp_SecureHash'];
        const tmnCode = process.env.VNP_TMNCODE || '40C3JZUT';
        const secretKey = process.env.VNP_HASH_SECRET || 'LOF3S0AYTTPJAXN2NGSJ6VY9L2PFYPKV';

        const vnp_Params_copy = { ...vnp_Params };
        delete vnp_Params_copy['vnp_SecureHash'];
        delete vnp_Params_copy['vnp_SecureHashType'];

        const sortedParams = sortObject(vnp_Params_copy);
        const signData = qs.stringify(sortedParams, { encode: false });
        const hmac = crypto.createHmac('sha512', secretKey);
        const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

        if (secureHash !== signed) {
            return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/vnpay-return?success=false&message=Chữ ký không hợp lệ`);
        }

        const orderId = vnp_Params.vnp_TxnRef;
        const responseCode = vnp_Params.vnp_ResponseCode;
        const transactionId = vnp_Params.vnp_TransactionNo;
        const amount = parseInt(vnp_Params.vnp_Amount) / 100; // Chuyển từ xu về VND

        // Tìm đơn hàng
        const order = await Order.findById(orderId);
        if (!order) {
            return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/vnpay-return?success=false&message=Không tìm thấy đơn hàng`);
        }

        // Kiểm tra số tiền
        if (amount !== order.total) {
            return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/vnpay-return?success=false&message=Số tiền không khớp`);
        }

        // Xử lý kết quả thanh toán
        if (responseCode === '00') {
            // Thanh toán thành công
            if (order.paymentStatus !== 'paid') {
                order.paymentStatus = 'paid';
                order.status = 'confirmed';
                order.trackingNumber = transactionId;
                order.updatedAt = new Date();
                await order.save();

                // Trừ số lượng sản phẩm trong kho khi thanh toán thành công
                for (const orderItem of order.items) {
                    const product = await Sanpham.findOne({ id: orderItem.productId });
                    if (product && product.stock !== undefined) {
                        product.stock = Math.max(0, product.stock - orderItem.quantity);
                        await product.save();
                        console.log(`Đã trừ ${orderItem.quantity} sản phẩm ID ${orderItem.productId} khỏi kho. Số lượng còn lại: ${product.stock}`);
                    }
                }

                // Xóa giỏ hàng
                const user = await User.findById(order.userId);
                if (user && user.cartData) {
                    user.cartData = {};
                    await user.save();
                }

                // Thông báo cho admin
                try {
                    // Kiểm tra nếu là thanh toán bằng thẻ test NCB
                    const bankCode = vnp_Params['vnp_BankCode'];
                    const isTestCard = bankCode === 'NCB';
                    const paymentMessage = isTestCard ? 'Đã chuyển khoản' : 'Đã thanh toán';

                    await setSetting('latestPaymentNotification', {
                        orderId: order._id.toString(),
                        orderNumber: order.orderNumber,
                        total: order.total,
                        customerName: order.shippingAddress?.fullName || 'N/A',
                        paymentMethod: order.paymentMethod || 'vnpay',
                        paymentStatus: paymentMessage,
                        bankCode: bankCode || '',
                        timestamp: new Date()
                    });
                } catch (notifyError) {
                    console.error('Error saving payment notification:', notifyError);
                }
            }

            return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/vnpay-return?success=true&orderId=${orderId}&orderNumber=${order.orderNumber}`);
        } else {
            // Thanh toán thất bại
            const message = getVNPayResponseMessage(responseCode);
            return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/vnpay-return?success=false&message=${encodeURIComponent(message)}&orderId=${orderId}`);
        }
    } catch (err) {
        console.error('/payment/vnpay-return GET error:', err);
        return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/vnpay-return?success=false&message=Lỗi xử lý thanh toán`);
    }
});

// Xử lý IPN (Instant Payment Notification) từ VNPay
// VNPay sẽ gọi URL này để thông báo kết quả thanh toán (server-to-server)
// Hỗ trợ cả GET và POST (theo code demo VNPay)
app.get('/payment/vnpay-ipn', async (req, res) => {
    return handleVNPayIPN(req.query, res);
});

app.post('/payment/vnpay-ipn', async (req, res) => {
    return handleVNPayIPN(req.body, res);
});

// Function xử lý IPN (theo code demo VNPay)
async function handleVNPayIPN(vnp_Params, res) {
    try {
        const secureHash = vnp_Params['vnp_SecureHash'];
        const orderId = vnp_Params['vnp_TxnRef'];
        const rspCode = vnp_Params['vnp_ResponseCode'];

        const vnp_Params_copy = { ...vnp_Params };
        delete vnp_Params_copy['vnp_SecureHash'];
        delete vnp_Params_copy['vnp_SecureHashType'];

        // Xác thực chữ ký
        const tmnCode = process.env.VNP_TMNCODE || '40C3JZUT';
        const secretKey = process.env.VNP_HASH_SECRET || 'LOF3S0AYTTPJAXN2NGSJ6VY9L2PFYPKV';

        const sortedParams = sortObject(vnp_Params_copy);
        const signData = qs.stringify(sortedParams, { encode: false });
        const hmac = crypto.createHmac('sha512', secretKey);
        const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

        if (secureHash !== signed) {
            return res.status(200).json({
                RspCode: '97',
                Message: 'Checksum failed'
            });
        }

        // Tìm đơn hàng
        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(200).json({
                RspCode: '01',
                Message: 'Order not found'
            });
        }

        // Kiểm tra số tiền
        const amount = parseInt(vnp_Params['vnp_Amount']) / 100; // Chuyển từ xu về VND
        if (amount !== order.total) {
            return res.status(200).json({
                RspCode: '04',
                Message: 'Invalid amount'
            });
        }

        // Kiểm tra paymentStatus (theo code demo: '0' = chưa thanh toán, '1' = thành công, '2' = thất bại)
        let paymentStatus = order.paymentStatus === 'unpaid' ? '0' : (order.paymentStatus === 'paid' ? '1' : '2');

        if (paymentStatus === '0') { // Chưa thanh toán
            if (rspCode === '00') {
                // Thanh toán thành công
                order.paymentStatus = 'paid';
                order.status = 'confirmed';
                order.trackingNumber = vnp_Params['vnp_TransactionNo'];
                order.updatedAt = new Date();
                await order.save();

                // Trừ số lượng sản phẩm trong kho khi thanh toán thành công
                for (const orderItem of order.items) {
                    const product = await Sanpham.findOne({ id: orderItem.productId });
                    if (product && product.stock !== undefined) {
                        product.stock = Math.max(0, product.stock - orderItem.quantity);
                        await product.save();
                        console.log(`Đã trừ ${orderItem.quantity} sản phẩm ID ${orderItem.productId} khỏi kho. Số lượng còn lại: ${product.stock}`);
                    }
                }

                // Xóa giỏ hàng
                const user = await User.findById(order.userId);
                if (user && user.cartData) {
                    user.cartData = {};
                    await user.save();
                }

                // Thông báo cho admin
                try {
                    // Kiểm tra nếu là thanh toán bằng thẻ test NCB
                    const bankCode = vnp_Params['vnp_BankCode'];
                    const isTestCard = bankCode === 'NCB';
                    const paymentMessage = isTestCard ? 'Đã chuyển khoản' : 'Đã thanh toán';

                    await setSetting('latestPaymentNotification', {
                        orderId: order._id.toString(),
                        orderNumber: order.orderNumber,
                        total: order.total,
                        customerName: order.shippingAddress?.fullName || 'N/A',
                        paymentMethod: order.paymentMethod || 'vnpay',
                        paymentStatus: paymentMessage,
                        bankCode: bankCode || '',
                        timestamp: new Date()
                    });
                } catch (notifyError) {
                    console.error('Error saving payment notification:', notifyError);
                }

                return res.status(200).json({
                    RspCode: '00',
                    Message: 'Success'
                });
            } else {
                // Thanh toán thất bại
                // Có thể cập nhật status nếu cần
                return res.status(200).json({
                    RspCode: '00',
                    Message: 'Success'
                });
            }
        } else {
            // Đơn hàng đã được cập nhật trạng thái thanh toán
            return res.status(200).json({
                RspCode: '02',
                Message: 'This order has been updated to the payment status'
            });
        }
    } catch (err) {
        console.error('/payment/vnpay-ipn error:', err);
        return res.status(200).json({
            RspCode: '99',
            Message: 'Unknown error'
        });
    }
}

// ==================== CHATBOT AI API ====================

// Import OpenAI
const OpenAI = require('openai');

// Khởi tạo OpenAI client (nếu có API key)
let openaiClient = null;
const openaiApiKey = process.env.OPENAI_API_KEY;

if (openaiApiKey && openaiApiKey !== 'YOUR_OPENAI_API_KEY') {
    openaiClient = new OpenAI({
        apiKey: openaiApiKey
    });
    console.log('✅ OpenAI client initialized');
} else {
    console.log('⚠️ OpenAI API key not found. Chatbot will use rule-based responses.');
}

// System prompt cho chatbot tư vấn thời trang
const SYSTEM_PROMPT = `Bạn là Stylist AI Tư Vấn của Sigma Vie - một cửa hàng thời trang trực tuyến chuyên về quần áo Nam, Nữ và Quần.

Nhiệm vụ của bạn:
- Tư vấn về sản phẩm thời trang, size, phong cách
- Hỗ trợ khách hàng về quy trình đặt hàng, thanh toán, vận chuyển
- Giải đáp thắc mắc về chính sách đổi trả, khuyến mãi
- Tư vấn phối đồ và chọn size phù hợp

Thông tin về Sigma Vie:
- Địa chỉ: 15 Đường 3/2, Quận 10, TP.Hồ Chí Minh
- Hotline: 0384985984
- Email: sigmavie@gmail.com
- Giờ làm việc: 8:00 - 22:00 (Thứ 2 - Chủ nhật)
- Phương thức thanh toán: VNPay (thẻ ATM, thẻ tín dụng, ví điện tử, Internet Banking), COD
- Vận chuyển: Miễn phí ship tại TP.HCM, 30.000đ cho các tỉnh thành khác, 3-5 ngày làm việc
- Đổi trả: Trong vòng 7 ngày, sản phẩm còn nguyên vẹn
- Sản phẩm: Cửa hàng có các sản phẩm dành cho Nam, Nữ và Quần

QUAN TRỌNG: 
1. Khi người dùng chào hỏi (chào, hello, hi, xin chào), bạn PHẢI trả lời với message sau:
"Chào bạn, cửa hàng thời trang Sigma Vie có thể hỗ trợ gì cho bạn hôm nay? Bạn đang quan tâm đến sản phẩm dành cho Nam hay Nữ, chương trình khuyến mãi hay cần tư vấn về dịch vụ?"

2. Khi người dùng gõ bất cứ gì mà không phải là câu hỏi cụ thể về sản phẩm, size, đặt hàng, thanh toán, vận chuyển, đổi trả, hoặc chào hỏi, bạn PHẢI trả lời với message sau đây:
"Cửa hàng Sigma Vie cung cấp các mặt hàng thời trang Nam, Nữ với chất liệu cao cấp, thiết kế trẻ trung hiện đại, giá cả hợp lý và giao hàng toàn quốc. Bạn đang tìm kiếm sản phẩm nào hoặc có nhu cầu về màu sắc, phong cách riêng, bạn vui lòng cho mình biết thêm nhé! Mình sẽ tư vấn chi tiết hơn cho bạn. 😊"

Hãy trả lời một cách thân thiện, chuyên nghiệp và hữu ích. Luôn sử dụng tiếng Việt.`;

// Chatbot endpoint - Stylist AI Tư Vấn
app.post('/chatbot/message', async (req, res) => {
    try {
        const { message, conversationHistory = [] } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập tin nhắn'
            });
        }

        const userMessage = message.trim();

        // Nếu có OpenAI API key, sử dụng AI
        if (openaiClient) {
            try {
                // Chuyển đổi conversationHistory sang format của OpenAI
                const messages = [
                    { role: 'system', content: SYSTEM_PROMPT },
                    ...conversationHistory.map(msg => ({
                        role: msg.role === 'user' ? 'user' : 'assistant',
                        content: msg.content
                    })),
                    { role: 'user', content: userMessage }
                ];

                const completion = await openaiClient.chat.completions.create({
                    model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
                    messages: messages,
                    temperature: 0.7,
                    max_tokens: 500
                });

                const aiResponse = completion.choices[0]?.message?.content || 'Xin lỗi, tôi không thể trả lời câu hỏi này.';

                return res.json({
                    success: true,
                    response: aiResponse
                });
            } catch (openaiError) {
                console.error('OpenAI API error:', openaiError);
                // Fallback về rule-based nếu OpenAI lỗi
                console.log('Falling back to rule-based responses');
            }
        }

        // Fallback: Rule-based responses (nếu không có OpenAI hoặc OpenAI lỗi)
        const userMessageLower = userMessage.toLowerCase();
        let response = '';
        let messages = []; // Array để trả về nhiều tin nhắn

        // BƯỚC 1: Tìm kiếm sản phẩm theo tên (trước khi xử lý các rule khác)
        // Loại bỏ các từ không cần thiết và tìm kiếm
        const stopWords = ['tôi', 'muốn', 'cần', 'cho', 'bạn', 'có', 'của', 'shop', 'cửa', 'hàng', 'sigma', 'vie', 'mình', 'xin', 'vui', 'lòng'];
        const genericWords = ['áo', 'quần', 'váy', 'đầm', 'sản phẩm', 'hàng'];

        // Các cụm từ đặc biệt (không bị split)
        const specialPhrases = ['áo dài', 'áo thun', 'áo sơ mi', 'áo khoác', 'áo polo', 'quần dài', 'quần short', 'quần jeans', 'quần kaki', 'quần tây', 'quần jogger'];

        // Kiểm tra xem có cụm từ đặc biệt không
        let searchQuery = userMessageLower.trim();
        let hasSpecialPhrase = false;

        for (const phrase of specialPhrases) {
            if (searchQuery.includes(phrase)) {
                searchQuery = phrase;
                hasSpecialPhrase = true;
                break;
            }
        }

        // Nếu không có cụm từ đặc biệt, xử lý như bình thường
        if (!hasSpecialPhrase) {
            const searchKeywords = searchQuery
                .replace(/[^\w\s]/g, ' ') // Loại bỏ ký tự đặc biệt
                .split(/\s+/)
                .filter(word => word.length > 2 && !stopWords.includes(word)); // Chỉ lấy từ có > 2 ký tự và không phải stop word

            // Chỉ tìm kiếm nếu có từ khóa cụ thể (không phải chỉ là từ chung chung)
            const hasSpecificKeywords = searchKeywords.some(keyword => !genericWords.includes(keyword));

            if (searchKeywords.length === 0 || !hasSpecificKeywords) {
                // Không có từ khóa cụ thể, bỏ qua tìm kiếm
                searchQuery = null;
            } else {
                searchQuery = searchKeywords.join('.*');
            }
        }

        if (searchQuery) {
            try {
                // Tìm kiếm sản phẩm theo tên (fuzzy search)
                // Thử tìm với cả cụm từ/cụm từ khóa trước
                let foundProducts = await Sanpham.find({
                    $or: [
                        { name: { $regex: searchQuery, $options: 'i' } },
                        { phan_loai: { $regex: searchQuery, $options: 'i' } }
                    ],
                    available: true
                })
                    .limit(2)
                    .lean();

                // Nếu không tìm thấy và không phải cụm từ đặc biệt, thử tìm với từng từ riêng lẻ
                if (foundProducts.length === 0 && !hasSpecialPhrase) {
                    const keywords = searchQuery.split('.*');
                    const keywordQueries = keywords.map(keyword => ({
                        $or: [
                            { name: { $regex: keyword, $options: 'i' } },
                            { phan_loai: { $regex: keyword, $options: 'i' } }
                        ]
                    }));

                    foundProducts = await Sanpham.find({
                        $or: keywordQueries,
                        available: true
                    })
                        .limit(2)
                        .lean();
                }

                if (foundProducts.length > 0) {
                    const formatPrice = (price) => {
                        if (!price) return '0₫';
                        return new Intl.NumberFormat('vi-VN').format(price) + '₫';
                    };
                    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

                    let productMessage = `Mình tìm thấy ${foundProducts.length} sản phẩm phù hợp với "${userMessage}":\n\n`;

                    foundProducts.forEach((product, index) => {
                        const productUrl = `${frontendUrl}/Sản Phẩm/${product.id}`;
                        productMessage += `${index + 1}. **${product.name}**\n`;
                        productMessage += `   Giá: ${formatPrice(product.new_price)}`;
                        if (product.old_price && product.old_price > product.new_price) {
                            productMessage += ` ~~${formatPrice(product.old_price)}~~`;
                        }
                        productMessage += `\n   [Xem chi tiết](${productUrl})\n\n`;
                    });

                    productMessage += `Bạn có thể click vào link "Xem chi tiết" để xem thông tin chi tiết và đặt hàng nhé! 😊`;

                    return res.json({
                        success: true,
                        response: productMessage
                    });
                }
            } catch (error) {
                // Tiếp tục xử lý các rule khác nếu tìm kiếm lỗi
            }
        }

        // Nhận diện danh mục: Nam, Nữ, Quần
        if (userMessageLower === 'nam' || userMessageLower === 'nữ' || userMessageLower === 'quần') {
            try {
                const category = userMessageLower === 'nam' ? 'Nam' : userMessageLower === 'nữ' ? 'Nữ' : 'Quần';
                const products = await Sanpham.find({
                    category: category,
                    available: true,
                    name: { $regex: 'áo', $options: 'i' } // Chỉ lấy áo
                })
                    .limit(10)
                    .lean();

                if (products.length > 0) {
                    const formatPrice = (price) => {
                        if (!price) return '0₫';
                        return new Intl.NumberFormat('vi-VN').format(price) + '₫';
                    };
                    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

                    let categoryMessage = `Dưới đây là các loại áo trong danh mục **${category}** tại Sigma Vie:\n\n`;

                    products.forEach((product, index) => {
                        const productUrl = `${frontendUrl}/Sản Phẩm/${product.id}`;
                        categoryMessage += `${index + 1}. **${product.name}**\n`;
                        categoryMessage += `   Giá: ${formatPrice(product.new_price)} ${product.old_price && product.old_price > product.new_price ? `~~${formatPrice(product.old_price)}~~` : ''}\n`;
                        categoryMessage += `   [Xem chi tiết](${productUrl})\n\n`;
                    });

                    categoryMessage += `Bạn có thể xem thêm các sản phẩm khác trong danh mục ${category} trên website hoặc cho mình biết bạn đang tìm kiếm loại áo nào cụ thể nhé! 😊`;

                    return res.json({
                        success: true,
                        response: categoryMessage
                    });
                } else {
                    return res.json({
                        success: true,
                        response: `Hiện tại chúng tôi chưa có sản phẩm áo trong danh mục ${category}. Bạn có thể xem các sản phẩm khác tại website nhé!`
                    });
                }
            } catch (error) {
                console.error('Error fetching category products:', error);
                return res.json({
                    success: true,
                    response: `Xin lỗi, tôi không thể tìm sản phẩm lúc này. Bạn vui lòng thử lại sau hoặc xem trực tiếp trên website nhé!`
                });
            }
        }

        // Nhận diện loại áo cụ thể: áo polo, áo thun, áo sơ mi, áo khoác
        const specificShirtTypes = {
            'áo polo': {
                description: 'Áo Polo là loại áo có cổ bẻ, thường có 2-3 nút cài, thiết kế thanh lịch và lịch sự. Áo Polo phù hợp cho cả công sở và các dịp casual, dễ phối đồ và tạo vẻ ngoài chuyên nghiệp.',
                keywords: ['polo', 'cổ bẻ']
            },
            'áo thun': {
                description: 'Áo thun là loại áo phổ biến nhất, thiết kế đơn giản, thoải mái và dễ mặc. Áo thun phù hợp cho mọi hoàn cảnh, từ đi chơi, tập thể thao đến mặc ở nhà. Chất liệu thường là cotton hoặc vải tổng hợp, thoáng mát và dễ giặt.',
                keywords: ['thun', 't-shirt', 'tee']
            },
            'áo sơ mi': {
                description: 'Áo sơ mi là loại áo có cổ và cúc cài, thiết kế thanh lịch và chuyên nghiệp. Áo sơ mi phù hợp cho công sở, các dịp trang trọng hoặc khi bạn muốn tạo vẻ ngoài lịch sự. Có nhiều kiểu dáng từ form rộng đến slim fit.',
                keywords: ['sơ mi', 'shirt', 'cổ áo']
            },
            'áo khoác': {
                description: 'Áo khoác là loại áo mặc ngoài, giúp giữ ấm và tạo phong cách. Có nhiều loại áo khoác như áo khoác gió, áo khoác dù, áo khoác len, áo khoác da. Phù hợp cho mùa lạnh hoặc khi bạn muốn tạo điểm nhấn cho outfit.',
                keywords: ['khoác', 'jacket', 'coat']
            }
        };

        // Kiểm tra loại áo cụ thể (chỉ khi không phải là "áo" đơn thuần)
        let matchedShirtType = null;
        if (userMessageLower !== 'áo' && userMessageLower !== 'ao') {
            for (const [shirtType, info] of Object.entries(specificShirtTypes)) {
                // Kiểm tra xem có chứa loại áo cụ thể không
                const hasShirtType = info.keywords.some(keyword => userMessageLower.includes(keyword));
                if (hasShirtType && userMessageLower.includes('áo')) {
                    matchedShirtType = { type: shirtType, ...info };
                    break;
                }
            }
        }

        if (matchedShirtType) {
            try {
                // Tìm sản phẩm theo loại áo
                const products = await Sanpham.find({
                    $or: [
                        { name: { $regex: matchedShirtType.keywords.join('|'), $options: 'i' } },
                        { phan_loai: { $regex: matchedShirtType.keywords.join('|'), $options: 'i' } }
                    ],
                    available: true
                })
                    .limit(3)
                    .lean();

                const formatPrice = (price) => {
                    if (!price) return '0₫';
                    return new Intl.NumberFormat('vi-VN').format(price) + '₫';
                };
                const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

                let shirtMessage = `**${matchedShirtType.type.charAt(0).toUpperCase() + matchedShirtType.type.slice(1)}**\n\n${matchedShirtType.description}\n\n`;

                if (products.length > 0) {
                    shirtMessage += `Dưới đây là một số mẫu ${matchedShirtType.type} tại Sigma Vie:\n\n`;
                    products.forEach((product, index) => {
                        const productUrl = `${frontendUrl}/Sản Phẩm/${product.id}`;
                        shirtMessage += `${index + 1}. **${product.name}**\n`;
                        shirtMessage += `   Giá: ${formatPrice(product.new_price)} ${product.old_price && product.old_price > product.new_price ? `~~${formatPrice(product.old_price)}~~` : ''}\n`;
                        shirtMessage += `   [Xem chi tiết](${productUrl})\n\n`;
                    });
                } else {
                    shirtMessage += `Hiện tại chúng tôi đang cập nhật thêm các mẫu ${matchedShirtType.type}. Bạn có thể xem các sản phẩm khác trên website nhé!`;
                }

                return res.json({
                    success: true,
                    response: shirtMessage
                });
            } catch (error) {
                console.error('Error fetching shirt products:', error);
                return res.json({
                    success: true,
                    response: `Xin lỗi, tôi không thể tìm sản phẩm lúc này. Bạn vui lòng thử lại sau hoặc xem trực tiếp trên website nhé!`
                });
            }
        }

        // Nhận diện từ khóa "áo" (chung chung)
        if (userMessageLower === 'áo' || userMessageLower === 'ao') {
            return res.json({
                success: true,
                response: 'Bạn đang quan tâm đến áo, nhưng bạn có thể cho mình biết rõ hơn về loại áo bạn cần không? (ví dụ: áo thun, áo sơ mi, áo khoác, kiểu dáng, màu sắc hoặc mục đích sử dụng). Như vậy mình sẽ dễ dàng gợi ý sản phẩm phù hợp nhất cho bạn nhé! 😊'
            });
        }

        // Nhận diện từ khóa sản phẩm khác
        const productKeywords = {
            'quần': { category: 'Quần', question: 'Bạn đang tìm quần gì? Quần dài, quần short, hay quần jean?' },
            'giày': { category: 'Giày', question: 'Bạn muốn giày thể thao, giày da hay giày sneaker?' },
            'váy': { category: 'Váy', question: 'Bạn thích váy ngắn, váy dài hay váy xòe?' }
        };

        // Kiểm tra từ khóa sản phẩm
        let matchedKeyword = null;
        for (const [keyword, info] of Object.entries(productKeywords)) {
            if (userMessageLower.includes(keyword)) {
                matchedKeyword = { keyword, ...info };
                break;
            }
        }

        if (matchedKeyword) {
            // Tin nhắn đầu tiên: Câu hỏi
            messages.push(matchedKeyword.question);

            // Tìm sản phẩm trong database
            try {
                // Tìm sản phẩm có từ khóa trong tên hoặc category
                const products = await Sanpham.find({
                    $or: [
                        { name: { $regex: matchedKeyword.keyword, $options: 'i' } },
                        { category: { $regex: matchedKeyword.category, $options: 'i' } },
                        { phan_loai: { $regex: matchedKeyword.keyword, $options: 'i' } }
                    ],
                    available: true
                })
                    .sort({ new_price: 1 }) // Sắp xếp theo giá tăng dần
                    .limit(1)
                    .lean();

                if (products.length > 0) {
                    const product = products[0];
                    const productUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/Sản Phẩm/${product.id}`;
                    const formatPrice = (price) => {
                        if (!price) return '0₫';
                        return new Intl.NumberFormat('vi-VN').format(price) + '₫';
                    };

                    // Tin nhắn thứ hai: Gợi ý sản phẩm (sẽ delay 2 giây ở frontend)
                    let productDescription = '';
                    if (product.name.toLowerCase().includes('waffle') || product.name.toLowerCase().includes('thun')) {
                        productDescription = 'Chất liệu vải thoáng khí, bền đẹp, thiết kế tối giản, dễ phối đồ cho nhiều hoàn cảnh khác nhau.';
                    } else if (product.name.toLowerCase().includes('sơ mi')) {
                        productDescription = 'Thiết kế thanh lịch, phù hợp cho công sở và các dịp trang trọng.';
                    } else {
                        productDescription = 'Sản phẩm chất lượng cao, được nhiều khách hàng yêu thích.';
                    }

                    const productMessage = `Bạn đang quan tâm đến ${matchedKeyword.keyword}, nhưng chưa rõ bạn muốn loại ${matchedKeyword.keyword} nào (${matchedKeyword.keyword === 'áo' ? 'áo thun, áo sơ mi, áo khoác' : matchedKeyword.keyword === 'quần' ? 'quần dài, quần short, quần jean' : 'các loại khác'}) hoặc phong cách cụ thể. Tuy nhiên, mình xin gợi ý một mẫu ${matchedKeyword.keyword} rất dễ phối, phù hợp cho cả nam và nữ, được nhiều khách hàng yêu thích tại Sigma Vie:\n\n**${product.name}**\n${productDescription}\n\nGiá: ${formatPrice(product.new_price)} ${product.old_price && product.old_price > product.new_price ? `~~${formatPrice(product.old_price)}~~` : ''}\n\nXem chi tiết: [${product.name}](${productUrl})\n\nNếu bạn muốn tìm loại ${matchedKeyword.keyword} khác hoặc có nhu cầu về màu sắc, phong cách riêng, bạn vui lòng cho mình biết thêm nhé! Mình sẽ tư vấn chi tiết hơn cho bạn. 😊`;

                    messages.push(productMessage);
                } else {
                    messages.push(`Hiện tại chúng tôi chưa có sản phẩm ${matchedKeyword.keyword} trong kho. Bạn có thể xem các sản phẩm khác tại website hoặc cho mình biết bạn đang tìm kiếm gì cụ thể nhé!`);
                }
            } catch (productError) {
                console.error('Error fetching products:', productError);
                messages.push(`Xin lỗi, tôi không thể tìm sản phẩm lúc này. Bạn vui lòng thử lại sau hoặc xem trực tiếp trên website nhé!`);
            }

            return res.json({
                success: true,
                response: messages.length === 1 ? messages[0] : messages, // Trả về array nếu có nhiều tin nhắn
                isMultiple: messages.length > 1 // Flag để frontend biết có nhiều tin nhắn
            });
        }

        // Câu hỏi về size/quy cách
        if (userMessageLower.includes('size') || userMessageLower.includes('kích thước') || userMessageLower.includes('cao') || userMessageLower.includes('nặng')) {
            response = 'Bạn cao và nặng bao nhiêu kg? Mình sẽ giúp bạn tìm size phù hợp hoặc tư vấn giúp cho bạn mặc đẹp hơn.';
        }
        // Câu hỏi về sản phẩm
        else if (userMessageLower.includes('sản phẩm') || userMessageLower.includes('hàng') || userMessageLower.includes('đồ')) {
            response = 'Chúng tôi có nhiều sản phẩm thời trang đa dạng cho Nam, Nữ và Quần. Bạn có thể xem danh mục sản phẩm trên website hoặc cho tôi biết bạn đang tìm kiếm sản phẩm gì cụ thể?';
        }
        // Câu hỏi về khuyến mãi
        else if (userMessageLower.includes('khuyến mãi') || userMessageLower.includes('giảm giá') || userMessageLower.includes('promotion')) {
            response = 'Hiện tại chúng tôi có nhiều chương trình khuyến mãi hấp dẫn. Bạn có thể xem chi tiết tại trang "Khuyến mãi" hoặc tôi có thể tư vấn thêm về các ưu đãi hiện có.';
        }
        // Câu hỏi về đặt hàng
        else if (userMessageLower.includes('đặt hàng') || userMessageLower.includes('mua') || userMessageLower.includes('order')) {
            response = 'Để đặt hàng, bạn cần:\n1. Thêm sản phẩm vào giỏ hàng\n2. Điền thông tin giao hàng\n3. Chọn phương thức thanh toán (VNPay, COD)\n4. Xác nhận đơn hàng\n\nBạn cần hỗ trợ thêm về bước nào không?';
        }
        // Câu hỏi về thanh toán
        else if (userMessageLower.includes('thanh toán') || userMessageLower.includes('payment') || userMessageLower.includes('vnpay')) {
            response = 'Chúng tôi hỗ trợ thanh toán qua:\n- VNPay (thẻ ATM, thẻ tín dụng, ví điện tử, Internet Banking)\n- COD (Thanh toán khi nhận hàng)\n\nBạn muốn biết thêm chi tiết về phương thức thanh toán nào?';
        }
        // Câu hỏi về vận chuyển
        else if (userMessageLower.includes('vận chuyển') || userMessageLower.includes('giao hàng') || userMessageLower.includes('ship')) {
            response = 'Chúng tôi giao hàng toàn quốc:\n- Miễn phí ship cho đơn hàng tại TP.HCM\n- Phí ship 30.000đ cho các tỉnh thành khác\n- Thời gian giao hàng: 3-5 ngày làm việc\n\nBạn có câu hỏi gì về vận chuyển không?';
        }
        // Câu hỏi về đổi trả
        else if (userMessageLower.includes('đổi') || userMessageLower.includes('trả') || userMessageLower.includes('hoàn')) {
            response = 'Chúng tôi hỗ trợ đổi trả trong vòng 7 ngày kể từ ngày nhận hàng với điều kiện sản phẩm còn nguyên vẹn, chưa sử dụng. Bạn có thể liên hệ hotline hoặc email để được hỗ trợ đổi trả.';
        }
        // Chào hỏi
        else if (userMessageLower.includes('chào') || userMessageLower.includes('hello') || userMessageLower.includes('xin chào') || userMessageLower.includes('hi')) {
            response = 'Chào bạn, cửa hàng thời trang Sigma Vie có thể hỗ trợ gì cho bạn hôm nay? Bạn đang quan tâm đến sản phẩm dành cho Nam hay Nữ, chương trình khuyến mãi hay cần tư vấn về dịch vụ?';
        }
        // Câu hỏi về tư vấn style
        else if (userMessageLower.includes('tư vấn') || userMessageLower.includes('style') || userMessageLower.includes('phối') || userMessageLower.includes('mặc')) {
            response = 'Tôi có thể tư vấn cho bạn về:\n- Chọn size phù hợp dựa trên chiều cao và cân nặng\n- Phối đồ theo phong cách\n- Chọn sản phẩm phù hợp với dáng người\n\nBạn muốn tư vấn về điều gì cụ thể?';
        }
        // Câu hỏi mặc định
        else {
            response = 'Cửa hàng Sigma Vie cung cấp các mặt hàng thời trang Nam, Nữ với chất liệu cao cấp, thiết kế trẻ trung hiện đại, giá cả hợp lý và giao hàng toàn quốc. Bạn đang tìm kiếm sản phẩm nào hoặc có nhu cầu về màu sắc, phong cách riêng, bạn vui lòng cho mình biết thêm nhé! Mình sẽ tư vấn chi tiết hơn cho bạn. 😊';
        }

        return res.json({
            success: true,
            response: response
        });

    } catch (err) {
        console.error('/chatbot/message POST error:', err);
        return res.status(500).json({
            success: false,
            message: 'Lỗi xử lý tin nhắn',
            error: err.message
        });
    }
});

// ==================== AI API ====================
const aiHelper = require('./ai.helper');

// API: Chatbot tư vấn sản phẩm AI
app.post('/ai/chatbot', async (req, res) => {
    try {
        const { message, conversationHistory } = req.body;

        if (!message) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập tin nhắn'
            });
        }

        // Lấy danh sách sản phẩm để chatbot có context
        const products = await Sanpham.find().select('name new_price category').limit(20).lean();

        const response = await aiHelper.chatbotConsultant(
            message,
            conversationHistory || [],
            products
        );

        return res.json({
            success: true,
            data: {
                response: response,
                timestamp: new Date()
            }
        });
    } catch (error) {
        console.error('Chatbot API error:', error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// API: Gợi ý sản phẩm thông minh bằng AI
app.post('/ai/recommend', async (req, res) => {
    try {
        const { preferences } = req.body;

        // Lấy tất cả sản phẩm
        const products = await Sanpham.find().select('name new_price category').lean();

        if (products.length === 0) {
            return res.json({
                success: true,
                data: {
                    products: [],
                    message: 'Chưa có sản phẩm nào'
                }
            });
        }

        const recommendations = await aiHelper.smartProductRecommendation(
            preferences || {},
            products
        );

        return res.json({
            success: true,
            data: {
                products: recommendations,
                count: recommendations.length
            }
        });
    } catch (error) {
        console.error('Recommendation API error:', error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// API: Tạo mô tả sản phẩm tự động bằng AI (Admin)
app.post('/ai/generate-description', fetchUser, async (req, res) => {
    try {
        const { productInfo } = req.body;

        if (!productInfo || !productInfo.name) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp thông tin sản phẩm'
            });
        }

        const description = await aiHelper.generateProductDescription(productInfo);

        return res.json({
            success: true,
            data: {
                description: description
            }
        });
    } catch (error) {
        console.error('Generate description API error:', error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// API: AI trả lời câu hỏi khách hàng
app.post('/ai/answer-question', async (req, res) => {
    try {
        const { question, context } = req.body;

        if (!question) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập câu hỏi'
            });
        }

        const answer = await aiHelper.answerCustomerQuestion(question, context || {});

        return res.json({
            success: true,
            data: {
                answer: answer,
                timestamp: new Date()
            }
        });
    } catch (error) {
        console.error('Answer question API error:', error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// API: Chat outfit - Gợi ý outfit phối đồ
app.post('/api/ai/chat-outfit', async (req, res) => {
    try {
        const { message, conversationHistory = [] } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        // Bước 0: Kiểm tra từ khóa nhanh (trước khi gọi AI)
        const lowerMessage = message.toLowerCase();
        const quickOutfitKeywords = ['outfit', 'bộ đồ', 'phối đồ', 'set đồ', 'combo'];
        const quickOccasionKeywords = ['đi làm', 'dự tiệc', 'đi chơi', 'hẹn hò', 'công sở'];
        const hasQuickOutfitIntent = quickOutfitKeywords.some(kw => lowerMessage.includes(kw)) ||
            (quickOccasionKeywords.some(kw => lowerMessage.includes(kw)) &&
                (lowerMessage.includes('gợi ý') || lowerMessage.includes('tư vấn') || lowerMessage.includes('cần')));

        // Bước 1: Phân tích ý định
        let intent;
        try {
            intent = await aiHelper.analyzeUserIntent(message);
        } catch (error) {
            // Nếu có từ khóa outfit rõ ràng, coi như có intent
            intent = {
                hasOutfitIntent: hasQuickOutfitIntent,
                occasion: null,
                style: null,
                budget: null,
                gender: null,
                colorPreference: null
            };
        }

        // Nếu quick check phát hiện outfit intent nhưng AI không phát hiện, override
        if (hasQuickOutfitIntent && !intent.hasOutfitIntent) {
            intent.hasOutfitIntent = true;
        }

        // Extract occasion và style từ message nếu AI chưa extract được
        if (intent.hasOutfitIntent) {
            if (!intent.occasion) {
                if (lowerMessage.includes('đi làm') || lowerMessage.includes('công sở')) intent.occasion = 'đi làm';
                else if (lowerMessage.includes('dự tiệc') || lowerMessage.includes('tiệc')) intent.occasion = 'dự tiệc';
                else if (lowerMessage.includes('đi chơi')) intent.occasion = 'đi chơi';
                else if (lowerMessage.includes('hẹn hò')) intent.occasion = 'hẹn hò';
            }

            if (!intent.style) {
                if (lowerMessage.includes('thanh lịch') || lowerMessage.includes('lịch sự')) intent.style = 'thanh lịch';
                else if (lowerMessage.includes('tối giản') || lowerMessage.includes('đơn giản')) intent.style = 'tối giản';
                else if (lowerMessage.includes('năng động')) intent.style = 'năng động';
                else if (lowerMessage.includes('nữ tính')) intent.style = 'nữ tính';
            }

            if (!intent.gender) {
                if (lowerMessage.includes('cho nữ') || lowerMessage.includes('nữ')) intent.gender = 'Nữ';
                else if (lowerMessage.includes('cho nam') || lowerMessage.includes('nam')) intent.gender = 'Nam';
            }
        }

        // Bước 2: Nếu không phải hỏi về outfit, xử lý chat thường
        if (!intent.hasOutfitIntent) {
            // Fallback to existing chatbot
            try {
                const products = await Sanpham.find().select('name new_price category').limit(20).lean();
                const normalResponse = await aiHelper.chatbotConsultant(message, conversationHistory, products);
                return res.json({
                    type: 'chat',
                    response: normalResponse
                });
            } catch (error) {
                console.error('Error in chatbot fallback:', error);
                // Nếu không có API key, trả về message hữu ích
                if (error.message.includes('API key not configured')) {
                    return res.json({
                        type: 'chat',
                        response: 'Xin lỗi, tính năng AI tư vấn đang được cấu hình. Bạn có thể hỏi về sản phẩm, giá cả, hoặc gợi ý outfit bằng cách nói "Tôi cần outfit đi làm" nhé!'
                    });
                }
                return res.json({
                    type: 'chat',
                    response: 'Xin lỗi, tôi không hiểu câu hỏi của bạn. Bạn có thể hỏi về sản phẩm, giá cả, hoặc gợi ý outfit nhé!'
                });
            }
        }

        // Bước 3: Nếu thiếu thông tin quan trọng, hỏi lại
        if (!intent.occasion && !intent.style) {
            return res.json({
                type: 'clarification',
                response: 'Cho mình hỏi thêm nhé, bạn cần outfit cho dịp nào? Và bạn thích phong cách gì?',
                quickReplies: [
                    { label: 'Đi làm', value: 'đi làm' },
                    { label: 'Đi chơi', value: 'đi chơi' },
                    { label: 'Dự tiệc', value: 'dự tiệc' },
                    { label: 'Hẹn hò', value: 'hẹn hò' }
                ]
            });
        }

        // Bước 4: Lấy sản phẩm available từ DB
        const availableProducts = await Sanpham.find({ available: true }).lean();

        // Bước 5: Gọi AI gợi ý outfit
        const outfitResult = await aiHelper.suggestOutfitCombinations(intent, availableProducts);

        if (!outfitResult.success || outfitResult.outfits.length === 0) {
            return res.json({
                type: 'no_results',
                response: 'Rất tiếc, hiện tại mình chưa tìm thấy outfit phù hợp với yêu cầu của bạn. Bạn có thể thử điều chỉnh budget hoặc phong cách không?'
            });
        }

        // Bước 6: Trả về outfit suggestions
        return res.json({
            type: 'outfit_suggestions',
            response: `Mình gợi ý ${outfitResult.outfits.length} outfit cho bạn:`,
            outfits: outfitResult.outfits,
            generalTips: outfitResult.generalTips,
            intent: intent
        });

    } catch (error) {
        console.error('Error in chat-outfit:', error);
        // Trả về format đúng để frontend xử lý được
        return res.json({
            type: 'chat',
            response: 'Xin lỗi, có lỗi xảy ra khi xử lý yêu cầu. Vui lòng thử lại sau hoặc hỏi lại câu hỏi của bạn.'
        });
    }
});

// ==================== ADMIN USER MANAGEMENT APIs ====================

// API: Admin login
app.post('/admin/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập đầy đủ email và mật khẩu'
            });
        }

        // Tìm admin user
        const admin = await User.findOne({
            email: email.toLowerCase(),
            role: 'admin',
            isActive: true
        });

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: 'Tài khoản admin không tồn tại hoặc đã bị khóa'
            });
        }

        // Kiểm tra password
        const isPasswordValid = await bcrypt.compare(password, admin.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Mật khẩu không chính xác'
            });
        }

        // Tạo JWT token
        const token = jwt.sign(
            {
                id: admin._id,
                email: admin.email,
                role: admin.role
            },
            process.env.JWT_SECRET || 'secret_ecom_change_this',
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            message: 'Đăng nhập admin thành công',
            data: {
                admin: {
                    id: admin._id,
                    name: admin.name,
                    email: admin.email,
                    role: admin.role
                },
                token
            }
        });

    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server'
        });
    }
});

// API: Lấy danh sách tất cả người dùng (Admin only)
app.get('/admin/users', requireAdmin, async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', role = '' } = req.query;

        // Tạo filter query
        let filter = {};
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }
        if (role && ['user', 'admin'].includes(role)) {
            filter.role = role;
        }

        // Pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Lấy danh sách users
        const users = await User.find(filter)
            .select('-password -cartData') // Không trả về password và cartData
            .sort({ date: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        // Đếm tổng số users
        const totalUsers = await User.countDocuments(filter);
        const totalPages = Math.ceil(totalUsers / parseInt(limit));

        res.json({
            success: true,
            data: {
                users,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages,
                    totalUsers,
                    limit: parseInt(limit)
                }
            }
        });

    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy danh sách người dùng'
        });
    }
});

// API: Cập nhật role của người dùng (Admin only)
app.put('/admin/users/:userId/role', requireAdmin, async (req, res) => {
    try {
        const { userId } = req.params;
        const { role } = req.body;

        // Validation
        if (!['user', 'admin'].includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Role không hợp lệ. Chỉ chấp nhận "user" hoặc "admin"'
            });
        }

        // Không cho phép admin tự thay đổi role của chính mình
        if (userId === req.admin._id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'Không thể thay đổi quyền của chính mình'
            });
        }

        // Tìm và cập nhật user
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Người dùng không tồn tại'
            });
        }

        // Cập nhật role
        user.role = role;
        await user.save();

        res.json({
            success: true,
            message: `Đã cập nhật quyền ${role} cho người dùng ${user.name}`,
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    isActive: user.isActive
                }
            }
        });

    } catch (error) {
        console.error('Update user role error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi cập nhật quyền người dùng'
        });
    }
});

// API: Kích hoạt/vô hiệu hóa tài khoản người dùng (Admin only)
app.put('/admin/users/:userId/toggle-active', requireAdmin, async (req, res) => {
    try {
        const { userId } = req.params;

        // Không cho phép admin vô hiệu hóa tài khoản của chính mình
        if (userId === req.admin._id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'Không thể vô hiệu hóa tài khoản của chính mình'
            });
        }

        // Tìm và cập nhật user
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Người dùng không tồn tại'
            });
        }

        // Toggle trạng thái active
        user.isActive = !user.isActive;
        await user.save();

        const statusText = user.isActive ? 'kích hoạt' : 'vô hiệu hóa';

        res.json({
            success: true,
            message: `Đã ${statusText} tài khoản của ${user.name}`,
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    isActive: user.isActive
                }
            }
        });

    } catch (error) {
        console.error('Toggle user active error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi thay đổi trạng thái tài khoản'
        });
    }
});

// API: Lấy thông tin chi tiết một người dùng (Admin only)
app.get('/admin/users/:userId', requireAdmin, async (req, res) => {
    try {
        const { userId } = req.params;

        const user = await User.findById(userId).select('-password');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Người dùng không tồn tại'
            });
        }

        // Đếm số đơn hàng của user này
        const orderCount = await Order.countDocuments({ userId: userId });

        res.json({
            success: true,
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    isActive: user.isActive,
                    date: user.date,
                    orderCount
                }
            }
        });

    } catch (error) {
        console.error('Get user detail error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy thông tin người dùng'
        });
    }
});

// API: Thống kê tổng quan về người dùng (Admin only)
app.get('/admin/users-stats', requireAdmin, async (req, res) => {
    try {
        // Đếm tổng số users
        const totalUsers = await User.countDocuments();

        // Đếm số admin
        const totalAdmins = await User.countDocuments({ role: 'admin' });

        // Đếm số user thường
        const totalRegularUsers = await User.countDocuments({ role: 'user' });

        // Đếm số user active
        const activeUsers = await User.countDocuments({ isActive: true });

        // Đếm số user inactive
        const inactiveUsers = await User.countDocuments({ isActive: false });

        // Thống kê user đăng ký theo tháng (6 tháng gần nhất)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const monthlyStats = await User.aggregate([
            {
                $match: {
                    date: { $gte: sixMonthsAgo }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$date" },
                        month: { $month: "$date" }
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { "_id.year": 1, "_id.month": 1 }
            }
        ]);

        res.json({
            success: true,
            data: {
                overview: {
                    totalUsers,
                    totalAdmins,
                    totalRegularUsers,
                    activeUsers,
                    inactiveUsers
                },
                monthlyRegistrations: monthlyStats
            }
        });

    } catch (error) {
        console.error('Get users stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server khi lấy thống kê người dùng'
        });
    }
});

// ==================== VNPAY HELPER FUNCTIONS ====================
// Function sortObject để sắp xếp params cho VNPAY (theo code demo VNPAY)
function sortObject(obj) {
    let sorted = {};
    let str = [];
    let key;
    for (key in obj) {
        if (obj.hasOwnProperty(key)) {
            str.push(encodeURIComponent(key));
        }
    }
    str.sort();
    for (key = 0; key < str.length; key++) {
        sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
    }
    return sorted;
}

// Function lấy thông báo lỗi từ mã response code của VNPAY
function getVNPayResponseMessage(responseCode) {
    const responseMessages = {
        '00': 'Giao dịch thành công',
        '07': 'Trừ tiền thành công. Giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường).',
        '09': 'Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking',
        '10': 'Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần',
        '11': 'Đã hết hạn chờ thanh toán. Xin vui lòng thực hiện lại giao dịch.',
        '12': 'Thẻ/Tài khoản bị khóa.',
        '13': 'Nhập sai mật khẩu xác thực giao dịch (OTP). Xin vui lòng thực hiện lại giao dịch.',
        '51': 'Tài khoản không đủ số dư để thực hiện giao dịch.',
        '65': 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày.',
        '75': 'Ngân hàng thanh toán đang bảo trì.',
        '79': 'Nhập sai mật khẩu thanh toán quá số lần quy định. Xin vui lòng thực hiện lại giao dịch.',
        '99': 'Lỗi không xác định'
    };
    return responseMessages[responseCode] || `Lỗi không xác định (Mã: ${responseCode})`;
}
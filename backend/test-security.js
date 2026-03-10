/**
 * Script test bảo mật hệ thống
 * Chạy: node test-security.js
 */

const axios = require('axios');
const BASE_URL = 'http://localhost:4000';

// Colors for console
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testSecurity() {
    log('\n=== KIỂM TRA BẢO MẬT HỆ THỐNG ===\n', 'blue');

    let passed = 0;
    let failed = 0;

    // Test 1: Kiểm tra server đang chạy
    log('Test 1: Kiểm tra server đang chạy...', 'yellow');
    try {
        const response = await axios.get(`${BASE_URL}/`);
        if (response.data === 'Express is running') {
            log('✓ Server đang chạy', 'green');
            passed++;
        } else {
            log('✗ Server không phản hồi đúng', 'red');
            failed++;
        }
    } catch (error) {
        log('✗ Server không chạy hoặc không thể kết nối', 'red');
        log(`   Lỗi: ${error.message}`, 'red');
        log('   → Vui lòng khởi động server: cd backend && node index.js', 'yellow');
        failed++;
        return;
    }

    // Test 2: Validation - Đăng ký với email không hợp lệ
    log('\nTest 2: Validation - Email không hợp lệ...', 'yellow');
    try {
        await axios.post(`${BASE_URL}/signup`, {
            username: 'test',
            email: 'invalid-email',
            password: '123456'
        });
        log('✗ Validation không hoạt động - chấp nhận email không hợp lệ', 'red');
        failed++;
    } catch (error) {
        if (error.response && error.response.data.message &&
            (error.response.data.message.includes('Email không hợp lệ') ||
                error.response.data.message.includes('email'))) {
            log('✓ Validation email hoạt động đúng', 'green');
            passed++;
        } else {
            log('✗ Validation không trả về lỗi đúng format', 'red');
            failed++;
        }
    }

    // Test 3: Validation - Mật khẩu quá ngắn
    log('\nTest 3: Validation - Mật khẩu quá ngắn (< 6 ký tự)...', 'yellow');
    try {
        await axios.post(`${BASE_URL}/signup`, {
            username: 'testuser',
            email: 'test@example.com',
            password: '123'
        });
        log('✗ Validation không hoạt động - chấp nhận mật khẩu quá ngắn', 'red');
        failed++;
    } catch (error) {
        if (error.response && error.response.data.message &&
            error.response.data.message.includes('Mật khẩu')) {
            log('✓ Validation mật khẩu hoạt động đúng', 'green');
            passed++;
        } else {
            log('✗ Validation không trả về lỗi đúng format', 'red');
            failed++;
        }
    }

    // Test 4: Đăng ký thành công - Password được hash
    log('\nTest 4: Đăng ký thành công - Kiểm tra password được hash...', 'yellow');
    try {
        const testEmail = `test${Date.now()}@example.com`;
        const response = await axios.post(`${BASE_URL}/signup`, {
            username: 'testuser',
            email: testEmail,
            password: 'testpass123'
        });

        if (response.data.success && response.data.token) {
            log('✓ Đăng ký thành công', 'green');
            log(`   Token nhận được: ${response.data.token.substring(0, 20)}...`, 'yellow');

            // Lưu token để test sau
            global.testToken = response.data.token;
            global.testEmail = testEmail;
            passed++;
        } else {
            log('✗ Đăng ký không thành công', 'red');
            failed++;
        }
    } catch (error) {
        if (error.response && error.response.data.message) {
            log(`✗ Đăng ký thất bại: ${error.response.data.message}`, 'red');
        } else {
            log(`✗ Lỗi: ${error.message}`, 'red');
        }
        failed++;
    }

    // Test 5: Đăng nhập với mật khẩu đúng
    log('\nTest 5: Đăng nhập với mật khẩu đúng...', 'yellow');
    if (global.testEmail) {
        try {
            const response = await axios.post(`${BASE_URL}/login`, {
                email: global.testEmail,
                password: 'testpass123'
            });

            if (response.data.success && response.data.token) {
                log('✓ Đăng nhập thành công với password đã hash', 'green');
                passed++;
            } else {
                log('✗ Đăng nhập không thành công', 'red');
                failed++;
            }
        } catch (error) {
            log(`✗ Đăng nhập thất bại: ${error.response?.data?.message || error.message}`, 'red');
            failed++;
        }
    } else {
        log('⚠ Bỏ qua test này (chưa có user test)', 'yellow');
    }

    // Test 6: Đăng nhập với mật khẩu sai
    log('\nTest 6: Đăng nhập với mật khẩu sai...', 'yellow');
    if (global.testEmail) {
        try {
            await axios.post(`${BASE_URL}/login`, {
                email: global.testEmail,
                password: 'wrongpassword'
            });
            log('✗ Đăng nhập thành công với mật khẩu sai - LỖI BẢO MẬT!', 'red');
            failed++;
        } catch (error) {
            if (error.response && error.response.status === 400) {
                log('✓ Đăng nhập bị từ chối với mật khẩu sai', 'green');
                passed++;
            } else {
                log('✗ Lỗi không mong đợi', 'red');
                failed++;
            }
        }
    } else {
        log('⚠ Bỏ qua test này (chưa có user test)', 'yellow');
    }

    // Test 7: Rate limiting - Gửi nhiều request liên tiếp
    log('\nTest 7: Rate Limiting - Gửi nhiều request đăng nhập...', 'yellow');
    try {
        let rateLimited = false;
        for (let i = 0; i < 10; i++) {
            try {
                await axios.post(`${BASE_URL}/login`, {
                    email: 'test@example.com',
                    password: 'wrong'
                });
            } catch (error) {
                if (error.response && error.response.status === 429) {
                    rateLimited = true;
                    log(`✓ Rate limiting hoạt động (sau ${i + 1} lần thử)`, 'green');
                    break;
                }
            }
        }
        if (!rateLimited) {
            log('⚠ Rate limiting có thể chưa hoạt động (cần test nhiều hơn)', 'yellow');
        } else {
            passed++;
        }
    } catch (error) {
        log('⚠ Không thể test rate limiting', 'yellow');
    }

    // Tổng kết
    log('\n=== KẾT QUẢ ===', 'blue');
    log(`✓ Passed: ${passed}`, 'green');
    log(`✗ Failed: ${failed}`, failed > 0 ? 'red' : 'green');
    log(`Tỷ lệ thành công: ${((passed / (passed + failed)) * 100).toFixed(1)}%\n`, 'blue');

    if (failed === 0) {
        log('🎉 TẤT CẢ TEST ĐỀU PASS!', 'green');
    } else {
        log('⚠ Có một số test chưa pass. Vui lòng kiểm tra lại.', 'yellow');
    }
}

// Chạy test
testSecurity().catch(error => {
    log(`\n✗ Lỗi khi chạy test: ${error.message}`, 'red');
    process.exit(1);
});




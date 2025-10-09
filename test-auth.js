/**
 * Authentication System Test Suite
 * Test semua functionality authentication sebelum commit
 */

const http = require('http');

const BASE_URL = 'http://localhost:3003';
const TEST_USER = {
    username: 'admin',
    password: 'admin123'
};
const TEST_BYPASS_CODE = 'KRTI2025';

let sessionCookie = '';

// Utility function untuk HTTP request
function makeRequest(method, path, data = null, headers = {}) {
    return new Promise((resolve, reject) => {
        const url = new URL(path, BASE_URL);
        const options = {
            method,
            hostname: url.hostname,
            port: url.port,
            path: url.pathname + url.search,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            
            res.on('data', (chunk) => {
                body += chunk;
            });
            
            res.on('end', () => {
                try {
                    const result = {
                        statusCode: res.statusCode,
                        headers: res.headers,
                        body: body ? JSON.parse(body) : null
                    };
                    resolve(result);
                } catch (e) {
                    resolve({
                        statusCode: res.statusCode,
                        headers: res.headers,
                        body: body
                    });
                }
            });
        });

        req.on('error', reject);

        if (data) {
            req.write(JSON.stringify(data));
        }

        req.end();
    });
}

// Test functions
async function testHealthCheck() {
    console.log('\n📋 Test 1: Health Check Endpoint');
    try {
        const res = await makeRequest('GET', '/api/health');
        if (res.statusCode === 200 && res.body.status) {
            console.log('✅ PASS: Health check working');
            return true;
        } else {
            console.log('❌ FAIL: Health check failed', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

async function testAuthStatusUnauthenticated() {
    console.log('\n📋 Test 2: Auth Status (Unauthenticated)');
    try {
        const res = await makeRequest('GET', '/api/auth/status');
        if (res.statusCode === 200 && res.body.authenticated === false) {
            console.log('✅ PASS: Correctly returns unauthenticated');
            return true;
        } else {
            console.log('❌ FAIL: Should return authenticated=false', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

async function testProtectedEndpointWithoutAuth() {
    console.log('\n📋 Test 3: Protected Endpoint Without Auth');
    try {
        const res = await makeRequest('GET', '/api/telemetry');
        if (res.statusCode === 401) {
            console.log('✅ PASS: Correctly blocks unauthenticated access');
            return true;
        } else {
            console.log('❌ FAIL: Should return 401 for unauthenticated', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

async function testLoginWithInvalidCredentials() {
    console.log('\n📋 Test 4: Login with Invalid Credentials');
    try {
        const res = await makeRequest('POST', '/api/auth/login', {
            username: 'wrong',
            password: 'wrong'
        });
        if (res.statusCode === 401 && res.body.success === false) {
            console.log('✅ PASS: Correctly rejects invalid credentials');
            return true;
        } else {
            console.log('❌ FAIL: Should reject invalid credentials', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

async function testLoginWithValidCredentials() {
    console.log('\n📋 Test 5: Login with Valid Credentials');
    try {
        const res = await makeRequest('POST', '/api/auth/login', TEST_USER);
        
        if (res.statusCode === 200 && res.body.success === true) {
            // Extract session cookie
            if (res.headers['set-cookie']) {
                sessionCookie = res.headers['set-cookie'][0].split(';')[0];
                console.log('✅ PASS: Login successful, session cookie received');
                console.log('   Session:', sessionCookie);
                return true;
            } else {
                console.log('❌ FAIL: No session cookie received', res);
                return false;
            }
        } else {
            console.log('❌ FAIL: Login should succeed', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

async function testAuthStatusAuthenticated() {
    console.log('\n📋 Test 6: Auth Status (Authenticated)');
    try {
        const res = await makeRequest('GET', '/api/auth/status', null, {
            'Cookie': sessionCookie
        });
        if (res.statusCode === 200 && res.body.authenticated === true) {
            console.log('✅ PASS: Correctly returns authenticated');
            console.log('   User:', res.body.user);
            return true;
        } else {
            console.log('❌ FAIL: Should return authenticated=true', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

async function testProtectedEndpointWithAuth() {
    console.log('\n📋 Test 7: Protected Endpoint With Auth');
    try {
        const res = await makeRequest('GET', '/api/telemetry', null, {
            'Cookie': sessionCookie
        });
        if (res.statusCode === 200 && res.body.success === true) {
            console.log('✅ PASS: Successfully accessed protected endpoint');
            return true;
        } else {
            console.log('❌ FAIL: Should allow authenticated access', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

async function testLogout() {
    console.log('\n📋 Test 8: Logout');
    try {
        const res = await makeRequest('POST', '/api/auth/logout', null, {
            'Cookie': sessionCookie
        });
        if (res.statusCode === 200 && res.body.success === true) {
            console.log('✅ PASS: Logout successful');
            sessionCookie = ''; // Clear session
            return true;
        } else {
            console.log('❌ FAIL: Logout should succeed', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

async function testBypassCodeInvalid() {
    console.log('\n📋 Test 9: Bypass Code (Invalid)');
    try {
        const res = await makeRequest('POST', '/api/auth/bypass', {
            code: 'INVALID-CODE'
        });
        if (res.statusCode === 401 && res.body.success === false) {
            console.log('✅ PASS: Correctly rejects invalid bypass code');
            return true;
        } else {
            console.log('❌ FAIL: Should reject invalid bypass code', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

async function testBypassCodeValid() {
    console.log('\n📋 Test 10: Bypass Code (Valid)');
    try {
        const res = await makeRequest('POST', '/api/auth/bypass', {
            code: TEST_BYPASS_CODE
        });
        if (res.statusCode === 200 && res.body.success === true) {
            // Extract session cookie
            if (res.headers['set-cookie']) {
                sessionCookie = res.headers['set-cookie'][0].split(';')[0];
                console.log('✅ PASS: Bypass code login successful');
                return true;
            } else {
                console.log('❌ FAIL: No session cookie from bypass code', res);
                return false;
            }
        } else {
            console.log('❌ FAIL: Bypass code should succeed', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

async function testMQTTStatus() {
    console.log('\n📋 Test 11: MQTT Status Check');
    try {
        const res = await makeRequest('GET', '/api/mqtt/status', null, {
            'Cookie': sessionCookie
        });
        if (res.statusCode === 200 && res.body.success === true) {
            console.log('✅ PASS: MQTT status endpoint working');
            console.log('   MQTT Connected:', res.body.mqtt.connected);
            return true;
        } else {
            console.log('❌ FAIL: MQTT status check failed', res);
            return false;
        }
    } catch (error) {
        console.log('❌ ERROR:', error.message);
        return false;
    }
}

// Run all tests
async function runAllTests() {
    console.log('🚀 Starting Authentication System Tests...');
    console.log('=' .repeat(60));

    const tests = [
        testHealthCheck,
        testAuthStatusUnauthenticated,
        testProtectedEndpointWithoutAuth,
        testLoginWithInvalidCredentials,
        testLoginWithValidCredentials,
        testAuthStatusAuthenticated,
        testProtectedEndpointWithAuth,
        testLogout,
        testBypassCodeInvalid,
        testBypassCodeValid,
        testMQTTStatus
    ];

    let passed = 0;
    let failed = 0;

    for (const test of tests) {
        const result = await test();
        if (result) {
            passed++;
        } else {
            failed++;
        }
        // Delay between tests
        await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST RESULTS:');
    console.log(`   ✅ Passed: ${passed}`);
    console.log(`   ❌ Failed: ${failed}`);
    console.log(`   📈 Success Rate: ${((passed / tests.length) * 100).toFixed(2)}%`);
    console.log('='.repeat(60));

    if (failed === 0) {
        console.log('\n🎉 ALL TESTS PASSED! System ready for deployment.');
        process.exit(0);
    } else {
        console.log('\n⚠️  SOME TESTS FAILED! Fix issues before deployment.');
        process.exit(1);
    }
}

// Check if server is running
console.log('🔍 Checking if server is running on', BASE_URL);
makeRequest('GET', '/api/health')
    .then(() => {
        console.log('✅ Server is running!\n');
        runAllTests();
    })
    .catch((error) => {
        console.log('❌ ERROR: Server is not running!');
        console.log('   Please start the server first: node server_fixed.js');
        console.log('   Error:', error.message);
        process.exit(1);
    });

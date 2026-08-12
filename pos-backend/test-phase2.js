const axios = require('axios');
const mongoose = require('mongoose');

const BASE_URL = 'http://localhost:8000/api';
let token = '';
let cashierToken = '';

async function loginAdmin() {
    const res = await axios.post(`${BASE_URL}/user/login`, {
        email: 'admin@test.com',
        password: 'password123'
    });
    token = res.data.token;
    console.log("Logged in as Admin");
}

async function loginCashier() {
    try {
        const res = await axios.post(`${BASE_URL}/user/login`, {
            email: 'cashier@test.com',
            password: 'password123'
        });
        cashierToken = res.data.token;
        console.log("Logged in as Cashier (Token retrieved successfully)");
    } catch (e) {
        if (e.response && e.response.status === 401) {
            console.log("Cashier doesn't exist. Creating cashier@test.com using Admin token...");
            const resCreate = await axios.post(`${BASE_URL}/user/register`, {
                name: 'Cashier User', username: 'cashier_user',
                email: 'cashier@test.com',
                password: 'password123',
                phone: '1111111111',
                role: 'Cashier', // Cashier role shouldn't have CustomerManagement Create
                outlet: '662b9a7b9b1d8c1a12345678' // Just a dummy or it will take admin's outlet
            }, { headers: { Authorization: `Bearer ${token}` } });
            
            // Login again
            const res = await axios.post(`${BASE_URL}/user/login`, {
                email: 'cashier@test.com',
                password: 'password123'
            });
            cashierToken = res.data.token;
            console.log("Created and Logged in as Cashier (Token retrieved successfully)");
        } else {
            throw e;
        }
    }
}

async function testPermissions() {
    console.log("\n--- Testing Permissions (Cashier) ---");
    
    // Attempt to create customer using cashier token
    try {
        const cashierHeaders = { Authorization: `Bearer ${cashierToken}` };
        await axios.post(`${BASE_URL}/customer`, {
            name: 'Cashier User', username: 'Hacker Customer',
            phone: '00000000'
        }, { headers: cashierHeaders });
        console.log("Cashier Customer Create: SUCCESS (Unexpected if missing permission)");
    } catch (error) {
        console.log(`Cashier Customer Create: FAILED (Expected) Status: ${error.response?.status} - Message: ${error.response?.data?.message}`);
    }
}

async function run() {
    try {
        await loginAdmin();
        await loginCashier();
        await testPermissions();
    } catch (e) {
        console.error("Test Error:", e?.response?.data || e.message);
    }
}

run();

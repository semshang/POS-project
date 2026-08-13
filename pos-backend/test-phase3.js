const axios = require('axios');
const mongoose = require('mongoose');

const BASE_URL = 'http://localhost:8000/api';
let token = '';
let outletId = '';

async function loginAdmin() {
    const res = await axios.post(`${BASE_URL}/user/login`, {
        email: 'admin@test.com',
        password: 'password123'
    });
    token = res.data.token;
    const outletsRes = await axios.get(BASE_URL + '/outlet', {headers: {Authorization: 'Bearer ' + token}}); outletId = outletsRes.data.data[0]._id;
    console.log(`Logged in as Admin. Outlet ID: ${outletId}`);
}

async function testSettingsUpdate() {
    const headers = { Authorization: `Bearer ${token}` };

    console.log("\n--- [BEFORE] Fetching Outlet Settings ---");
    const getRes1 = await axios.get(`${BASE_URL}/outlet/${outletId}`, { headers });
    const beforeData = getRes1.data.data;
    console.log(`VAT: ${beforeData.taxProfile.vat}%`);
    console.log(`Printer IP: ${beforeData.printerConfig.ip}`);

    console.log("\n--- [SAVE ACTION] Updating Settings ---");
    const newVat = beforeData.taxProfile.vat === 5 ? 13 : 5;
    const newIp = beforeData.printerConfig.ip === '192.168.1.100' ? '10.0.0.50' : '192.168.1.100';

    const updateData = {
        name: beforeData.name,
        type: beforeData.type,
        location: beforeData.location,
        operatingHours: beforeData.operatingHours,
        taxProfile: { vat: newVat, serviceCharge: beforeData.taxProfile.serviceCharge },
        printerConfig: { ip: newIp, port: beforeData.printerConfig.port }
    };

    await axios.put(`${BASE_URL}/outlet/${outletId}`, updateData, { headers });
    console.log(`Updated VAT to ${newVat}% and Printer IP to ${newIp}`);

    console.log("\n--- [AFTER PAGE REFRESH] Fetching Outlet Settings ---");
    const getRes2 = await axios.get(`${BASE_URL}/outlet/${outletId}`, { headers });
    const afterData = getRes2.data.data;
    console.log(`VAT: ${afterData.taxProfile.vat}%`);
    console.log(`Printer IP: ${afterData.printerConfig.ip}`);
}

async function run() {
    try {
        await loginAdmin();
        await testSettingsUpdate();
    } catch (e) {
        console.error("Test Error:", e?.response?.data || e.message);
    }
}

run();

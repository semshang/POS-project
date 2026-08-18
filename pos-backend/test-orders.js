const axios = require('axios');

const API = 'http://localhost:8000/api';
let token = '';

async function login() {
  const res = await axios.post(`${API}/user/login`, { email: 'admin@test.com', password: 'password123' });
  token = res.data.token;
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  console.log("✅ Logged in");
}

async function runTests() {
  try {
    await login();

    // 1. Create a brand new order (like clicking 'Send to Kitchen' with no activeOrderId)
    console.log("\n--- TEST 1: CREATE NEW ORDER (POST /api/order) ---");
    let createRes;
    try {
      createRes = await axios.post(`${API}/order`, {
        customerDetails: { name: "New Test", phone: "12345", guests: 1 },
        orderStatus: "In Progress",
        items: [{ itemId: "605c72ef2f8fb814b56fa181", name: "Margherita Pizza", pricePerQuantity: 500, quantity: 1, price: 500 }],
        bills: { total: 500, tax: 65, totalWithTax: 565 },
        roomNumber: "T1",
        orderType: "Room Service"
      });
      console.log(`✅ SUCCESS: POST /api/order returned ${createRes.status}`);
      console.log(`Created Order ID: ${createRes.data.data._id}`);
    } catch (e) {
      console.log(`❌ ERROR on POST: ${e.response?.data?.message || e.message}`);
    }
    
    const activeOrderId = createRes.data.data._id;

    // 2. Update existing order (like clicking 'Send to Kitchen' with activeOrderId set)
    console.log("\n--- TEST 2: UPDATE EXISTING ORDER (PUT /api/order/:id) ---");
    let updateRes;
    try {
      updateRes = await axios.put(`${API}/order/${activeOrderId}`, {
        customerDetails: { name: "New Test Updated", phone: "12345", guests: 2 },
        orderStatus: "In Progress",
        items: [
          { itemId: "605c72ef2f8fb814b56fa181", name: "Margherita Pizza", pricePerQuantity: 500, quantity: 1, price: 500 },
          { itemId: "605c72ef2f8fb814b56fa181", name: "Coca cola", pricePerQuantity: 100, quantity: 2, price: 200 }
        ],
        bills: { total: 700, tax: 91, totalWithTax: 791 },
      });
      console.log(`✅ SUCCESS: PUT /api/order/${activeOrderId} returned ${updateRes.status}`);
      console.log(`Updated Order total items: ${updateRes.data.data.items.length}`);
    } catch (e) {
      console.log(`❌ ERROR on PUT: ${e.response?.data?.message || e.message}`);
    }

    // 3. Fetch Order Details for Order 1 (the one we just updated)
    console.log("\n--- TEST 3: FETCH ORDER DETAILS (GET /api/order/:id) ---");
    let getRes1 = await axios.get(`${API}/order/${activeOrderId}`);
    const order1 = getRes1.data.data;
    console.log(`✅ FETCHED ORDER 1:`);
    console.log(`  - Order ID: #${order1._id.toString().slice(-5).toUpperCase()}`);
    console.log(`  - Customer: ${order1.customerDetails.name}`);
    console.log(`  - Items: ${order1.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}`);
    console.log(`  - Grand Total: NPR ${order1.bills.totalWithTax}`);

    // Create a second dummy order to compare
    let getRes2 = await axios.post(`${API}/order`, {
      customerDetails: { name: "Second Unique Guest", phone: "23456", guests: 1 },
      orderStatus: "Completed",
      items: [{ itemId: "605c72ef2f8fb814b56fa181", name: "Caesar Salad", pricePerQuantity: 300, quantity: 1, price: 300 }],
      bills: { total: 300, tax: 39, totalWithTax: 339 },
    });
    const order2 = getRes2.data.data;
    
    console.log(`\n✅ FETCHED ORDER 2:`);
    console.log(`  - Order ID: #${order2._id.toString().slice(-5).toUpperCase()}`);
    console.log(`  - Customer: ${order2.customerDetails.name}`);
    console.log(`  - Items: ${order2.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}`);
    console.log(`  - Grand Total: NPR ${order2.bills.totalWithTax}`);

    // 4. Test Idempotency
    console.log("\n--- TEST 4: IDEMPOTENCY ---");
    const idempotencyId = "test-req-12345";
    const idemPayload = {
      clientRequestId: idempotencyId,
      customerDetails: { name: "Idem Guest", phone: "12345", guests: 1 },
      orderStatus: "New",
      items: [{ itemId: "605c72ef2f8fb814b56fa181", name: "Margherita Pizza", pricePerQuantity: 500, quantity: 1, price: 500 }],
      bills: { total: 500, tax: 65, totalWithTax: 565 }
    };
    
    let idemRes1 = await axios.post(`${API}/order`, idemPayload);
    console.log(`✅ First idempotent request returned: ${idemRes1.status} (ID: ${idemRes1.data.data._id})`);
    
    let idemRes2 = await axios.post(`${API}/order`, idemPayload);
    console.log(`✅ Second idempotent request returned: ${idemRes2.status} (ID: ${idemRes2.data.data._id})`);
    
    if (idemRes1.data.data._id === idemRes2.data.data._id) {
       console.log(`✅ PASS: Both requests returned the same order ID.`);
    } else {
       console.log(`❌ FAIL: Different order IDs returned.`);
    }

    // 5. Concurrent Duplicates
    console.log("\n--- TEST 5: CONCURRENT DUPLICATES ---");
    const concurrentId = "concurrent-999";
    const concPayload = { ...idemPayload, clientRequestId: concurrentId };
    
    const promises = [];
    for (let i = 0; i < 10; i++) {
        promises.push(axios.post(`${API}/order`, concPayload).catch(e => e.response));
    }
    const results = await Promise.all(promises);
    
    const successfulIds = new Set(results.filter(r => r && r.data && r.data.data && r.data.data._id).map(r => r.data.data._id));
    if (successfulIds.size === 1) {
        console.log(`✅ PASS: 10 concurrent requests resulted in exactly 1 unique order ID: ${[...successfulIds][0]}`);
    } else {
        console.log(`❌ FAIL: Concurrent requests resulted in ${successfulIds.size} different order IDs.`);
    }

  } catch (err) {
    console.error("Test Script Error:", err.response ? err.response.data : err.message);
  }
}

runTests();

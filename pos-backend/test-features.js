const axios = require('axios');

const API_URL = 'http://localhost:8000/api';
let token = '';

async function runTests() {

  // 1. Log in as Admin
  const loginRes = await axios.post(`${API_URL}/user/login`, {
    email: 'admin@test.com',
    password: 'password123'
  });
  token = loginRes.data.token;
  console.log('✅ Logged in as Admin');
  
  const headers = { Authorization: `Bearer ${token}` };

  console.log('\n=== TEST 1: STAFF CRUD ===');
  // Create Staff
  console.log('POST /api/user/register (Add Staff)');
  const addRes = await axios.post(`${API_URL}/user/register`, {
    name: 'Test Waiter',
    username: `waiter${Date.now()}`,
    email: `testwaiter${Date.now()}@test.com`,
    password: 'password123',
    phone: '9840000000',
    role: 'Waiter',
    outlet: loginRes.data.user?.outlet || loginRes.data.data?.outlet
  }, { headers });
  console.log(`✅ Created Staff: ${addRes.data.data.name} (ID: ${addRes.data.data._id})`);
  const staffId = addRes.data.data._id;

  // Toggle Status
  console.log(`PUT /api/user/staff/${staffId}/toggle-status`);
  const toggleRes = await axios.put(`${API_URL}/user/staff/${staffId}/toggle-status`, {}, { headers });
  console.log(`✅ Toggled status. New status: ${toggleRes.data.data.isActive ? 'Active' : 'Inactive'}`);

  // Fetch all staff to verify
  const getStaffRes = await axios.get(`${API_URL}/user/staff`, { headers });
  const fetchedStaff = getStaffRes.data.data.find(s => s._id === staffId);
  console.log(`✅ Verified in GET /api/user/staff. Name: ${fetchedStaff.name}, isActive: ${fetchedStaff.isActive}`);

  console.log('\n=== TEST 2: PAYMENTS (REAL DATA) ===');
  // Fetch payments
  const getPaymentsRes = await axios.get(`${API_URL}/payment/all`, { headers });
  const payments = getPaymentsRes.data.data;
  console.log(`✅ Fetched ${payments.length} Payments`);
  if (payments.length > 0) {
    console.log(`Sample Payment 1: Order ${payments[0].order}, Customer: ${payments[0].customer}, Amount: NPR ${payments[0].amount}`);
  }

  console.log('\n=== TEST 3: PERMISSION GATING LOGIC ===');
  
  // 3a. Create a custom role with specific permissions
  const uniqueRoleName = `Inventory Manager ${Date.now()}`;
  console.log(`Creating Custom Role: "${uniqueRoleName}"`);
  const addRoleRes = await axios.post(`${API_URL}/role`, {
    name: uniqueRoleName,
    description: 'Can manage inventory but nothing else',
    permissions: {
      InventoryManagement: ['Create', 'Edit', 'View'],
      FoodManagement: ['View']
    }
  }, { headers });
  const customRoleId = addRoleRes.data.data._id;
  console.log(`✅ Created custom role: Inventory Manager with permissions:`, addRoleRes.data.data.permissions);

  // 3b. Create a staff member with this custom role
  const addCustomStaffRes = await axios.post(`${API_URL}/user/register`, {
    name: 'Test Inventory Manager',
    username: `invmanager${Date.now()}`,
    email: `invmanager${Date.now()}@test.com`,
    password: 'password123',
    phone: '9840000001',
    role: uniqueRoleName,
    outlet: loginRes.data.user?.outlet || loginRes.data.data?.outlet
  }, { headers });
  
  // 3c. Log in as this custom staff member to get their token and permission map
  const customLoginRes = await axios.post(`${API_URL}/user/login`, {
    email: addCustomStaffRes.data.data.email,
    password: 'password123'
  });
  const customPermissions = customLoginRes.data.data.permissions;
  console.log(`✅ Logged in as Inventory Manager. Received permissions map:`, customPermissions);

  // 3d. We simulate the usePermission logic from the frontend
  const simulateHasPermission = (userRole, userPerms, moduleName, action) => {
    if (userRole === 'Owner' || userRole === 'Admin') return true;
    if (!userPerms || typeof userPerms !== 'object') return false;
    const moduleActions = userPerms[moduleName];
    if (!moduleActions || !Array.isArray(moduleActions)) return false;
    return moduleActions.includes(action);
  };

  const tests = [
    { module: 'InventoryManagement', action: 'Create', desc: 'Add Product Button' },
    { module: 'InventoryManagement', action: 'Delete', desc: 'Delete Product Button' },
    { module: 'FoodManagement', action: 'Create', desc: 'Add Menu Item Button' },
    { module: 'RoomManagement', action: 'Create', desc: 'Add Room Button' }
  ];

  tests.forEach(t => {
    const canSee = simulateHasPermission(uniqueRoleName, customPermissions, t.module, t.action);
    console.log(`Testing ${t.desc} (${t.module}:${t.action}) -> ${canSee ? '✅ VISIBLE' : '❌ HIDDEN'}`);
  });

  process.exit(0);
}

runTests().catch(err => {
  console.error(err.response ? err.response.data : err.message);
  process.exit(1);
});

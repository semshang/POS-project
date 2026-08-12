const fs = require('fs');
const path = require('path');

const fileMappings = [
  {
    path: '../pos-frontend/src/pages/Rooms.jsx',
    replace: { from: /hasRole\(\['Manager'\]\)/g, to: "hasPermission('RoomManagement', 'Create')" }, // We'll just map Add/Edit/Delete differently if possible, but actually we can just map the whole file since `hasRole` is used in conditional rendering.
  },
  {
    path: '../pos-frontend/src/pages/Reservations.jsx',
    replace: { from: /hasRole\(\['Manager'\]\)/g, to: "hasPermission('RoomManagement', 'Create')" }
  },
  {
    path: '../pos-frontend/src/pages/AdminMenu.jsx',
    replace: { from: /hasRole\(\['Manager'\]\)/g, to: "hasPermission('FoodManagement', 'Create')" }
  },
  {
    path: '../pos-frontend/src/pages/Menu.jsx',
    replace: { from: /hasRole\(\['Manager'\]\)/g, to: "hasPermission('FoodManagement', 'Create')" }
  },
  {
    path: '../pos-frontend/src/components/inventory/ProductManagement.jsx',
    replace: { from: /hasRole\(\['Manager'\]\)/g, to: "hasPermission('InventoryManagement', 'Create')" }
  },
  {
    path: '../pos-frontend/src/components/inventory/SupplierManagement.jsx',
    replace: { from: /hasRole\(\['Manager'\]\)/g, to: "hasPermission('InventoryManagement', 'Create')" }
  },
  {
    path: '../pos-frontend/src/components/inventory/PurchaseManagement.jsx',
    replace: { from: /hasRole\(\['Manager'\]\)/g, to: "hasPermission('InventoryManagement', 'Create')" }
  },
  {
    path: '../pos-frontend/src/components/inventory/StockMovements.jsx',
    replace: { from: /hasRole\(\['Manager'\]\)/g, to: "hasPermission('InventoryManagement', 'Create')" }
  },
  {
    path: '../pos-frontend/src/pages/Tables.jsx',
    replace: { from: /hasRole\(\['Manager'\]\)/g, to: "hasRole(['Outlet Manager', 'Manager'])" }
  },
  {
    path: '../pos-frontend/src/pages/Staff.jsx',
    replace: { from: /hasRole\(\['Manager'\]\)/g, to: "hasRole(['Manager'])" }
  }
];

for (const mapping of fileMappings) {
  try {
    let content = fs.readFileSync(mapping.path, 'utf8');
    
    // Also inject hasPermission into the destructuring
    content = content.replace(/const { hasRole } = usePermission\(\);/g, "const { hasRole, hasPermission } = usePermission();");
    
    // Replace logic
    content = content.replace(mapping.replace.from, mapping.replace.to);
    
    fs.writeFileSync(mapping.path, content, 'utf8');
    console.log(`Updated ${mapping.path}`);
  } catch (e) {
    console.log(`Failed to update ${mapping.path}: ${e.message}`);
  }
}

const fs = require('fs');
const path = require('path');

const filesToProcess = [
  '../pos-frontend/src/pages/Rooms.jsx',
  '../pos-frontend/src/pages/Tables.jsx',
  '../pos-frontend/src/pages/Reservations.jsx',
  '../pos-frontend/src/pages/RoomService.jsx',
  '../pos-frontend/src/pages/Reports.jsx',
  '../pos-frontend/src/pages/Customers.jsx',
  '../pos-frontend/src/pages/Menu.jsx',
  '../pos-frontend/src/pages/Settings.jsx',
  '../pos-frontend/src/components/inventory/ProductManagement.jsx',
  '../pos-frontend/src/components/inventory/SupplierManagement.jsx',
  '../pos-frontend/src/components/inventory/PurchaseManagement.jsx',
  '../pos-frontend/src/components/inventory/StockMovements.jsx'
];

for (const filePath of filesToProcess) {
  let content = fs.readFileSync(filePath, 'utf8');

  // Skip if already has usePermission
  if (content.includes('usePermission')) {
    console.log(`Skipping ${filePath} - already has usePermission`);
    continue;
  }

  // Add import
  const componentName = path.basename(filePath, '.jsx');
  const importDepth = filePath.includes('components/inventory') ? '../../hooks/usePermission' : '../hooks/usePermission';
  content = content.replace(/(import React[^;]*;)/, `$1\nimport { usePermission } from "${importDepth}";`);

  // Add hook declaration
  const funcMatch = new RegExp(`const ${componentName} = \\([^)]*\\) => {`);
  content = content.replace(funcMatch, `$&\n  const { hasRole } = usePermission();`);

  // Wrap buttons
  // Pattern 1: <button ...>+ Add ...</button> or similar action buttons
  content = content.replace(/(<button[^>]*>\s*(?:\+\s*)?(?:Add|New|Create) [^<]+<\/button>)/g, "{hasRole(['Manager']) && (\n            $1\n          )}");
  
  // Pattern 2: Edit/Trash icons in tables
  content = content.replace(/(<div className="flex items-center justify-center gap-3">)\s*(<button[^>]*>[^<]*<Edit[^>]*><\/button>)\s*(<button[^>]*>[^<]*<Trash2[^>]*><\/button>)\s*(<\/div>)/g, 
    "$1\n                        {hasRole(['Manager']) && (\n                          <>\n                            $2\n                            $3\n                          </>\n                        )}\n                      $4");

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Updated ${filePath}`);
}

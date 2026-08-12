const { validateBody } = require("./middlewares/validationMiddleware");
const { 
  addProductSchema,
  updateProductSchema,
  adjustStockSchema,
  addPurchaseSchema,
  updatePurchaseSchema,
  addStockMovementSchema
} = require("./utils/validators");

const testMiddleware = (name, schema, validBody, invalidBody) => {
  console.log(`\n=== Testing ${name} ===`);
  const middleware = validateBody(schema);
  
  // Test Valid
  let reqValid = { body: validBody };
  middleware(reqValid, {}, (err) => {
    if (err) {
      console.log(`❌ Valid Payload Failed:`, err.status, err.message);
    } else {
      console.log(`✅ Valid Payload Passed!`);
    }
  });

  // Test Invalid
  let reqInvalid = { body: invalidBody };
  middleware(reqInvalid, {}, (err) => {
    if (err) {
      console.log(`✅ Invalid Payload Correctly Blocked -> Status ${err.status}: ${err.message}`);
    } else {
      console.log(`❌ Invalid Payload Passed Validation!`);
    }
  });
};

testMiddleware(
  "POST / (Add Product)",
  addProductSchema,
  { name: "Coffee Beans", unit: "kg", category: "605c72ef2f8fb814b56fa181", quantity: 50 }, // Valid
  { name: "", unit: "kg", category: "605c72ef2f8fb814b56fa181" } // Invalid (empty name)
);

testMiddleware(
  "PUT /:id (Update Product - Strict Mode)",
  updateProductSchema,
  { name: "Premium Coffee Beans" }, // Valid
  { name: "Coffee", someUnknownField: "Hacked!" } // Invalid (strict blocks extra field)
);

testMiddleware(
  "POST /:id/add-stock & reduce-stock",
  adjustStockSchema,
  { quantity: 10, notes: "New shipment" }, // Valid
  { quantity: -5 } // Invalid (quantity must be positive)
);

testMiddleware(
  "POST / (Add Purchase)",
  addPurchaseSchema,
  { 
    poNumber: "PO-123", supplier: "605c72ef2f8fb814b56fa181", totalAmount: 1000,
    items: [{ product: "605c72ef2f8fb814b56fa181", quantity: 10, unitCost: 100, totalCost: 1000 }]
  }, // Valid
  { poNumber: "PO-123", supplier: "605c72ef2f8fb814b56fa181", totalAmount: 1000, items: [] } // Invalid (empty items array)
);

testMiddleware(
  "PUT /:id (Update Purchase - Strict Mode)",
  updatePurchaseSchema,
  { status: "Received" }, // Valid
  { status: "Received", secretAdminFlag: true } // Invalid (strict blocks extra field)
);

testMiddleware(
  "POST / (Add Stock Movement)",
  addStockMovementSchema,
  { product: "605c72ef2f8fb814b56fa181", type: "DAMAGE", quantity: 5 }, // Valid
  { product: "605c72ef2f8fb814b56fa181", type: "INVALID_TYPE", quantity: 5 } // Invalid (wrong enum type)
);

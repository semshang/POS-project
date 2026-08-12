const { validateBody } = require("./middlewares/validationMiddleware");
const { 
  createPaymentOrderSchema, 
  verifyPaymentSchema, 
  updateStaffSchema, 
  resetPasswordSchema, 
  roleSchemaZod 
} = require("./utils/validators");
const mongoose = require("mongoose");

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
  "POST /create-order (Payment)",
  createPaymentOrderSchema,
  { amount: 500 }, // Valid
  { amount: -50 }  // Invalid
);

testMiddleware(
  "POST /verify-payment (Payment)",
  verifyPaymentSchema,
  { razorpay_order_id: "order_123", razorpay_payment_id: "pay_123", razorpay_signature: "sig_123" }, // Valid
  { razorpay_order_id: "" } // Invalid (empty string + missing fields)
);

testMiddleware(
  "PUT /staff/:id (Update Staff - Strict Mode)",
  updateStaffSchema,
  { name: "John", department: "Kitchen", isEnabled: false }, // Valid
  { name: "John", extraFieldIsBlocked: "Hacked!" } // Invalid (strict blocks extra field)
);

testMiddleware(
  "PUT /staff/:id/reset-password",
  resetPasswordSchema,
  { newPassword: "SecurePassword123" }, // Valid
  { newPassword: "short" } // Invalid (too short)
);

testMiddleware(
  "POST /role & PUT /role/:id",
  roleSchemaZod,
  { name: "Manager", isSystem: false, permissions: { "RoomManagement": ["View", "Create"] } }, // Valid
  { name: "Manager", permissions: { "RoomManagement": "NotAnArray" } } // Invalid (malformed permissions map)
);

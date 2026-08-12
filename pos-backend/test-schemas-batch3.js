const { validateBody } = require("./middlewares/validationMiddleware");
const { 
  menuItemSchema, updateMenuItemSchema,
  categorySchema, updateCategorySchema,
  addRoomSchema, updateRoomSchema,
  addReservationSchema, updateReservationSchema,
  addSupplierSchema, updateSupplierSchema,
  addPaymentMethodSchema, updatePaymentMethodSchema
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
  "POST / (Add Menu Item)",
  menuItemSchema,
  { name: "Burger", price: 10, categoryId: "605c72ef2f8fb814b56fa181" }, // Valid
  { name: "", price: -5, categoryId: "605c72ef2f8fb814b56fa181" } // Invalid (empty name, negative price)
);

testMiddleware(
  "PUT /:id (Update Menu Item)",
  updateMenuItemSchema,
  { price: 12 }, // Valid
  { price: 12, hackField: "true" } // Invalid (.strict blocks extra field)
);

testMiddleware(
  "POST / (Add Category)",
  categorySchema,
  { name: "Beverages" }, // Valid
  { name: "B" } // Invalid (too short)
);

testMiddleware(
  "PUT /:id (Update Category)",
  updateCategorySchema,
  { name: "Cold Beverages" }, // Valid
  { name: "Cold Beverages", unknownProperty: 123 } // Invalid (.strict blocks extra field)
);

testMiddleware(
  "POST / (Add Room)",
  addRoomSchema,
  { roomNo: "101", type: "Deluxe", bed: "King", capacity: 2, pricePerNight: 100 }, // Valid
  { roomNo: "", type: "Deluxe", bed: "King", capacity: 0, pricePerNight: -50 } // Invalid
);

testMiddleware(
  "PUT /:id (Update Room)",
  updateRoomSchema,
  { pricePerNight: 120 }, // Valid
  { pricePerNight: 120, secretAdminOverride: true } // Invalid (.strict blocks extra field)
);

testMiddleware(
  "POST / (Add Reservation)",
  addReservationSchema,
  { 
    guestDetails: { name: "Alice", phone: "1234567890" },
    room: "605c72ef2f8fb814b56fa181",
    checkInDate: "2023-12-01",
    checkOutDate: "2023-12-05"
  }, // Valid
  { 
    guestDetails: { name: "", phone: "" },
    room: "605c72ef2f8fb814b56fa181",
    checkInDate: "2023-12-01",
    checkOutDate: "2023-12-05"
  } // Invalid
);

testMiddleware(
  "PUT /:id (Update Reservation)",
  updateReservationSchema,
  { status: "Confirmed" }, // Valid
  { status: "Confirmed", isHacked: true } // Invalid (.strict blocks extra field)
);

testMiddleware(
  "POST / (Add Supplier)",
  addSupplierSchema,
  { name: "Fresh Farms", phone: "0987654321" }, // Valid
  { name: "", phone: "" } // Invalid
);

testMiddleware(
  "PUT /:id (Update Supplier)",
  updateSupplierSchema,
  { phone: "1122334455" }, // Valid
  { phone: "1122334455", hacked: "yes" } // Invalid (.strict blocks extra field)
);

testMiddleware(
  "POST / (Add Payment Method)",
  addPaymentMethodSchema,
  { name: "Credit Card" }, // Valid
  { name: "" } // Invalid
);

testMiddleware(
  "PUT /:id (Update Payment Method)",
  updatePaymentMethodSchema,
  { isActive: false }, // Valid
  { isActive: false, hacked: true } // Invalid (.strict blocks extra field)
);

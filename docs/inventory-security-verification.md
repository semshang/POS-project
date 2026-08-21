# Inventory Security Verification Plan

This document outlines the manual verification steps to ensure that backend multi-tenant isolation is correctly enforced on inventory features, with transactional integrity for purchase receipts. Because the testing framework may not be present or executing correctly locally, QA should perform the following validations via Postman, cURL, or the frontend application using an authenticated token. Both transaction-capable (replica set) and standalone MongoDB paths must be tested.

## 1. Cross-Resort Rejection (Product/History/Supplier)
- **Precondition**: Product B and Supplier B belong to Resort B. Log in as User A from Resort A.
- **Action 1 (Product)**: Attempt to update stock for Product B via `addStock`, `reduceStock`, or a manual stock movement.
- **Expected Result**: HTTP `404 Not Found` or `400 Product not found, not authorized, or insufficient stock`. The system must **not** leak any information confirming whether the product ID actually exists.
- **Action 2 (History)**: Attempt to fetch history for Product B (`GET /api/inventory/:id/history`).
- **Expected Result**: HTTP `404 Not Found`. System must not return history logs.
- **Action 3 (Supplier in Purchase)**: Attempt to create or update a purchase order using Supplier B.
- **Expected Result**: HTTP `400 Bad Request` ("Supplier not found or not authorized.").

## 2. Stock Never Becomes Negative
- **Precondition**: Product A has `quantity: 5`.
- **Action**: Send concurrent or sequential requests to reduce stock by `3` and `4` via the stock movement API or `reduceStock` endpoint.
- **Expected Result**: The first request (reducing by `3`) succeeds, leaving 2. The second request (reducing by `4`) must fail with an HTTP 400 error indicating "Product not found, not authorized, or insufficient stock". The stock must never fall below 0.

## 3. Duplicate Purchase Product Rows Work
- **Precondition**: Product A exists in Resort A.
- **Action**: User A creates a purchase order containing Product A twice in the `items` array (e.g., different variants or batches not separated by ID).
- **Expected Result**: The validation correctly counts the unique products and allows the purchase order to be created. It does not reject it for a count mismatch.

## 4. Failed Receipt Processing Leaves No Partial State
- **Precondition**: A valid purchase order is being transitioned to "Received", but one of the items triggers a database error or missing product during the stock increment loop. (This can be simulated by deleting the product from the DB mid-request).
- **Action**: The backend attempts to write the stock increments and stock movements. A failure occurs.
- **Expected Result**: The entire operation is rolled back using MongoDB transactions (or manual compensation if on a standalone server). 
  - No partial stock updates are applied to earlier products in the loop.
  - No `StockMovement` records are generated for any items in the failed receipt.
  - The `Purchase` record is not created (if adding a new purchase) or is fully reverted to its previous status (if updating an existing purchase).

# Cross-Resort Inventory Isolation Verification Plan

This document outlines the manual verification steps to ensure that backend multi-tenant isolation is correctly enforced on inventory features. Because the testing framework may not be present or executing correctly locally, QA should perform the following validations via Postman, cURL, or the frontend application using an authenticated token.

## 1. Cross-Resort Rejection (Product/History/Supplier)
- **Precondition**: Product B and Supplier B belong to Resort B. Log in as User A from Resort A.
- **Action 1 (Product)**: Attempt to update stock for Product B.
- **Expected Result**: HTTP `404 Not Found` or `400 Product not found`. System must not leak existence.
- **Action 2 (History)**: Attempt to fetch history for Product B.
- **Expected Result**: HTTP `404 Not Found`. System must not leak history.
- **Action 3 (Supplier in Purchase)**: Attempt to create a purchase order using Supplier B.
- **Expected Result**: HTTP `400 Bad Request` ("Supplier not found or not authorized").

## 2. Rejected Requests Do Not Create Records
- **Action**: Trigger any of the failures above (e.g., using a cross-resort product in a stock movement or purchase).
- **Expected Result**: The endpoint returns an error. Query the database to ensure no ghost `StockMovement` or `Purchase` records were created.

## 3. Stock Never Becomes Negative
- **Precondition**: Product A has `quantity: 5`.
- **Action**: Send concurrent or sequential requests to reduce stock by `3` and `4` via the stock movement API or `reduceStock` endpoint.
- **Expected Result**: The first request (reducing by `3`) succeeds, leaving 2. The second request (reducing by `4`) must fail with an HTTP 400 error indicating "Product not found, not authorized, or insufficient stock". The stock must never fall below 0.

## 4. Duplicate Purchase Product Rows Work as Intended
- **Precondition**: Product A exists in Resort A.
- **Action**: User A creates a purchase order containing Product A twice in the `items` array (e.g., different variants or batches not separated by ID).
- **Expected Result**: The validation correctly counts the unique products and allows the purchase order to be created, rather than rejecting it for count mismatches.

## 5. Receipt Failure Leaves No Partial Inventory Changes
- **Precondition**: A valid purchase order is being transitioned to "Received".
- **Action**: The backend validates that all referenced products belong to the authenticated outlet *prior* to beginning the stock increment loop.
- **Expected Result**: If validation fails upfront, the entire purchase receipt is rejected. No partial stock updates occur, and no partial `StockMovement` records are generated.

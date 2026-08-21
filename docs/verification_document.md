# Socket.IO Security Verification Plan

Since automated test suites are unavailable or failed to execute due to local PowerShell execution policies, please follow these steps to manually verify the Socket.IO tenant isolation and security fixes:

## 1. Valid Same-Resort Connection Succeeds
- Log into the POS frontend or mobile application with a valid user account.
- Open the browser's developer tools (Network tab -> WS).
- Verify that a WebSocket connection is successfully established.
- Verify that real-time events (like `newOrder` or `roomUpdated`) are received correctly when another client in the same outlet performs actions.

## 2. No-Token Connection Fails
- Open a browser console and attempt to connect to the Socket.IO backend without authentication:
  ```javascript
  const socket = io("http://localhost:8000", { withCredentials: false });
  socket.on("connect_error", (err) => console.log(err.message));
  ```
- **Expected Result**: The connection is immediately rejected, and the console logs `Authentication error: Token missing`.

## 3. Disabled-User Connection Fails
- In the backend database, set an existing user's `isEnabled` field to `false`.
- Attempt to log in or connect using that user's token.
- **Expected Result**: The socket connection should be rejected with `Authentication error: User account disabled`.

## 4. Cannot Join Another Outlet
- With a valid user token, manually run the following in the browser console of the frontend application:
  ```javascript
  // Try to emit the removed event
  socket.emit("joinOutlet", "SOME_OTHER_OUTLET_ID");
  ```
- **Expected Result**: The server ignores the event because the listener for `joinOutlet` has been removed. The user remains only in their authenticated outlet room and will not receive events from `SOME_OTHER_OUTLET_ID`.

## 5. Cannot Impersonate Another Role
- With a valid user token, manually run:
  ```javascript
  socket.emit("joinRole", { outletId: "MY_OUTLET", role: "Admin" });
  ```
- **Expected Result**: The server ignores the event. The user only remains in their backend-assigned role room (e.g., `MY_OUTLET_Waiter`).

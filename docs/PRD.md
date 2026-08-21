# Product Requirements Document (PRD) - SEM POS System

## 1. Project Overview
SEM POS is a comprehensive Restaurant and Hotel Point of Sale (POS) system. It is designed to manage restaurant operations, including orders, table reservations, room management, inventory tracking, payments, and staff roles. The system comprises a Node.js backend, a web-based admin/staff frontend, and a React Native mobile application for staff mobility.

## 2. Project Purpose
To provide a full-featured, cross-platform POS solution that streamlines restaurant and hotel operations. It allows management to oversee inventory, staff, and sales, while enabling staff to take orders, manage tables, and process payments efficiently.

## 3. Target Users
- **Administrators/Owners**: Manage outlets, system configurations, high-level reports, and staff permissions.
- **Managers**: Oversee daily operations, inventory management, and staff scheduling.
- **Waitstaff**: Take customer orders, manage table statuses, and handle basic billing.
- **Kitchen Staff**: View and manage incoming orders in real-time.
- **Cashiers**: Process payments, generate invoices, and handle checkouts.

## 4. Current Application Architecture
The project follows a modern client-server architecture:
- **`pos-backend`**: A central RESTful API server handling business logic, database operations, and real-time socket communications.
- **`pos-frontend`**: A React web application serving as the primary dashboard for management and stationary POS terminals.
- **`pos-mobile`**: A React Native application providing mobile access for staff on the floor.

## 5. Technology Stack
- **Database**: MongoDB (via Mongoose)
- **Backend**: Node.js, Express.js, Socket.io, JWT (Authentication), Razorpay (Payments), PDFKit (Invoicing)
- **Web Frontend**: React.js 18, Vite, Redux Toolkit, React Query, Tailwind CSS, Capacitor (for potential native wrapping)
- **Mobile Frontend**: React Native, Expo, React Navigation, Redux Toolkit, React Query

## 6. Main Features (Currently Implemented)
- **Order Management**: Real-time order tracking, status updates, and kitchen ticketing.
- **Table & Room Management**: Assign orders to tables/rooms, track availability, and handle reservations.
- **Menu Management**: Manage categories and menu items.
- **Inventory Tracking**: Monitor stock movements, purchase orders, and supplier details.
- **Payment Processing**: Handle multiple payment methods, including Razorpay integration.
- **Staff & Role Management**: Create staff accounts and assign custom roles with specific permissions (RBAC).
- **Reporting**: Generate sales, inventory, and activity logs.

## 7. Screen/Page Descriptions
### Web Frontend (`pos-frontend`)
- **Dashboard**: High-level metrics and recent activities.
- **Orders / New Order**: Interface for creating and tracking orders.
- **Kitchen**: Real-time view for kitchen staff to manage food preparation.
- **Tables & Rooms**: Visual representation of table/room statuses.
- **Menu & Inventory**: Interfaces for managing food items and raw materials.
- **Staff & Roles**: RBAC management interface.
- **Reports**: Data visualization for business analytics.

### Mobile App (`pos-mobile`)
- **Dashboard**: Mobile-optimized overview.
- **Menu & Orders**: Mobile order taking for waitstaff.
- **Rooms**: Mobile room management.
- **Inventory**: On-the-go stock checking and adjustments.
- **Roles & Payments**: Mobile management of staff and checkout processes.

## 8. User Flows
- **Order Creation Flow**: Staff selects a table -> adds menu items -> sends order to kitchen (Socket.io event) -> Kitchen marks as ready -> Staff serves -> Cashier processes payment -> Invoice generated.
- **Inventory Flow**: Manager adds supplier -> creates purchase order -> stock increases -> orders deplete stock based on recipe mapping (if applicable) -> low stock alerts trigger.

## 9. UI/UX Requirements
- Consistent styling across web and mobile using Tailwind CSS principles.
- Responsive design on the web frontend for various terminal screen sizes.
- Real-time UI updates (using Socket.io) without requiring manual page refreshes.

## 10. Functional Requirements
- **Data Isolation**: Strict cross-tenant isolation (already partially implemented) ensuring users can only access data belonging to their assigned outlet.
- **Role-Based Access Control (RBAC)**: All API routes and UI components must verify user permissions before granting access.

## 11. Android Requirements
- Both `pos-mobile` (via Expo) and `pos-frontend` (via Capacitor) have Android build targets.
- Must compile cleanly using standard Gradle configurations.
- Require permissions for internet, camera (for potential barcode scanning/image uploads), and local storage.

## 12. Capacitor/Cordova Requirements
- The `pos-frontend` utilizes Capacitor for packaging the web app as a native mobile/desktop container if needed. Configuration must remain synchronized with the Vite build output.

## 13. Backend/API Requirements
- RESTful JSON endpoints prefixed with `/api/`.
- Global error handler standardizing error responses.
- Helmet and Rate Limiting implemented for basic security.

## 14. Database/Storage Requirements
- MongoDB schemas must enforce data integrity (e.g., required fields, unique constraints).
- Images/assets are uploaded and served statically via the backend `/uploads` directory or external cloud storage.

## 15. Authentication Requirements
- JWT-based authentication using HTTP-only cookies or bearer tokens.
- Passwords must be hashed using bcrypt.

## 16. Performance Requirements
- React Query used heavily on the frontend to cache API responses and minimize redundant network requests.
- Real-time socket events must be lightweight to prevent memory leaks on client devices.

## 17. Error-Handling Requirements
- Standardized error boundaries in React.
- Meaningful HTTP status codes (400, 401, 403, 404, 500) returned by the Express backend.

## 18. Security Requirements
- CORS strictly configured to allowed origins.
- Cross-outlet data pollution prevented at the controller level.
- Privilege escalation prevention (e.g., preventing standard staff from modifying their own roles).

## 19. Build and Deployment Requirements
- Backend: Standard Node.js environment (`npm start`).
- Frontend: Vite build process (`npm run build`).
- Mobile: Expo EAS or standard React Native Android/iOS builds.

## 20. Existing Problems That Need to be Fixed
- **Frontend RBAC Enforcement**: The web frontend's navigation menu (`pos-frontend/src/components/shared/MainLayout.jsx` and `Sidebar.jsx`) currently lacks dynamic gating based on user permissions. (Marked as `TODO` in the codebase).

## 21. Features That Are Incomplete
- **UI Gating**: The frontend does not currently hide unauthorized screens from users, relying solely on backend API rejections (403 errors). This leads to poor UX.

## 22. Testing Requirements
- Backend controllers require automated endpoint testing to verify data isolation and RBAC constraints.
- Frontend components require unit tests for permission-based rendering.

## 23. Acceptance Criteria (For Immediate Next Steps)
- The web frontend sidebar dynamically hides links to modules the logged-in user does not have permission to view.
- Attempts to navigate directly to unauthorized URLs in the web frontend redirect the user to a generic "Dashboard" or "Access Denied" page.

## 24. Ralph Loop Development Priorities
1. **Frontend RBAC Implementation**: Address the existing `TODO`s in `MainLayout.jsx` and `Sidebar.jsx` to parse the user's JWT/session data and hide unauthorized navigation items.
2. **Frontend Route Protection**: Implement a Higher-Order Component (HOC) or router-level guard in `pos-frontend` to protect unauthorized direct URL access.
3. **General Code Quality**: Audit remaining components for hardcoded permissions or missing access checks.

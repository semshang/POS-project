# 🏨 Paradise Inn - Restaurant & Resort POS System

A comprehensive, full-stack Point of Sale (POS) and Hotel Management System custom-built for **Paradise Inn**. It features a centralized Monorepo architecture containing a Node.js backend, a React web dashboard for administrators, and a React Native mobile application for on-the-floor staff.

---

## 📱 Mobile App Showcase

<table>
  <tr>
    <td align="center"><b>Admin Dashboard</b></td>
    <td align="center"><b>Room Grid</b></td>
    <td align="center"><b>Room Details</b></td>
  </tr>
  <tr>
    <td><img src="docs/images/dashboard.jpg" alt="Dashboard" width="250"/></td>
    <td><img src="docs/images/rooms.jpg" alt="Rooms" width="250"/></td>
    <td><img src="docs/images/room_detail.jpg" alt="Room Detail" width="250"/></td>
  </tr>
  <tr>
    <td align="center"><b>Restaurant Menu</b></td>
    <td align="center"><b>Live Orders</b></td>
    <td></td>
  </tr>
  <tr>
    <td><img src="docs/images/menu.jpg" alt="Menu" width="250"/></td>
    <td><img src="docs/images/orders.jpg" alt="Orders" width="250"/></td>
    <td></td>
  </tr>
</table>

---

## ✨ Features

- **🍔 Restaurant POS**: Digital menu catalog with categories (Alcohol, Hot Drinks, etc.) for quick ordering by waitstaff.
- **🛏️ Room Management**: Check-in, checkout, and live status tracking (Available, Occupied, Reserved) for resort rooms.
- **🧾 Live Order Tracking**: Real-time kitchen ticket system tracking orders from "In Progress" to "Ready".
- **📦 Inventory Management**: Track stock levels of ingredients and beverages.
- **📊 Reporting**: Generate daily financial reports and calculate total sales + taxes automatically.
- **🔐 Secure Authentication**: Role-based access control (Admin, Waiter, Kitchen) backed by hardened JWT authentication.

## 🏗️ Monorepo Architecture

This project is structured as an **NPM Workspace Monorepo**, ensuring all dependencies are centralized and easily installed.

\\\	ext
SEM-pos/
├── apps/
│   ├── backend/    # Node.js, Express, MongoDB REST API
│   ├── frontend/   # React, Vite, Tailwind CSS Admin Web Dashboard
│   └── mobile/     # React Native & Expo Mobile App for Staff
├── docs/           # Documentation and media assets
└── package.json    # Root workspace configuration
\\\

## 🛠️ Tech Stack

| **Component** | **Technology** |
|---------------|----------------|
| **Mobile App**| React Native, Expo, Redux Toolkit |
| **Web Panel** | React.js, Vite, Tailwind CSS |
| **Backend**   | Node.js, Express.js |
| **Database**  | MongoDB (Mongoose) |
| **Security**  | JWT Authentication, bcrypt password hashing |

---

## 🚀 Quick Start Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [MongoDB](https://www.mongodb.com/) running locally on default port \27017\
- [Expo CLI](https://expo.dev/) (for the mobile app)

### 1. Installation
Clone the repository and install all dependencies across the entire monorepo with a single command:
\\\ash
git clone https://github.com/semshang/POS-project.git
cd POS-project
npm install
\\\

### 2. Environment Variables
Create a \.env\ file in \pps/backend/\:
\\\env
PORT=8000
MONGODB_URI=mongodb://127.0.0.1:27017/pos-db
JWT_SECRET=your_super_secret_key_here
NODE_ENV=development
\\\

*(Note: The frontend and mobile apps are preconfigured to connect to \http://127.0.0.1:8000\ and \http://192.168.1.70:8000\ respectively).*

### 3. Running the System
You can start the different parts of the system from the root folder:

- **Start Backend + Web Dashboard simultaneously:**
  \\\ash
  npm run dev
  \\\
- **Start just the Backend:**
  \\\ash
  npm run dev:backend
  \\\
- **Start the Mobile App:**
  \\\ash
  npm run dev:mobile
  \\\

### 4. Database Backups
A custom backup script is included to zip and archive your MongoDB data. Run this daily:
\\\ash
npm run backup
\\\

---
*Built with ❤️ for Paradise Inn Resort & Restaurant.*

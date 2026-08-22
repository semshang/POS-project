const mongoose = require("mongoose");
const readline = require("readline");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const config = require("../config/config");
const Outlet = require("../models/outletModel");
const User = require("../models/userModel");
const Role = require("../models/roleModel");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const ask = (question) => new Promise((resolve) => rl.question(question, resolve));

async function provisionResort() {
  try {
    await mongoose.connect(config.databaseURI);
    console.log("Connected to Database.");

    console.log("\n=== 🏨 MULTI-TENANT RESORT PROVISIONING ===");
    const name = await ask("Enter Resort Name (e.g. Hotel XYZ): ");
    if (!name) throw new Error("Name is required.");

    const type = await ask("Enter Resort Type (restaurant/bar/cafe/banquet/room-service) [restaurant]: ") || "restaurant";
    
    // Theme options
    const primaryColor = await ask("Enter Primary Theme Color (hex) [#10b981]: ") || "#10b981";
    const secondaryColor = await ask("Enter Secondary Theme Color (hex) [#047857]: ") || "#047857";
    
    // Owner options
    const ownerName = await ask(`Enter Owner Name for ${name}: `);
    const ownerEmail = await ask("Enter Owner Email: ");
    const ownerPhone = await ask("Enter Owner Phone: ");
    const ownerPassword = await ask("Enter Owner Password: ");

    console.log("\nCreating Tenant (Outlet)...");
    const newOutlet = new Outlet({
      name,
      type,
      settings: {
        theme: {
          primaryColor,
          secondaryColor
        },
        branding: {
          logoUrl: "/PARADISE INN.png" // They can update via Admin Panel later
        }
      }
    });
    await newOutlet.save();
    console.log(`✅ Outlet Created: ${newOutlet._id}`);

    // Create Owner Role for this specific tenant
    let ownerRole = await Role.findOne({ name: "Owner", isSystem: true });
    if (!ownerRole) {
      ownerRole = await Role.findOne({ name: "Owner" }); // Fallback
    }

    if (!ownerRole) {
        console.log("Creating default Owner role...");
        ownerRole = new Role({
            name: "Owner",
            description: "Full access to the resort",
            isSystem: true,
            permissions: {
                "dashboard": ["read"],
                "orders": ["create", "read", "update", "delete"],
                "menu": ["create", "read", "update", "delete"],
                "inventory": ["create", "read", "update", "delete"],
                "users": ["create", "read", "update", "delete"]
            }
        });
        await ownerRole.save();
    }

    console.log("Creating Owner User...");
    const newUser = new User({
      name: ownerName,
      email: ownerEmail,
      phone: ownerPhone,
      password: ownerPassword,
      role: ownerRole._id,
      outlet: newOutlet._id,
      isEnabled: true
    });
    
    await newUser.save();
    console.log(`✅ Owner Created: ${newUser.email}`);
    
    console.log("\n🎉 Provisioning Complete!");
    console.log(`You can now log in to the POS with ${ownerEmail} and see the ${primaryColor} theme!`);

  } catch (error) {
    console.error("❌ Provisioning Failed:", error.message);
  } finally {
    mongoose.disconnect();
    rl.close();
  }
}

provisionResort();

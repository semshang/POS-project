const mongoose = require("mongoose");
const config = require("../config/config");
const User = require("../models/userModel");
const Role = require("../models/roleModel");

const runMigration = async () => {
    try {
        console.log("Connecting to database...");
        await mongoose.connect(config.databaseURI);
        console.log("Connected.");

        // Define default permissions for legacy roles
        const defaultPermissions = {
            "Manager": {
                "RoomManagement": ["View", "Create", "Edit", "Delete", "Approve", "Restore"],
                "PaymentManagement": ["View", "Create", "Edit", "Delete", "Approve Refunds", "Export Reports"],
                "FoodManagement": ["View", "Create", "Edit", "Delete", "Enable", "Disable"],
                "StaffManagement": ["View", "Create", "Edit", "Delete", "Assign Roles", "Change Passwords"],
                "RoleManagement": ["View", "Create", "Edit", "Delete"],
                "Orders": ["View", "Create", "Edit", "Delete"]
            },
            "Waiter": {
                "Orders": ["View", "Create", "Edit"],
                "FoodManagement": ["View"]
            },
            "Chef": {
                "FoodManagement": ["View"],
                "Orders": ["View", "Edit"]
            },
            "Reception": {
                "RoomManagement": ["View", "Create", "Edit"],
                "PaymentManagement": ["View", "Create"]
            },
            "House Keeping": {
                "RoomManagement": ["View", "Edit"]
            },
            "Cashier": {
                "PaymentManagement": ["View", "Create", "Edit"],
                "Orders": ["View", "Edit"]
            }
        };

        const rolesToCreate = ["Owner", "Admin", "Manager", "Waiter", "Chef", "Reception", "House Keeping", "Cashier", "Security", "Driver", "Maintenance"];

        console.log("Ensuring roles exist...");
        const roleMap = {};

        for (const roleName of rolesToCreate) {
            let roleDoc = await Role.findOne({ name: roleName });
            if (!roleDoc) {
                console.log(`Creating default role: ${roleName}`);
                roleDoc = new Role({
                    name: roleName,
                    isSystem: ["Owner", "Admin", "Manager"].includes(roleName),
                    permissions: defaultPermissions[roleName] || {}
                });
                await roleDoc.save();
            }
            roleMap[roleName] = roleDoc._id;
        }

        console.log("Migrating users...");
        // Since the schema now expects an ObjectId for `role`, users currently have strings.
        // Mongoose might throw CastErrors if we query using standard methods, so we use the raw collection.
        
        const userCollection = mongoose.connection.db.collection('users');
        const users = await userCollection.find({}).toArray();
        
        let migratedCount = 0;

        for (const user of users) {
            if (typeof user.role === 'string') {
                const targetRoleId = roleMap[user.role] || roleMap["Waiter"]; // fallback
                if (targetRoleId) {
                    await userCollection.updateOne(
                        { _id: user._id },
                        { $set: { role: targetRoleId } }
                    );
                    migratedCount++;
                }
            }
        }

        console.log(`Migration Complete. Migrated ${migratedCount} users.`);
        process.exit(0);
    } catch (error) {
        console.error("Migration failed:", error);
        process.exit(1);
    }
};

runMigration();

const mongoose = require("mongoose");
const Category = require("../models/categoryModel");
const MenuItem = require("../models/menuItemModel");
const Outlet = require("../models/outletModel");
require("dotenv").config({ path: "../.env" });

const menuStructure = {
  "Breakfast": ["Tea", "Milk Tea", "Black Tea", "Coffee", "Omelette", "Boiled Eggs", "Toast & Butter", "Jam Toast", "Pancake", "Vegetable Sandwich", "Chicken Sandwich"],
  "Nepali Main Course": ["Dal Bhat Tarkari", "Chicken Khana Set", "Mutton Khana Set", "Veg Khana Set", "Fish Khana Set", "Thakali Khana Set", "Gundruk", "Aloo Tama", "Sukuti", "Chicken Curry", "Mutton Curry"],
  "Momo": ["Chicken Momo", "Buff Momo", "Veg Momo", "Fried Momo", "C Momo", "Jhol Momo"],
  "Chowmein & Noodles": ["Chicken Chowmein", "Buff Chowmein", "Veg Chowmein", "Chicken Thukpa", "Veg Thukpa"],
  "Fried Rice": ["Chicken Fried Rice", "Veg Fried Rice", "Mixed Fried Rice"],
  "Snacks": ["French Fries", "Potato Wedges", "Chicken Chilli", "Buff Chilli", "Chicken Sekuwa", "Buff Sekuwa", "Peanut Fry", "Papad"],
  "Pizza & Burger": ["Chicken Burger", "Veg Burger", "Chicken Pizza", "Veg Pizza"],
  "BBQ": ["Chicken BBQ", "Pork BBQ", "Buff BBQ", "Fish BBQ"],
  "Salad": ["Green Salad", "Cucumber Salad", "Fruit Salad"],
  "Desserts": ["Ice Cream", "Fruit Salad"],
  "Cold Drinks": ["Coca-Cola", "Pepsi", "Sprite", "Fanta", "Mineral Water", "Soda Water"],
  "Juice": ["Orange Juice", "Apple Juice", "Pineapple Juice", "Watermelon Juice", "Mixed Fruit Juice"],
  "Hot Drinks": ["Milk Tea", "Black Tea", "Green Tea", "Lemon Tea", "Black Coffee", "Cappuccino"],
  "Alcohol": ["Beer", "Whisky", "Vodka", "Rum", "Gin", "Red Wine"]
};

const seedMenu = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pos-db');
        console.log("✅ Connected to MongoDB");

        const outlet = await Outlet.findOne();
        if (!outlet) {
            console.error("❌ No outlet found in DB. Please create an outlet first.");
            process.exit(1);
        }
        const outletId = outlet._id;
        console.log(`Using Outlet ID: ${outletId}`);

        let newCategoriesCount = 0;
        let newItemsCount = 0;

        for (const [catName, items] of Object.entries(menuStructure)) {
            // Find or create category
            let category = await Category.findOne({ name: catName, outlet: outletId });
            if (!category) {
                category = await Category.create({ name: catName, outlet: outletId });
                newCategoriesCount++;
                console.log(`+ Created Category: ${catName}`);
            } else {
                console.log(`- Category exists: ${catName}`);
            }

            // Create items in this category
            for (const itemName of items) {
                const itemExists = await MenuItem.findOne({ 
                    name: itemName, 
                    categoryId: category._id, 
                    outlet: outletId 
                });
                
                if (!itemExists) {
                    await MenuItem.create({
                        name: itemName,
                        price: 0,
                        isAvailable: false,
                        categoryId: category._id,
                        outlet: outletId
                    });
                    newItemsCount++;
                }
            }
        }

        console.log("\n=================================");
        console.log("🎉 SEED COMPLETED SUCCESSFULLY!");
        console.log(`Categories Created: ${newCategoriesCount}`);
        console.log(`Menu Items Created: ${newItemsCount}`);
        console.log("\n⚠️ IMPORTANT ACTION REQUIRED:");
        console.log(`${newItemsCount} items seeded with price 0 - edit each one in Food Management to set real prices and mark available before going live.`);
        console.log("=================================\n");

        process.exit(0);
    } catch (e) {
        console.error("❌ Error seeding menu:", e);
        process.exit(1);
    }
};

seedMenu();

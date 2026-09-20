const mongoose = require("mongoose");
const config = require("./config/config");
const Outlet = require("./models/outletModel");
const User = require("./models/userModel");

const Order = require("./models/orderModel");
const Role = require("./models/roleModel");

const seedDatabase = async () => {
  if (config.nodeEnv !== "development" && process.env.ALLOW_SEED_IN_PROD !== "true") {
    console.error("❌ SAFETY ERROR: Refusing to run in non-development environment to protect production data.");
    console.error("Set NODE_ENV=development or ALLOW_SEED_IN_PROD=true to override.");
    process.exit(1);
  }

  try {
    console.log("Connecting to database at:", config.databaseURI);
    await mongoose.connect(config.databaseURI);
    console.log("✅ Connected to MongoDB.");

    // Ensure Admin Role exists
    let adminRole = await Role.findOne({ name: "Admin" });
    if (!adminRole) {
      adminRole = new Role({
        name: "Admin",
        isSystem: true,
        description: "Administrator with full permissions"
      });
      await adminRole.save();
      console.log("✅ Created default Admin Role");
    }



    // 1. Create or Find Default Outlet
    let defaultOutlet = await Outlet.findOne({ name: "Main Restaurant" });
    if (!defaultOutlet) {
      defaultOutlet = new Outlet({
        name: "Main Restaurant",
        type: "restaurant",
        location: "Resort Central Wing",
        operatingHours: { open: "06:00", close: "23:00" },
        taxProfile: { vat: 5, serviceCharge: 5 }
      });
      await defaultOutlet.save();
      console.log("✅ Created Default Outlet: 'Main Restaurant'");
    } else {
      console.log("ℹ️ Found existing Default Outlet.");
    }

    const defaultOutletId = defaultOutlet._id;

    // 2. Migrate existing users that don't have an outlet assigned
    const usersToUpdate = await User.updateMany(
      { outlet: { $exists: false } },
      { $set: { outlet: defaultOutletId } }
    );
    console.log(`✅ Updated ${usersToUpdate.modifiedCount} users to default outlet.`);


    // 4. Migrate existing orders that don't have an outlet assigned
    const ordersToUpdate = await Order.updateMany(
      { outlet: { $exists: false } },
      { $set: { outlet: defaultOutletId } }
    );
    console.log(`✅ Updated ${ordersToUpdate.modifiedCount} orders to default outlet.`);

    // 5. Ensure an Admin user exists
    const adminEmail = "admin@test.com";
    let adminUser = await User.findOne({ email: adminEmail });
    if (!adminUser) {
      // Create admin user
      adminUser = new User({
        name: "Resort Admin",
        username: "admin",
        email: adminEmail,
        phone: 1234567890,
        password: "password123", // Will be hashed by userSchema.pre('save')
        role: adminRole._id,
        outlet: defaultOutletId
      });
      await adminUser.save();
      console.log(`✅ Created default Admin account: ${adminEmail} / password123`);
    } else {
      console.log(`ℹ️ Admin user '${adminEmail}' already exists.`);
    }


    const Category = require("./models/categoryModel");
    const MenuItem = require("./models/menuItemModel");
    
    // 6. Seed Categories and Menu Items
    const menuData = [
      {
        name: "Starters", bgColor: "#b73e3e", icon: "🍲", items: [
          { name: "Momo (Dumplings)", price: 200, dietaryTags: "Non-Vegetarian", image: "/uploads/menu/momo.jpg" },
          { name: "Chicken Sekuwa", price: 350, dietaryTags: "Non-Vegetarian", image: "/uploads/menu/chicken_sekuwa.jpg" },
          { name: "Chatamari", price: 250, dietaryTags: "Non-Vegetarian", image: "/uploads/menu/chatamari.jpg" },
          { name: "Sel Roti Set", price: 150, dietaryTags: "Vegetarian", image: "/uploads/menu/sel_roti.jpg" },
          { name: "Paneer Tikka", price: 250, dietaryTags: "Vegetarian" },
          { name: "Chicken Tikka", price: 300, dietaryTags: "Non-Vegetarian" },
          { name: "Tandoori Chicken", price: 350, dietaryTags: "Non-Vegetarian" },
          { name: "Samosa", price: 100, dietaryTags: "Vegetarian" },
          { name: "Aloo Tikki", price: 120, dietaryTags: "Vegetarian" },
          { name: "Hara Bhara Kebab", price: 220, dietaryTags: "Vegetarian" }
        ]
      },
      {
        name: "Main Course", bgColor: "#5b45b0", icon: "🍛", items: [
          { name: "Thakali Thali Set", price: 600, dietaryTags: "Non-Vegetarian", image: "/uploads/menu/thakali_thali.jpg" },
          { name: "Nepali Dal Bhat Set", price: 400, dietaryTags: "Non-Vegetarian", image: "/uploads/menu/dal_bhat.jpg" },
          { name: "Dhindo Set", price: 500, dietaryTags: "Non-Vegetarian", image: "/uploads/menu/dhindo.jpg" },
          { name: "Newari Khaja Set (Samay Baji)", price: 450, dietaryTags: "Non-Vegetarian", image: "/uploads/menu/newari_khaja_set.jpg" },
          { name: "Butter Chicken", price: 400, dietaryTags: "Non-Vegetarian" },
          { name: "Paneer Butter Masala", price: 350, dietaryTags: "Vegetarian" },
          { name: "Chicken Biryani", price: 450, dietaryTags: "Non-Vegetarian" },
          { name: "Dal Makhani", price: 180, dietaryTags: "Vegetarian" },
          { name: "Kadai Paneer", price: 300, dietaryTags: "Vegetarian" },
          { name: "Rogan Josh", price: 500, dietaryTags: "Non-Vegetarian" }
        ]
      },
      {
        name: "Beverages", bgColor: "#7f167f", icon: "🍹", items: [
          { name: "Lemon Tea", price: 100, prepStation: "Bar", image: "/uploads/menu/lemon_tea.jpg" },
          { name: "Pineapple Juice", price: 150, prepStation: "Bar", image: "/uploads/menu/pineapple_juice.jpg" },
          { name: "Mint Mojito", price: 200, prepStation: "Bar", image: "/uploads/menu/mint_mojito.jpg" },
          { name: "Orange Juice", price: 150, prepStation: "Bar", image: "/uploads/menu/orange_juice.jpg" },
          { name: "Black Coffee", price: 120, prepStation: "Bar", image: "/uploads/menu/black_coffee.jpg" },
          { name: "Masala Chai", price: 50, prepStation: "Bar", image: "/uploads/menu/masala_chai.jpg" },
          { name: "Sweet Lassi", price: 120, prepStation: "Bar", image: "/uploads/menu/lassi.jpg" },
          { name: "Mineral Water", price: 50, prepStation: "Bar", image: "/uploads/menu/water.jpg" },
          { name: "Butter Tea (Suja)", price: 80, prepStation: "Bar", image: "/uploads/menu/clay_cup.jpg" },
          { name: "Lemon Soda", price: 80, prepStation: "Bar" },
          { name: "Mango Lassi", price: 120, prepStation: "Bar" },
          { name: "Cold Coffee", price: 150, prepStation: "Bar" },
          { name: "Fresh Lime Water", price: 60, prepStation: "Bar" },
          { name: "Iced Tea", price: 100, prepStation: "Bar" }
        ]
      },
      {
        name: "Soups", bgColor: "#735f32", icon: "🍜", items: [
          { name: "Tomato Soup", price: 120, dietaryTags: "Vegetarian" },
          { name: "Sweet Corn Soup", price: 130, dietaryTags: "Vegetarian" },
          { name: "Hot & Sour Soup", price: 140, dietaryTags: "Vegetarian" },
          { name: "Chicken Clear Soup", price: 160, dietaryTags: "Non-Vegetarian" },
          { name: "Mushroom Soup", price: 150, dietaryTags: "Vegetarian" },
          { name: "Lemon Coriander Soup", price: 110, dietaryTags: "Vegetarian" }
        ]
      },
      {
        name: "Desserts", bgColor: "#1d2569", icon: "🍰", items: [
          { name: "Gulab Jamun", price: 100, dietaryTags: "Vegetarian", prepStation: "Dessert" },
          { name: "Kulfi", price: 150, dietaryTags: "Vegetarian", prepStation: "Dessert" },
          { name: "Chocolate Lava Cake", price: 250, dietaryTags: "Vegetarian", prepStation: "Dessert" },
          { name: "Ras Malai", price: 180, dietaryTags: "Vegetarian", prepStation: "Dessert" }
        ]
      },
      {
        name: "Pizzas", bgColor: "#285430", icon: "🍕", items: [
          { name: "Margherita Pizza", price: 350, dietaryTags: "Vegetarian" },
          { name: "Veg Supreme Pizza", price: 400, dietaryTags: "Vegetarian" },
          { name: "Pepperoni Pizza", price: 450, dietaryTags: "Non-Vegetarian" }
        ]
      },
      {
        name: "Alcoholic Drinks", bgColor: "#b73e3e", icon: "🍺", items: [
          { name: "Khukri Rum", price: 1500, prepStation: "Bar", image: "/uploads/menu/khukri_rum.jpg" },
          { name: "Old Durbar Whisky", price: 2000, prepStation: "Bar", image: "/uploads/menu/old_durbar.jpg" },
          { name: "Arna Premium Lager", price: 400, prepStation: "Bar", image: "/uploads/menu/arna_beer.jpg" },
          { name: "Gorkha Premium Lager", price: 350, prepStation: "Bar", image: "/uploads/menu/gorkha_beer.jpg" },
          { name: "Nepal Ice Premium Lager", price: 350, prepStation: "Bar", image: "/uploads/menu/nepal_ice_beer.jpg" },
          { name: "Tongba", price: 600, prepStation: "Bar", image: "/uploads/menu/tongba_vessel.jpg" },
          { name: "Chhaang", price: 400, prepStation: "Bar", image: "/uploads/menu/chhaang_earthen.jpg" },
          { name: "Local Raksi", price: 300, prepStation: "Bar", image: "/uploads/menu/raksi.jpg" },
          { name: "Newari Aila", price: 500, prepStation: "Bar", image: "/uploads/menu/aila_brass.jpg" },
          { name: "Traditional Aila (Pitcher)", price: 800, prepStation: "Bar", image: "/uploads/menu/brass_pitcher.jpg" },
          { name: "Whiskey", price: 500, prepStation: "Bar" },
          { name: "Vodka", price: 450, prepStation: "Bar" },
          { name: "Tequila", price: 600, prepStation: "Bar" },
          { name: "Cocktail", price: 400, prepStation: "Bar" }
        ]
      },
      {
        name: "Salads", bgColor: "#5b45b0", icon: "🥗", items: [
          { name: "Caesar Salad", price: 200, dietaryTags: "Vegetarian" },
          { name: "Greek Salad", price: 250, dietaryTags: "Vegetarian" },
          { name: "Fruit Salad", price: 150, dietaryTags: "Vegetarian" },
          { name: "Chicken Salad", price: 300, dietaryTags: "Non-Vegetarian" },
          { name: "Tuna Salad", price: 350, dietaryTags: "Non-Vegetarian" }
        ]
      }
    ];

    for (const catData of menuData) {
      let category = await Category.findOne({ name: catData.name, outlet: defaultOutletId });
      if (!category) {
        category = await Category.create({
          name: catData.name,
          bgColor: catData.bgColor,
          icon: catData.icon,
          outlet: defaultOutletId
        });
      }

      for (const itemData of catData.items) {
        let menuItem = await MenuItem.findOne({ name: itemData.name, outlet: defaultOutletId });
        if (!menuItem) {
          await MenuItem.create({
            name: itemData.name,
            price: itemData.price,
            dietaryTags: itemData.dietaryTags || "None",
            prepStation: itemData.prepStation || "Kitchen",
            categoryId: category._id,
            outlet: defaultOutletId,
            image: itemData.image || ""
          });
        } else if (itemData.image && !menuItem.image) {
          menuItem.image = itemData.image;
          await menuItem.save();
        }
      }
    }
    console.log(`✅ Seeded ${menuData.length} menu categories and their items for default outlet.`);

    console.log("🎉 Database seeding and migration completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding/Migration failed:", error);
    process.exit(1);
  }
};

seedDatabase();

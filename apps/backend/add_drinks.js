require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('./models/categoryModel');
const MenuItem = require('./models/menuItemModel');
const Outlet = require('./models/outletModel');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
    try {
        console.log("Connected to DB");
        let defaultOutlet = await Outlet.findOne({ name: "Main Restaurant" });
        if (!defaultOutlet) {
            console.log("No default outlet found!");
            process.exit(1);
        }
        
        let beverageCategory = await Category.findOne({ name: 'Alcoholic Drinks' });
        if (!beverageCategory) {
            beverageCategory = new Category({ name: 'Alcoholic Drinks', bgColor: '#b73e3e', icon: '🍺', outlet: defaultOutlet._id });
            await beverageCategory.save();
            console.log('Created Alcoholic Drinks category');
        }

        const items = [
            {
                name: 'Khukri Rum',
                price: 1500,
                prepStation: 'Bar',
                categoryId: beverageCategory._id,
                outlet: defaultOutlet._id,
                image: '/uploads/menu/khukri_rum.jpg',
                isAvailable: true
            },
            {
                name: 'Arna Premium Lager',
                price: 400,
                prepStation: 'Bar',
                categoryId: beverageCategory._id,
                outlet: defaultOutlet._id,
                image: '/uploads/menu/arna_beer.jpg',
                isAvailable: true
            },
            {
                name: 'Gorkha Premium Lager',
                price: 350,
                prepStation: 'Bar',
                categoryId: beverageCategory._id,
                outlet: defaultOutlet._id,
                image: '/uploads/menu/gorkha_beer.jpg',
                isAvailable: true
            },
            {
                name: 'Nepal Ice Premium Lager',
                price: 350,
                prepStation: 'Bar',
                categoryId: beverageCategory._id,
                outlet: defaultOutlet._id,
                image: '/uploads/menu/nepal_ice_beer.jpg',
                isAvailable: true
            },
            {
                name: 'Chhaang (Tongba)',
                price: 500,
                prepStation: 'Bar',
                categoryId: beverageCategory._id,
                outlet: defaultOutlet._id,
                image: '/uploads/menu/chhaang.jpg',
                isAvailable: true
            }
        ];

        for (const item of items) {
            const existing = await MenuItem.findOne({ name: item.name, outlet: defaultOutlet._id });
            if (!existing) {
                await MenuItem.create(item);
                console.log(`Created ${item.name}`);
            } else {
                existing.image = item.image;
                await existing.save();
                console.log(`Updated ${item.name} with image`);
            }
        }
    } catch (e) {
        console.error(e);
    } finally {
        process.exit(0);
    }
});

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pos-db';
const BACKUP_DIR = path.join(__dirname, '../../../../pos-backups');

async function backupDatabase() {
    try {
        console.log('[BACKUP] Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('[BACKUP] Connected successfully.');

        if (!fs.existsSync(BACKUP_DIR)) {
            fs.mkdirSync(BACKUP_DIR, { recursive: true });
        }

        const dateStr = new Date().toISOString().replace(/:/g, '-').split('.')[0];
        const backupPath = path.join(BACKUP_DIR, `backup-${dateStr}.json.gz`);

        const collections = await mongoose.connection.db.collections();
        const backupData = {};

        for (let collection of collections) {
            const data = await collection.find({}).toArray();
            backupData[collection.collectionName] = data;
        }

        console.log(`[BACKUP] Compressing and saving ${Object.keys(backupData).length} collections...`);
        
        const jsonStr = JSON.stringify(backupData);
        const compressed = zlib.gzipSync(jsonStr);
        fs.writeFileSync(backupPath, compressed);

        console.log(`[BACKUP] Success! Backup securely saved to: ${backupPath}`);
    } catch (err) {
        console.error('[BACKUP] Failed:', err);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}

backupDatabase();

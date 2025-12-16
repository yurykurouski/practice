import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

const sqlConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    server: process.env.DB_SERVER,
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    },
    options: {
        encrypt: true,
        trustServerCertificate: false // change to true for local dev / self-signed certs
    }
};

const DEVICES_COUNT = 20;

const adjectives = ['Super', 'Ultra', 'Mega', 'Hyper', 'Smart', 'Eco', 'Pro', 'Max'];
const nouns = ['Widget', 'Gadget', 'Thingamajig', 'Doohickey', 'Device', 'Machine', 'Bot', 'System'];

function getRandomElement(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateDeviceName() {
    return `${getRandomElement(adjectives)} ${getRandomElement(nouns)} ${getRandomInt(100, 999)}`;
}

async function seedDatabase() {
    let pool;
    try {
        console.log('Connecting to database...');
        pool = await sql.connect(sqlConfig);

        console.log('Clearing existing data...');
        // Delete in reverse order of FK dependencies
        await pool.request().query('DELETE FROM Warranty');
        await pool.request().query('DELETE FROM Basket');
        await pool.request().query('DELETE FROM [Order]'); // Order is a reserved keyword
        await pool.request().query('DELETE FROM Device');

        console.log('Seeding Devices...');
        const skus = [];
        for (let i = 0; i < DEVICES_COUNT; i++) {
            const sku = `SKU-${getRandomInt(10000, 99999)}`;
            skus.push(sku);
            const name = generateDeviceName();
            const description = `This is a ${name}, capable of amazing things.`;
            const image = `https://picsum.photos/seed/${sku}/200/300`;

            await pool.request()
                .input('sku', sql.NVarChar, sku)
                .input('name', sql.NVarChar, name)
                .input('description', sql.NVarChar, description)
                .input('image', sql.NVarChar, image)
                .query('INSERT INTO Device (sku, name, description, image) VALUES (@sku, @name, @description, @image)');
        }
        console.log(`Inserted ${DEVICES_COUNT} devices.`);

        console.log('Seeding Baskets...');
        for (let i = 0; i < 10; i++) {
            const sku = getRandomElement(skus);
            const price = getRandomInt(10, 1000) + 0.99;
            const userId = `User-${getRandomInt(1, 5)}`;

            await pool.request()
                .input('sku', sql.NVarChar, sku)
                .input('price', sql.Decimal(10, 2), price)
                .input('userId', sql.NVarChar, userId)
                .query('INSERT INTO Basket (sku, price, userId) VALUES (@sku, @price, @userId)');
        }
        console.log('Inserted mock baskets.');

        console.log('Seeding Orders and Warranties...');
        for (let i = 0; i < 15; i++) {
            const sku = getRandomElement(skus);
            const price = getRandomInt(10, 1000) + 0.99;
            const userId = `User-${getRandomInt(1, 10)}`;
            const status = getRandomElement(['Pending', 'Shipped', 'Delivered', 'Cancelled']);

            // Insert Order
            const orderResult = await pool.request()
                .input('sku', sql.NVarChar, sku)
                .input('price', sql.Decimal(10, 2), price)
                .input('userId', sql.NVarChar, userId)
                .input('status', sql.NVarChar, status)
                .query('INSERT INTO [Order] (sku, price, userID, status) OUTPUT INSERTED.orderID VALUES (@sku, @price, @userId, @status)');

            const orderId = orderResult.recordset[0].orderID;

            // Randomly add warranty
            if (Math.random() > 0.3) {
                const wStatus = getRandomElement(['Active', 'Expired', 'Claimed']);
                await pool.request()
                    .input('orderID', sql.Int, orderId)
                    .input('status', sql.NVarChar, wStatus)
                    .input('item1', sql.NVarChar, 'Standard Coverage')
                    .input('item2', sql.NVarChar, Math.random() > 0.5 ? 'Accidental Damage' : null)
                    .input('item3', sql.NVarChar, null)
                    .query('INSERT INTO Warranty (orderID, status, item1, item2, item3) VALUES (@orderID, @status, @item1, @item2, @item3)');
            }
        }
        console.log('Inserted mock orders and warranties.');

        console.log('Seeding completed successfully!');

    } catch (err) {
        console.error('Error seeding database:', err);
    } finally {
        if (pool) {
            try {
                await pool.close();
            } catch (err) {
                console.error("Error closing connection", err);
            }
        }
    }
}

seedDatabase();

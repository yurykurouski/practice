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
        trustServerCertificate: false
    }
};

async function verifyData() {
    let pool;
    try {
        console.log('Connecting to database...');
        pool = await sql.connect(sqlConfig);

        console.log('\n--- Table Counts ---');
        const counts = await pool.query(`
        SELECT 
            (SELECT COUNT(*) FROM Device) as Devices,
            (SELECT COUNT(*) FROM Basket) as Baskets,
            (SELECT COUNT(*) FROM [Order]) as Orders,
            (SELECT COUNT(*) FROM Warranty) as Warranties
    `);
        console.table(counts.recordset);

        console.log('\n--- Recent Orders with Warranties (JOIN) ---');
        const orders = await pool.query(`
        SELECT TOP 5 
            o.orderID, 
            o.status as OrderStatus, 
            w.status as WarrantyStatus,
            d.name as DeviceName,
            o.price
        FROM [Order] o
        LEFT JOIN Warranty w ON o.orderID = w.orderID
        JOIN Device d ON o.sku = d.sku
        ORDER BY o.orderID DESC
    `);
        console.table(orders.recordset);

        console.log('\n--- Sample Devices ---');
        const devices = await pool.query('SELECT TOP 3 sku, name, description FROM Device');
        console.table(devices.recordset);

    } catch (err) {
        console.error('Error verifying data:', err);
    } finally {
        if (pool) {
            await pool.close();
        }
    }
}

verifyData();

import sql from 'mssql';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
        encrypt: true, // for Azure
        trustServerCertificate: false // change to true for local dev / self-signed certs
    }
};

async function executeSchema() {
    try {
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        console.log('Connecting to database...');
        // make sure that any items are correctly URL encoded in the connection string
        await sql.connect(sqlConfig);

        console.log('Executing schema...');
        // Identify distinct commands by GO or simply execute the whole block if T-SQL allows multiple statements
        // mssql query can handle multiple statements usually.
        const result = await sql.query(schemaSql);

        console.log('Schema executed successfully.');
        console.log(result);
    } catch (err) {
        console.error('Error executing schema:', err);
    } finally {
        try {
            await sql.close();
        } catch (err) {
            console.error("Error closing connection", err);
        }
    }
}

executeSchema();

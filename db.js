const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'handover_user',
    password: process.env.DB_PASSWORD || 'handover_pass',
    database: process.env.DB_NAME || 'handover_db',
    port: parseInt(process.env.DB_PORT || '3306'),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function initDB() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Connected to MySQL Database successfully');
        
        const createTableSQL = `
        CREATE TABLE IF NOT EXISTS handovers (
            id INT AUTO_INCREMENT PRIMARY KEY,
            handover_date DATE NOT NULL,
            category ENUM('Deployment', 'NCM OPS', 'Service Request', 'Other') NOT NULL,
            name VARCHAR(255) NOT NULL,
            sop_mop_link TEXT NULL,
            activity_link TEXT NULL,
            environment ENUM('Production', 'Piloting') NULL,
            pic_phone VARCHAR(20) NOT NULL,
            description TEXT NOT NULL,
            teams_link VARCHAR(255) NULL,
            shift ENUM('Shift 1', 'Shift 2', 'Shift 3') NOT NULL,
            status ENUM('pending', 'onprogress', 'done', 'cancel') DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );`;

        await connection.query(createTableSQL);
        console.log('✅ Handovers table checked / created successfully');
        connection.release();
    } catch (err) {
        console.error('⚠️ MySQL Connection / Migration Error:', err.message);
    }
}

// Automatically init DB on import
initDB();

module.exports = pool;

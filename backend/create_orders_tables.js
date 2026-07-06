require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
  const cfg = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'mysterypop'
  };

  let conn;
  try {
    conn = await mysql.createConnection(cfg);
    console.log('Connected to DB, creating orders tables if not present...');

    const createOrders = `
      CREATE TABLE IF NOT EXISTS \`orders\` (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        customer_name VARCHAR(255),
        email VARCHAR(255),
        total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
        status VARCHAR(255) NOT NULL DEFAULT 'pending',
        payment_status VARCHAR(255) NOT NULL DEFAULT 'pending',
        shipping_address TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;

    const createOrderItems = `
      CREATE TABLE IF NOT EXISTS \`order_items\` (
        id INT PRIMARY KEY AUTO_INCREMENT,
        order_id INT NOT NULL,
        item_id INT NOT NULL,
        item_name VARCHAR(255) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        price DECIMAL(10,2) NOT NULL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;

    await conn.query(createOrders);
    await conn.query(createOrderItems);

    console.log('Orders tables created or already exist.');
    await conn.end();
    process.exit(0);
  } catch (err) {
    console.error('Failed to create orders tables:', err && err.message ? err.message : err);
    if (conn) await conn.end();
    process.exit(1);
  }
})();

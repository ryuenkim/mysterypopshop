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

  console.log('Connecting to MySQL %s@%s:%s (database=%s)', cfg.user, cfg.host, cfg.port, cfg.database);

  let conn;
  try {
    conn = await mysql.createConnection(cfg);

    // Add column if not exists (MySQL 8+ supports IF NOT EXISTS)
    const addColSql = `ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(255) NULL;`;
    console.log(addColSql);
    await conn.query(addColSql);

    // Try to add a unique index if it doesn't exist, but do NOT fail the script if the
    // server rejects the index (common when the table already has too many keys).
    try {
      const [rows] = await conn.query("SHOW INDEX FROM users WHERE Column_name = 'username' AND Non_unique = 0");
      if (!rows || rows.length === 0) {
        console.log('Attempting to add unique index on users.username');
        await conn.query('ALTER TABLE users ADD UNIQUE INDEX username_unique (username);');
        console.log('Unique index added on users.username');
      } else {
        console.log('Unique index on users.username already exists');
      }
    } catch (indexErr) {
      console.warn('Could not create unique index for users.username:', indexErr.message || indexErr);
      console.warn('The username column has been created; you can create the unique index later after cleaning up redundant indexes.');
    }

    console.log('Done.');
    await conn.end();
    process.exit(0);
  } catch (err) {
    console.error('Failed:', err && err.message ? err.message : err);
    if (conn) await conn.end();
    process.exit(1);
  }
})();

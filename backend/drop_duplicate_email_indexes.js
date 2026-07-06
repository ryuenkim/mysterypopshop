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

    // Create a timestamped backup table
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const ts = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const backupTable = `users_backup_${ts}`;
    console.log('Creating backup table', backupTable);
    await conn.query(`CREATE TABLE \`${backupTable}\` LIKE users;`);
    await conn.query(`INSERT INTO \`${backupTable}\` SELECT * FROM users;`);
    console.log('Backup created:', backupTable);

    // List indexes
    const [rows] = await conn.query('SHOW INDEX FROM users;');
    const indexGroups = {};
    rows.forEach(r => {
      const key = r.Key_name || '(NULL)';
      if (!indexGroups[key]) indexGroups[key] = [];
      indexGroups[key].push(r.Column_name);
    });

    // Find indexes starting with 'email' (but keep exactly 'email')
    const toDrop = Object.keys(indexGroups).filter(k => /^email(_|\d).*$/i.test(k) || (/^email_\d+$/i.test(k))).filter(k => k !== 'email');

    if (!toDrop.length) {
      console.log('No duplicate email_* indexes found to drop.');
      await conn.end();
      process.exit(0);
    }

    console.log('Indexes to drop:', toDrop.join(', '));

    // Drop indexes in a single ALTER statement if possible
    try {
      const dropClauses = toDrop.map(n => `DROP INDEX \`${n}\``).join(', ');
      const sql = `ALTER TABLE \`users\` ${dropClauses};`;
      console.log('Running:', sql);
      await conn.query(sql);
      console.log('Dropped indexes successfully.');
    } catch (err) {
      console.warn('Batch drop failed, trying one-by-one:', err.message || err);
      for (const idx of toDrop) {
        try {
          console.log('Dropping index', idx);
          await conn.query(`ALTER TABLE users DROP INDEX \`${idx}\``);
        } catch (e) {
          console.error('Failed to drop index', idx, e.message || e);
        }
      }
    }

    console.log('Done. Remaining indexes:');
    const [remaining] = await conn.query('SHOW INDEX FROM users;');
    const remGroups = {};
    remaining.forEach(r => {
      const key = r.Key_name || '(NULL)';
      if (!remGroups[key]) remGroups[key] = [];
      remGroups[key].push(r.Column_name);
    });
    Object.keys(remGroups).forEach(k => console.log('Index:', k, 'Columns:', remGroups[k].join(', ')));

    await conn.end();
    process.exit(0);
  } catch (err) {
    console.error('Failed:', err && err.message ? err.message : err);
    if (conn) await conn.end();
    process.exit(1);
  }
})();

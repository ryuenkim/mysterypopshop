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
    const [rows] = await conn.query("SHOW INDEX FROM users;");
    if (!rows || rows.length === 0) {
      console.log('No indexes found or table does not exist.');
    } else {
      console.log(`Found ${rows.length} index entries (each column of a composite index shows as one row).`);
      const groups = {};
      rows.forEach(r => {
        const key = r.Key_name || '(NULL)';
        if (!groups[key]) groups[key] = [];
        groups[key].push({ Column_name: r.Column_name, Non_unique: r.Non_unique, Seq_in_index: r.Seq_in_index });
      });
      Object.keys(groups).forEach(k => {
        console.log(`\nIndex: ${k}`);
        console.log(`  Unique: ${groups[k][0].Non_unique === 0 ? 'yes' : 'no'}`);
        console.log('  Columns: ' + groups[k].sort((a,b)=>a.Seq_in_index-b.Seq_in_index).map(x => x.Column_name).join(', '));
      });
    }
    await conn.end();
    process.exit(0);
  } catch (err) {
    console.error('Failed to list indexes:', err && err.message ? err.message : err);
    if (conn) await conn.end();
    process.exit(1);
  }
})();

require('dotenv').config();
const bcrypt = require('bcrypt');
const { sequelize } = require('./config/database');
const db = require('./models');
const app = require('./app');

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await sequelize.authenticate();
    if (process.env.SKIP_DB_SYNC === 'true') {
      console.log('Database connected. Skipping sequelize.sync because SKIP_DB_SYNC=true');
    } else {
      await sequelize.sync({ alter: true });
      console.log('Database connected and tables synced.');
    }

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    const existingAdmin = await db.User.findOne({ where: { email: adminEmail } });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await db.User.create({ name: 'Admin', email: adminEmail, password: hashedPassword, role: 'admin', is_active: true });
      console.log(`Created default admin user: ${adminEmail}`);
    }
  } catch (error) {
    console.warn('Database connection failed. Starting server without DB sync:', error.message);
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start();

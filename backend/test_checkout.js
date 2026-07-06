require('dotenv').config();
const fetch = global.fetch || require('node-fetch');

(async () => {
  const API_BASE = process.env.API_BASE || 'http://localhost:3000/api';
  const LOGIN_USER = process.env.TEST_USER || process.env.ADMIN_EMAIL || 'admin@example.com';
  const LOGIN_PASS = process.env.TEST_PASS || process.env.ADMIN_PASSWORD || 'admin123';

  console.log('Using API_BASE=', API_BASE);
  try {
    console.log('Logging in as', LOGIN_USER);
    const loginResp = await fetch(`${API_BASE}/users/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: LOGIN_USER, password: LOGIN_PASS })
    });
    const loginJson = await loginResp.json();
    if (!loginJson.success) {
      console.error('Login failed:', loginJson);
      process.exit(1);
    }
    const token = loginJson.data.token;
    console.log('Logged in. Token length:', (token||'').length);

    console.log('Fetching items...');
    const itemsRes = await fetch(`${API_BASE}/items`, { headers: { Authorization: `Bearer ${token}` } });
    const itemsJson = await itemsRes.json();
    if (!itemsJson.success || !Array.isArray(itemsJson.data)) {
      console.error('Failed to fetch items:', itemsJson);
      process.exit(1);
    }
    const items = itemsJson.data;
    if (!items.length) {
      console.error('No items available to purchase.');
      process.exit(1);
    }

    // pick first item with stock>0 if available
    let item = items.find(i => Number(i.stock) > 0) || items[0];
    console.log('Selected item id=', item.id, 'name=', item.name, 'stock=', item.stock);

    const cart = [{ id: item.id, price: Number(item.price||0), qty: 1 }];
    console.log('Submitting checkout for cart:', cart);

    const checkoutRes = await fetch(`${API_BASE}/checkout`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ cart, shippingAddress: 'Test Address' })
    });
    const checkoutJson = await checkoutRes.json();
    console.log('Checkout response:', JSON.stringify(checkoutJson, null, 2));

    if (checkoutJson.success) {
      console.log('Checkout successful. Order id:', checkoutJson.data?.order?.id);
    } else {
      console.error('Checkout failed.');
    }

    // Fetch user's orders
    const ordersRes = await fetch(`${API_BASE}/orders`, { headers: { Authorization: `Bearer ${token}` } });
    const ordersJson = await ordersRes.json();
    console.log('User orders:', JSON.stringify(ordersJson, null, 2));

  } catch (err) {
    console.error('Test failed:', err && err.message ? err.message : err);
    process.exit(1);
  }
})();

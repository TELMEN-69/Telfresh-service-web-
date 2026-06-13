import fs from 'fs';

const { email, password } = JSON.parse(fs.readFileSync('tmp/admin_login.json', 'utf8'));

const loginRes = await fetch('http://localhost:3002/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});

const loginJson = await loginRes.json();
const token = loginJson?.data?.token;

if (!token) {
  console.log(JSON.stringify({ loginStatus: loginRes.status, loginJson }, null, 2));
  process.exit(1);
}

const promosRes = await fetch('http://localhost:3002/api/admin/promotions', {
  headers: { Authorization: `Bearer ${token}` },
});

const text = await promosRes.text();
console.log(JSON.stringify({ status: promosRes.status, body: text }, null, 2));

const base = 'http://localhost:3003/api';

async function main() {
  const loginRes = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@telfresh.com', password: 'Admin123!' }),
  });

  const login = await loginRes.json();
  const token = login?.data?.token;
  if (!token) {
    console.error('Login failed', login);
    process.exit(1);
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const paths = [
    '/admin/dashboard',
    '/admin/reports',
    '/admin/settings',
    '/admin/advertisements',
    '/analytics/dashboard',
    '/analytics/categories',
    '/analytics/services',
    '/analytics/engagement',
    '/analytics/recommendations',
    '/analytics/bookings',
  ];

  for (const path of paths) {
    const res = await fetch(`${base}${path}`, { headers });
    const text = await res.text();
    console.log(`### ${path} STATUS=${res.status}`);
    console.log(text.slice(0, 2000));
    console.log('');
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

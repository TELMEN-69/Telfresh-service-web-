const baseUrl = 'http://localhost:3001';
const loginPayload = { email: 'admin@telfresh.com', password: 'Admin123!' };
const teamBusinessId = '11111111-1111-1111-1111-111111111111';

async function main() {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(loginPayload),
  });

  const loginJson = await loginRes.json().catch(() => ({}));
  if (!loginRes.ok) {
    console.log('LOGIN_HTTP_STATUS', loginRes.status);
    console.log('LOGIN_BODY', loginJson);
    process.exit(1);
  }

  const token = loginJson?.data?.token;
  if (typeof token !== 'string' || token.length === 0) {
    console.log('TOKEN_MISSING');
    console.log('LOGIN_BODY', loginJson);
    process.exit(1);
  }

  const teamRes = await fetch(`${baseUrl}/api/team/${teamBusinessId}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });

  const teamText = await teamRes.text();
  console.log('TEAM_HTTP_STATUS', teamRes.status);
  console.log('TEAM_BODY', teamText);
}

main().catch((e) => {
  console.error('ERROR', e && (e.stack || e.message) ? (e.stack || e.message) : String(e));
  process.exit(1);
});

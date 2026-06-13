const fetch = require('node-fetch');

const BASE_URL = process.env.AUTH_TEST_BASE_URL || 'http://localhost:3001';

async function printResponse(label, response) {
  console.log(`\n=== ${label} ===`);
  console.log(`Status: ${response.status} ${response.statusText}`);
  console.log(`OK: ${response.ok}`);
  const data = await response.json();
  console.log('Response JSON:', JSON.stringify(data, null, 2));
  return data;
}

async function testAuth() {
  try {
    console.log(`Base URL: ${BASE_URL}`);

    console.log('\nRequest: POST /api/auth/login');
    const loginResponse = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'john@example.com',
        password: 'password123',
      }),
    });

    const loginData = await printResponse('Login', loginResponse);

    if (loginData.success && loginData.data && loginData.data.token) {
      console.log('\nJWT Token (truncated):', `${loginData.data.token.slice(0, 25)}...`);
      console.log('Request: GET /api/recommendations');
      const recommendationsResponse = await fetch(`${BASE_URL}/api/recommendations?limit=3`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${loginData.data.token}`,
          'Content-Type': 'application/json',
        },
      });

      await printResponse('Recommendations', recommendationsResponse);
    } else {
      console.log('Login did not return a token; skipping protected request.');
    }

    console.log('\nRequest: GET /api/auth/verify-role');
    if (loginData.success && loginData.data && loginData.data.token) {
      const verifyRoleResponse = await fetch(`${BASE_URL}/api/auth/verify-role`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${loginData.data.token}`,
          'Content-Type': 'application/json',
        },
      });

      await printResponse('Verify Role', verifyRoleResponse);
    }
  } catch (error) {
    console.error('Test failed:', error.message);
    process.exitCode = 1;
  }
}

testAuth();

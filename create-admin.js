async function createAdminUser() {
  try {
    const response = await fetch('http://localhost:3001/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Admin User',
        email: 'admin@telfresh.com',
        password: 'Admin123!',
        role: 'admin'
      }),
    });

    const data = await response.json();
    console.log('Admin user created:', data);
  } catch (error) {
    console.error('Error creating admin user:', error.message);
  }
}

createAdminUser();
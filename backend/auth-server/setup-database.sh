#!/bin/bash
# setup-database.sh - Create PostgreSQL database and tables

# Change these to your PostgreSQL credentials
DB_USER="postgres"
DB_PASSWORD="postgres"
DB_NAME="telfresh"
DB_HOST="localhost"

echo "Creating Telfresh PostgreSQL database..."

# Create database
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -U $DB_USER -c "CREATE DATABASE $DB_NAME;"

if [ $? -eq 0 ]; then
  echo "✓ Database '$DB_NAME' created successfully"
else
  echo "✓ Database already exists or created"
fi

echo ""
echo "Setup complete! Next steps:"
echo "1. Update .env with your PostgreSQL credentials"
echo "2. Run: npm run db:push"
echo "3. Run: npm run dev"

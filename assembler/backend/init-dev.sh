#!/bin/sh

echo "Running database migrations..."
npm run migrate:deploy

if [ ! -f /tmp/.db_seeded ]; then
  echo "First run detected. Seeding database..."
  npm run seed
  touch /tmp/.db_seeded
  echo "Database seeded successfully!"
else
  echo "Database already seeded. Skipping seed..."
fi

echo "Starting development server..."
npm run dev

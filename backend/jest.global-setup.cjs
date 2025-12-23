const { execSync } = require('child_process');

module.exports = async () => {
  console.log('Resetting test database...');
  execSync('npx prisma migrate reset --force', {
    env: process.env,
    stdio: 'inherit',
  });
  console.log('Database ready for tests');
};

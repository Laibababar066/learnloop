import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('🚀 Setting up LearnLoop Monorepo...');

// 1. Ensure .env exists
const envPath = path.resolve(process.cwd(), '.env');
const envExamplePath = path.resolve(process.cwd(), '.env.example');

if (!fs.existsSync(envPath) && fs.existsSync(envExamplePath)) {
  console.log('📄 Creating .env from .env.example...');
  fs.copyFileSync(envExamplePath, envPath);
}

const coreEnvPath = path.resolve(process.cwd(), 'packages/core/.env');
if (!fs.existsSync(coreEnvPath) && fs.existsSync(envPath)) {
  fs.copyFileSync(envPath, coreEnvPath);
}

// 2. Ensure storage folder exists
const storageDir = path.resolve(process.cwd(), 'storage');
if (!fs.existsSync(storageDir)) {
  fs.mkdirSync(storageDir, { recursive: true });
}

// 3. Try to start Docker Compose services if docker is available
try {
  console.log('🐳 Checking Docker for Postgres and MailHog containers...');
  execSync('docker compose up -d', { stdio: 'inherit' });
  console.log('   Postgres and MailHog containers are running.');
} catch {
  try {
    execSync('docker-compose up -d', { stdio: 'inherit' });
    console.log('   Postgres and MailHog containers are running.');
  } catch {
    console.log('ℹ️  Docker not available or not running. Skipping docker compose.');
    console.log('   Ensure PostgreSQL is running locally or configured in .env DATABASE_URL.');
  }
}

// 4. Install dependencies
console.log('📦 Installing workspace dependencies...');
try {
  execSync('pnpm install', { stdio: 'inherit' });
} catch (err) {
  console.error('Failed to install dependencies:', err.message);
  process.exit(1);
}

// 5. Generate Prisma Client
console.log('⚡ Generating Prisma Client in @learnloop/core...');
try {
  execSync('pnpm --filter @learnloop/core db:generate', { stdio: 'inherit' });
} catch (err) {
  console.warn('⚠️  Could not generate Prisma Client yet:', err.message);
}

// 6. Push / Migrate database & seed if DB is reachable
console.log('🗄️  Attempting database synchronization and seeding...');
try {
  execSync('pnpm --filter @learnloop/core db:push', { stdio: 'inherit' });
  console.log('🌱 Seeding database...');
  execSync('pnpm --filter @learnloop/core db:seed', { stdio: 'inherit' });
  console.log('✅ Database setup and seeded successfully!');
} catch {
  console.log('ℹ️  Database connection not ready yet. When your Postgres instance is ready, run:');
  console.log('    pnpm --filter @learnloop/core db:push');
  console.log('    pnpm --filter @learnloop/core db:seed');
}

console.log('✨ Setup complete! You can now run: pnpm dev');

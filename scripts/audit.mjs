import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('🔒 Running LearnLoop Security Audit...');

const outputDir = path.resolve(process.cwd(), 'docs/security/tool-output');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const logFile = path.join(outputDir, `audit-${timestamp}.txt`);
let fullReport = `=== LearnLoop Security Audit (${new Date().toISOString()}) ===\n\n`;

try {
  console.log('1. Checking dependency vulnerabilities (pnpm audit)...');
  const auditOutput = execSync('pnpm audit --audit-level=high', {
    encoding: 'utf-8',
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  console.log('   Dependencies clean!');
  fullReport += `--- pnpm audit ---\n${auditOutput}\n\n`;
} catch (err) {
  const output = err.stdout?.toString() || err.message;
  console.warn('   pnpm audit reported advisories or warnings (see report).');
  fullReport += `--- pnpm audit (with warnings/issues) ---\n${output}\n\n`;
}

try {
  console.log('2. Running static analysis (ESLint with eslint-plugin-security)...');
  const eslintOutput = execSync('npx eslint .', {
    encoding: 'utf-8',
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  console.log('   ESLint security rules passed!');
  fullReport += `--- ESLint Security Scan ---\n${eslintOutput}\n\n`;
} catch (err) {
  const output = err.stdout?.toString() || err.message;
  console.warn('   ESLint warnings/errors detected.');
  fullReport += `--- ESLint Security Scan (with findings) ---\n${output}\n\n`;
}

fs.writeFileSync(logFile, fullReport, 'utf-8');
console.log(`✅ Audit report written to: ${path.relative(process.cwd(), logFile)}`);

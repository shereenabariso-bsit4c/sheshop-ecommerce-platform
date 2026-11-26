// Non-destructive live-backend health and security smoke checks.
// Run: node scripts/check-api.mjs  (requires local NestJS, private .env and MySQL).
// Optional: set SHESHOP_TEST_CUSTOMER_JWT in your shell for read-only authenticated probes.
const base = process.env.SHESHOP_API_URL || 'http://localhost:3000';
const checks = [
  ['GET /', '/', 200],
  ['GET /products', '/products', 200],
  ['GET /categories', '/categories', 200],
  ['GET /cart (anonymous)', '/cart', 401],
  ['GET /orders (anonymous)', '/orders', 401],
  ['GET /users (anonymous)', '/users', 401],
];
if (process.env.SHESHOP_TEST_CUSTOMER_JWT) {
  const headers = {Authorization: `Bearer ${process.env.SHESHOP_TEST_CUSTOMER_JWT}`};
  checks.push(['GET /cart (customer)', '/cart', 200, headers], ['GET /my-orders (customer)', '/my-orders', 200, headers], ['GET /orders (customer forbidden)', '/orders', 403, headers]);
}
let failed = 0;
for (const [name, path, expected, headers = {}] of checks) {
  try {
    const response = await fetch(base + path, { headers, signal: AbortSignal.timeout(6000) });
    const passed = response.status === expected;
    console.log(`${passed ? 'PASS' : 'FAIL'}: ${name} — ${response.status} (expected ${expected})`);
    if (!passed) failed++;
  } catch (err) { failed++; console.error(`FAIL: ${name} — ${err.message}`); }
}
process.exitCode = failed ? 1 : 0;

const fs = require('fs');

const input = fs.readFileSync(0, 'utf8').trim();
if (!input) {
  console.error('Empty response from API');
  process.exit(1);
}

let payload;
try {
  payload = JSON.parse(input);
} catch (e) {
  console.error('Failed to parse JSON:', e.message);
  console.error('Raw:', input.slice(0, 500));
  process.exit(1);
}

const rec = Array.isArray(payload.data) ? payload.data : [];
const names = rec.map((r) => (r && typeof r.name === 'string' ? r.name : ''));

const has = (re) => names.some((n) => re.test(n));
const patterns = {
  buzz: /buzz cut|buzz/i,
  monthDuration: /month duration service/i,
  powerGym: /power gym pro/i,
  premiumFitnessGym: /premium fitness gym/i,
  relaxSpa: /relax spa center/i,
  elegantSalon: /elegant salon/i,
  tranquilOasis: /tranquil oasis spa/i,
  beautyBliss: /beauty bliss/i,
};

const report = Object.entries(patterns).map(([k, re]) => `${k}=${has(re) ? 'true' : 'false'}`);

console.log(`count=${names.length} | ${report.join(' ')}`);

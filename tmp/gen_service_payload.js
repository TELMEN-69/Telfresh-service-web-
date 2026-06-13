const fs = require('fs');

const locationId = 'ad5336d0-ac9a-46ee-a719-3c097cf42b68';
const categoryId = '5a42766f-4145-4707-8139-d7a279a1998c';

const repeatCount = 200000; // big enough to exceed the old ~100kb JSON limit
const base = 'a'.repeat(repeatCount);
const photo = 'data:image/png;base64,' + base;

const body = {
  name: 'Large Photos Service - curl test',
  description: 'test',
  price: 150000,
  duration: 60,
  categoryId,
  locationId,
  photos: [photo],
};

fs.writeFileSync('tmp/service_test_payload.json', JSON.stringify(body), 'utf8');
console.log('Wrote tmp/service_test_payload.json');

const base = 'http://localhost:3001/api';

async function run() {
  const healthRes = await fetch(`${base}/health`);
  const healthJson = await healthRes.json();
  console.log('health', healthJson);

  const servicesRes = await fetch(`${base}/services`);
  const servicesJson = await servicesRes.json();
  const services = servicesJson?.data?.services ?? [];
  console.log('servicesCount', services.length);

  const first = services[0];
  if (!first) {
    console.log('no services returned');
    return;
  }
  console.log('firstService', { id: first.id, businessId: first.businessId, locationId: first.locationId });

  if (first.businessId) {
    const filteredRes = await fetch(`${base}/services?businessId=${encodeURIComponent(first.businessId)}`);
    const filteredJson = await filteredRes.json();
    const filtered = filteredJson?.data?.services ?? [];
    console.log('servicesByBusinessCount', filtered.length, 'businessId', first.businessId);
  } else {
    console.log('firstService has no businessId, skipping filter test');
  }
}

run().catch((e) => {
  console.error('smoke test failed', e);
  process.exit(1);
});

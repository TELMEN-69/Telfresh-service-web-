const url = process.argv[2] || 'http://localhost:3001/api/services';

async function main() {
  const res = await fetch(url);
  const json = await res.json();

  const services =
    json?.data?.services ??
    json?.data?.data?.services ??
    json?.services ??
    (Array.isArray(json) ? json : []);

  if (!Array.isArray(services)) {
    console.log('SERVICES_NOT_ARRAY');
    console.log(JSON.stringify({ type: typeof services, keys: json && typeof json === 'object' ? Object.keys(json) : null }, null, 2));
    return;
  }

  const target = 'relax spa center';
  const norm = (v) => (v == null ? '' : String(v)).toLowerCase();

  const match = services.filter((s) => {
    const title = norm(s.title);
    const name = norm(s.name);
    const serviceName = norm(s.serviceName);
    return (
      title.includes(target) ||
      name.includes(target) ||
      serviceName.includes(target) ||
      title.includes('relax spa') ||
      name.includes('relax spa') ||
      title.includes('relax') ||
      name.includes('relax')
    );
  });

  console.log('MATCH_COUNT=' + match.length);
  const compact = match.slice(0, 20).map((s) => ({
    id: s.id,
    title: s.title,
    name: s.name,
    price: s.price,
    duration: s.duration,
    category: typeof s.category === 'string' ? s.category : s.category?.name,
    businessId: s.businessId ?? s.locationId ?? null,
    locationId: s.locationId ?? null,
    thumbnail: s.thumbnail ?? null,
  }));

  console.log(JSON.stringify(compact, null, 2));

  if (match[0]?.id) {
    console.log('FIRST_ID=' + match[0].id);
  }
}

main().catch((e) => {
  console.error('ERROR');
  console.error(e);
  process.exit(1);
});

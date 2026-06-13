const ds = require('../backend/my-web-backend/dist/data-source');
const BusinessMod = require('../backend/my-web-backend/dist/src/entities/Business');
const Business = BusinessMod.Business;

const entities = ds.AppDataSource.options?.entities ?? ds.AppDataSource.options?.entities;
console.log('DataSource entities present:', Array.isArray(entities) ? entities.length : 'NOT_ARRAY');
if (Array.isArray(entities)) {
  console.log('Entity names:', entities.map(e => e && e.name));
  console.log('Business === entityRef?', entities.some(e => e === Business));
  console.log('Business name:', Business && Business.name);
  const businessFromEntities = entities.find(e => e && e.name === 'Business');
  console.log('businessFromEntities === Business?', businessFromEntities === Business);
}

try {
  // This does not require DB init; it may be empty before initialize.
  console.log(
    'Has metadata for Business (before init):',
    typeof ds.AppDataSource.hasMetadata === 'function' ? ds.AppDataSource.hasMetadata(Business) : 'no hasMetadata fn'
  );
  console.log('Metadata count (before init):', ds.AppDataSource.entityMetadatas ? ds.AppDataSource.entityMetadatas.length : 'n/a');
} catch (e) {
  console.log('Metadata check error (pre-init):', e?.message || String(e));
}

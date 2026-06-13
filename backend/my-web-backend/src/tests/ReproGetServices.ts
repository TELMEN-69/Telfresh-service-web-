import { AppDataSource, Business } from '../../data-source';
import { Business as BusinessEntity } from '../entities/Business';
import { ServiceService } from '../services/ServiceService';

async function main() {
  try {
    await AppDataSource.initialize();
    const serviceService = new ServiceService();

    // Debug TypeORM metadata issues
    // eslint-disable-next-line no-console
    console.log('Business_import_type_from_data-source=' + typeof Business);
    // eslint-disable-next-line no-console
    console.log('Business_import_type_from_entity_file=' + typeof BusinessEntity);

    const entitiesOption = AppDataSource.options.entities as unknown;
    const entitiesArray = Array.isArray(entitiesOption) ? (entitiesOption as unknown[]) : [];

    const entityNames = entitiesArray
      .map((e) => (typeof e === 'function' ? (e as Function).name : undefined))
      .filter((n): n is string => typeof n === 'string' && n.length > 0);

    const isRegisteredByReference =
      entitiesArray.length > 0 ? entitiesArray.some((e) => e === Business) : false;

    const isRegisteredByReferenceEntity =
      entitiesArray.length > 0 ? entitiesArray.some((e) => e === BusinessEntity) : false;

    // eslint-disable-next-line no-console
    console.log('AppDataSource.options.entities_count=' + entitiesArray.length);
    // eslint-disable-next-line no-console
    console.log('AppDataSource.options.entities_names=' + entityNames.join(', '));
    // eslint-disable-next-line no-console
    console.log('Business_registered_by_ref_from_data-source=' + String(isRegisteredByReference));
    // eslint-disable-next-line no-console
    console.log(
      'Business_registered_by_ref_from_entity_file=' + String(isRegisteredByReferenceEntity)
    );
    // eslint-disable-next-line no-console
    console.log(
      'metadata_entity_names=' +
        String(AppDataSource.entityMetadatas?.map((m) => m.name).join(', '))
    );

    const services = await serviceService.getServices();
    // eslint-disable-next-line no-console
    console.log('services_count=' + services.length);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('getServices_failed');
    // eslint-disable-next-line no-console
    console.error(err);
    if (err instanceof Error) {
      // eslint-disable-next-line no-console
      console.error('stack=' + err.stack);
    }
    process.exit(1);
  } finally {
    try {
      if (AppDataSource.isInitialized) {
        await AppDataSource.destroy();
      }
    } catch {
      // ignore
    }
  }
}

void main();

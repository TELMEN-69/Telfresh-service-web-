const path = require('path');

async function main() {
  try {
    const backendDir = path.join(__dirname, '../backend/my-web-backend');
    const distDir = path.join(backendDir, 'dist');

    // Make sure dist/data-source.js loads the correct .env (it calls dotenv.config() using CWD)
    process.chdir(backendDir);

    const dataSourcePath = path.join(distDir, 'data-source');
    const businessEntityPath = path.join(distDir, 'src', 'entities', 'Business');

    const { AppDataSource } = require(dataSourcePath);
    const { Business } = require(businessEntityPath);

    console.log('Current CWD:', process.cwd());
    console.log('DB_PASSWORD type:', typeof process.env.DB_PASSWORD, 'value present:', !!process.env.DB_PASSWORD);

    console.log('Initializing AppDataSource...');
    await AppDataSource.initialize();
    console.log('Initialized.');

    const hasMetaFn = typeof AppDataSource.hasMetadata === 'function';
    console.log('hasMetadata fn:', hasMetaFn);
    if (hasMetaFn) {
      console.log('Has metadata for Business (after init):', AppDataSource.hasMetadata(Business));
    }

    const meta = AppDataSource.entityMetadatas ?? [];
    console.log('Entity metadatas length (after init):', Array.isArray(meta) ? meta.length : 'n/a');

    const businessMeta = meta.find((m) => m && m.name === 'Business');
    console.log('Business metadata found?', !!businessMeta);
    if (businessMeta) {
      console.log('Business metadata columns:', businessMeta.columns?.length ?? 'n/a');
    }

    const repo = AppDataSource.getRepository(Business);
    console.log('getRepository(Business) OK. repo target:', repo?.metadata?.target?.name);

    process.exit(0);
  } catch (e) {
    console.error(
      'Diagnostic error:',
      e && (e.stack || e.message) ? (e.stack || e.message) : String(e)
    );
    process.exit(1);
  } finally {
    try {
      // Best-effort cleanup
      const backendDir = path.join(__dirname, '../backend/my-web-backend');
      const distDir = path.join(backendDir, 'dist');
      const dataSourcePath = path.join(distDir, 'data-source');
      const { AppDataSource } = require(dataSourcePath);
      if (AppDataSource && AppDataSource.isInitialized) {
        await AppDataSource.destroy();
      }
    } catch (_) {
      // ignore
    }
  }
}

main();

// Writes postman/SKL.postman_collection.json and postman/SKL.{mock,local,live}.postman_environment.json
// (API-LAYER §7). Run from any app: `npm run postman:export` (tsx, Node). Pure builder:
// src/mocks/postman/buildCollection.ts.
import * as fs from 'fs';
import * as path from 'path';
import { buildPostmanExport } from '../src/mocks/postman/buildCollection';

async function main(): Promise<void> {
  const out = path.resolve(__dirname, '..', 'postman');
  fs.mkdirSync(out, { recursive: true });
  const { collection, environments, mocked } = await buildPostmanExport();
  const write = (file: string, data: unknown) =>
    fs.writeFileSync(path.join(out, file), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  write('SKL.postman_collection.json', collection);
  for (const [name, env] of Object.entries(environments)) {
    write(`SKL.${name}.postman_environment.json`, env);
  }
  const total = collection.item.reduce((n, f) => n + f.item.length, 0);
  console.log(`Postman: ${total} requests in ${collection.item.length} folders, ${mocked.length} with a saved example → ${out}`);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});

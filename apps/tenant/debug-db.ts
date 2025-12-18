import { getDbClient } from './lib/db';
console.log('Successfully imported lib/db');
getDbClient().then(() => console.log('Client init success')).catch(e => console.error(e));

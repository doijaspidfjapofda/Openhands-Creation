import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { buildDemoData } from '../src/data/demo-data';
import { createBackup } from '../src/domain/backup';

const dateArg = process.argv[2];
const data = buildDemoData(dateArg);
const backup = createBackup(data);
const output = resolve('public/sample-data.json');
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, `${JSON.stringify(backup, null, 2)}\n`, 'utf8');
console.log(`示例数据已写入 ${output}`);

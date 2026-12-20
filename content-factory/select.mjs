import {select} from './rank-selection.mjs';
process.stdout.write(JSON.stringify(select(process.argv[2]??'cf002'))+'\n');

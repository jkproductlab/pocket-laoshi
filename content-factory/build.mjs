import {build} from './fraction-division.mjs';
const seed=process.argv[2]??'cf001';
process.stdout.write(JSON.stringify(build(seed))+'\n');

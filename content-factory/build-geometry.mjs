import {build} from './geometry-cutout.mjs';
process.stdout.write(JSON.stringify(build(process.argv[2]??'cf002b'))+'\n');

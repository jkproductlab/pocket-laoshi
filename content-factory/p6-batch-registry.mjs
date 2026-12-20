// Static registry only, no generator imports.
const entries={
  "p6-order-of-operations": {
    "revision": 1,
    "objective": "PL-001 P5/P6 order of operations",
    "seed": "cf005",
    "count": 512,
    "sourceHash": "413fda6eda0afd7c9bde3d23812714ad6131ad0f3440e4b1122487800a22b5b2",
    "idPrefix": "cf-sg-p6-order-of-operations-v1-",
    "unit": "number"
  },
  "p6-percent-of-whole": {
    "revision": 1,
    "objective": "PL-001 P5/P6 percentage of whole",
    "seed": "cf005",
    "count": 85,
    "sourceHash": "455d3e6df1e0c526eb06819fd96547f785f77eac7c6572d0d1b31aa0758ff51d",
    "idPrefix": "cf-sg-p6-percent-of-whole-v1-",
    "unit": "number"
  },
  "p6-equivalent-ratio": {
    "revision": 1,
    "objective": "PL-001 P5/P6 equivalent ratios",
    "seed": "cf005",
    "count": 68,
    "sourceHash": "df0d63f9d34c3bff888b2c759573983fb0028316290d70bc0ac2f51895e22d9b",
    "idPrefix": "cf-sg-p6-equivalent-ratio-v1-",
    "unit": "beads"
  },
  "p6-liquid-capacity": {
    "revision": 1,
    "objective": "PL-001 P5/P6 liquid volume and capacity",
    "seed": "cf005",
    "count": 512,
    "sourceHash": "a66b0ceb8398b9b89139bb7802fee0bc40dc79e704eb084c303de5cf1059c6c8",
    "idPrefix": "cf-sg-p6-liquid-capacity-v1-",
    "unit": "ml"
  },
  "p6-arithmetic-mean": {
    "revision": 1,
    "objective": "PL-001 average of a set of data",
    "seed": "cf005",
    "count": 155,
    "sourceHash": "f07b5ff9394cf36e8ac4b065e9b49f79ce8768b4c0e1ea7ff444358a3f6feed2",
    "idPrefix": "cf-sg-p6-arithmetic-mean-v1-",
    "unit": "number"
  }
};
for(const e of Object.values(entries))Object.freeze(e);
export const batchRegistry=Object.freeze(entries);

# CF011 experimental seed lifecycle — proposed controls
Status: experimental only; not operational approval. CF009 remains frozen.

## Custody and issuance
- Generate a fresh 32-byte seed using the trusted OS CSPRNG for every issuance attempt. Fixed seeds are synthetic test fixtures only. Byte length is not proof of entropy.
- Store seeds in an access-controlled encrypted secret store, indexed by commitment and package identity; never in Git, public artifacts, logs or CI output. Separate seed custody, signing and manifest approval roles.
- Use one authoritative persistent reservation ledger across issuers. Reserve before signing; burn failed reservations. Never delete or recycle reservations. The current filesystem prototype does not enforce global uniqueness across directories.
- Provision the ledger on trusted POSIX storage, owner-only mode 0700, with trusted ancestors and no symlinks. Restrict write/delete access and audit changes. Current checks do not eliminate path races or privileged tampering.
- Allocate monotonically increasing package versions transactionally per family. Record commitment, version, signer key ID, manifest hash, issuance outcome and approval identity/time without raw seeds.
- Independently reconstruct and review the package before approving its manifest hash. Distribute the pin through trusted configuration separate from the signed package. Never derive the expected pin from received content.

## Rotation, recovery and revocation
- New issuance always uses a new seed. Rotate signing keys independently. Preserve historical seeds only for approved reconstruction/retention needs.
- On suspected exposure, suspend issuance and grading of affected packages, revoke their approval pins and relevant compromised keys, investigate, then issue a fresh version with fresh seed and independent approval.
- Restore encrypted seed records and ledger together; reconcile against an independently retained append-only issuance audit. Fail closed on rollback, missing records, duplicate commitments or uncertain state. Never restore an old ledger and resume blindly.
- Retire expired packages and destroy seeds only under approved retention policy; retain non-secret reservation tombstones and audit metadata to prevent reuse.

## Unimplemented release gates
Production secret store, role separation, transactional global ledger/version allocation, tamper-evident audit, backup/rollback recovery drills, key rotation/revocation distribution, independent approval workflow, educator validation and integration/device/security QA are required. No live keys, learner data, merge, deployment, publication or curriculum certification authorised. Current prototype is not evidence these operational controls exist.

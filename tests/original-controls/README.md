# Independent Home Assistant originals

This private test workspace builds unmodified frontend 20261028.8 with the
exact WebAwesome 3.14.0-ha.2 and tinykeys 4.0.1 dependency cohort from HA's
lock. All 35 registry integrities and the official tinykeys patch are pinned.
The product imports none of them.

The manifest pins 29 original source files, the complete dependency lock,
patch and loaded font hashes. Build aliases resolve extensionless imports to
the same public modules. The recorded compiler transpiles legacy decorators.
Capture glue sets fictional data, explicit theme/direction and local fonts.
It never replaces original control renderers. No authentication, HA connection
or household API is available. Haptics remain disabled.

`pnpm reference:check` retains strict checking and `skipLibCheck: false`.
The original `compare-node-order.ts` triggers TS7022 under TypeScript 6's
stricter inference, while HA disables `noImplicitAny`. A compiler-host-only,
full-hash-bound `ParentNode | null` annotation breaks that inference cycle.
The check requires identical emitted JavaScript with and without the type.
On-disk original bytes and the runtime build are unchanged. The manifest
records the exact exception; changed sources and weakened settings fail.

Switch, IconButton, Radio/RadioGroup row/list and Tooltip references are separate
families. Screenshots compare separate original and installed SDK pages,
with source/build/font/context identities and explicit accessibility differences.
Generated comparison screenshots are verification evidence, not replacements
for existing fixed original archives.

The official patch contains literal unified-diff context prefixes before tabs.
Keep those upstream bytes intact rather than reformatting fixture data. Generic
whitespace checks exclude `upstream/` and `patches/`; complete source/patch hashes
remain mandatory before and after the reference build.

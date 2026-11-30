# Independent Home Assistant originals

This private test workspace builds unmodified frontend 20261028.8 and the exact
WebAwesome 3.14.0-ha.2 dependency cohort from the official HA lock. All 34 package
integrities were verified against that lock. The product imports none of them.

The manifest pins complete frontend-source, lock and font hashes. The bundler
resolves HA's extensionless Lit decorator specifier to its public .js export and
transpiles legacy decorators with the recorded compiler settings. Capture glue
sets a fictional 296px card surface, explicit theme/direction and local fonts.
It does not replace the original control renderer. Haptics stay disabled; no HA
server, authentication or household API is available.

Original/candidate screenshots are generated verification evidence, not new
tracked binary archives. Existing fixed original archives remain required.
Future comparison must use separate original and installed-SDK pages and report
source/build/font/context identities and intentional accessibility differences.

The current original switch measurements are preparation evidence. A public SDK
switch and its visual/behavior acceptance remain pending until implemented.

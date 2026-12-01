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

The icon-button reference (`?family=icon-button`) adds the unmodified HA
`ha-icon-button`, `ha-button` and `ha-svg-icon` sources. Its exact extensionless
Lit directive and Web Awesome declaration specifiers resolve to the same public
modules through explicit build/typecheck aliases. The workspace now pins 16 HA
source files; its dependency lock, 34 official registry integrities and all font
bytes remain unchanged. The smoke gate checks both the original Switch and the
original IconButton with no SDK registration or external request.

Radio and radio-group references add two unmodified modules to the same frozen cohort (18 original files total). Standalone options and groups are distinct comparison families; the SDK group legend and unavailable-value recovery are documented differences.

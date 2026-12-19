# Paired registry pages against current Home Assistant

This replay accompanies `receipt.json`. It compares the exact Core archive from
`develop@77d9ca5` with Home Assistant Core 2026.12.2 and Frontend 20261125.5.
The reference is an official, disposable PyPI installation on loopback with the
Demo integration. No user instance data, session token, or original asset URL is
included. The bundled-browser matrix checks list, device detail, and editor in
English, Spanish, and Arabic. Installed Google Chrome checks the three agreed
mobile viewports with and without GPU rasterization. The PNG pairs in `samples/`
are uncropped screenshots from the actual run.

## Replay

Use Node 24, pnpm 10, Python 3.14 and `uv`. Run these commands from the repository
root in a clean checkout that still has the recorded Core archive in
`test-results/packages/vypdev-ha-ui-0.1.0.tgz`. Copy this `replay/` directory to
`work/current-registry-lab/`. It intentionally contains no session or build data.

```sh
cp -R docs/evidence/develop-registry-lab-202612/replay work/current-registry-lab
pnpm --dir work/current-registry-lab install --ignore-workspace --frozen-lockfile --ignore-scripts
uv venv work/current-registry-lab/.venv --python python3
uv pip install --python work/current-registry-lab/.venv/bin/python --no-cache 'homeassistant==2026.12.2' 'home-assistant-frontend==20261125.5'
uv pip install --python work/current-registry-lab/.venv/bin/python --no-cache -r work/current-registry-lab/demo-requirements.txt aiohasupervisor numpy -c work/current-registry-lab/.venv/lib/python3.14/site-packages/homeassistant/package_constraints.txt
```

Choose a free loopback port and write it to `work/current-registry-lab/port`.
Copy `configuration.yaml` to `work/current-registry-lab/ha-config/` and append
an `http` section with `server_host: 127.0.0.1` and that port as `server_port`.
Start the instance in a separate terminal:

```sh
work/current-registry-lab/.venv/bin/hass --config work/current-registry-lab/ha-config --skip-pip
```

When `/api/onboarding` responds, run `node work/current-registry-lab/setup-lab.mjs`
to create the synthetic operator. The disposable `session.json` contains its
access token; keep that file local. If Home Assistant prompts for confirmation
of the new HTTP port, run `node work/current-registry-lab/confirm-http.mjs`.
Keep the server running for the page matrix.

Build the example from the recorded revision using the exact packed Core:

```sh
SOURCE_REVISION=17ea600ffd371d231c9e5f46f0d0df3c53c5beb0 CORE_PACKAGE_ARCHIVE=test-results/packages/vypdev-ha-ui-0.1.0.tgz EXPECTED_CORE_PACKAGE_SHA=8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268 KIT_INSTALLATION=current-core KIT_BUILD_NAME=registry-current-matched node work/current-registry-lab/build-matched.mjs matched
```

Run the locale matrices **serially** because each changes the Demo operator's
language. Use `WIDTHS=390,412,871,1280 RESULT=matrix-es-final` for Spanish,
and `WIDTHS=390,871,1280 RESULT=matrix-en-fixed` and `RESULT=matrix-ar` for
English and Arabic. For each run, set the other values below:

```sh
ENGINE=chromium,firefox,webkit THEMES=light,dark NATIVE_LOCALE=es PACKAGE=matched KIT_DIRECTORY=registry-current-matched WAIT_LIST_SETTLED=1 WAIT_DETAIL_ARTWORK=1 WAIT_EDITOR_SETTLED=1 node work/current-registry-lab/native-locales.mjs
```

For installed Chrome, use Spanish and run each viewport separately. The normal
Chrome result uses `CHROME_CHANNEL=1`; add `SOFTWARE_RASTER=1` for the diagnostic
control. The `RESULT` names for normal Chrome are `chrome-final-390x723`,
`chrome-final-412x828`, and `chrome-final-412x514`; for software they are
`chrome-software-raster`, `chrome-software-412x828`, and
`chrome-software-412x514`. Repeat 390 × 723 normally with result name
`chrome-es-current-logo-settled` to see the GPU variability.

```sh
CHROME_CHANNEL=1 ENGINE=chromium WIDTHS=390 HEIGHT=723 THEMES=light,dark NATIVE_LOCALE=es PACKAGE=matched KIT_DIRECTORY=registry-current-matched WAIT_DETAIL_ARTWORK=1 WAIT_DETAIL_SETTLED=1 WAIT_EDITOR_SETTLED=1 KEEP_ALL=1 RESULT=chrome-final-390x723 node work/current-registry-lab/native-locales.mjs
```

The full-screen comparison decodes each PNG and compares every RGBA pixel. The
acceptance rule is peak channel difference at most 6, mean channel difference
at most 0.01, changed fraction at most 0.01, and zero alpha differences. The
editor interior is measured separately; it never replaces the full frame.
`compile-evidence.mjs` combines the named result files and copies eight
representative original PNGs into `durable/`. Its input and output directories
are fixed to `work/current-registry-lab/` for this recorded run.

## Scope

The synthetic page and fixture make the original and installed data comparable.
They do not represent authenticated Supervisor Ingress, a physical mobile
device, Companion, or a user's Home Assistant data. Same-document and iframe
journeys have separate packed behavioral evidence. The first-Tab Chip pixel
remains deferred in issue #87. VoiceOver is outside this qualification.

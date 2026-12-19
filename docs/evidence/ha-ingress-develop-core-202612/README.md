# Authenticated Ingress replay for the current develop Core

This evidence was captured on 2026-12-19 from an isolated Home Assistant OS
18.4 virtual machine on loopback. Home Assistant Core was 2026.12.2 and
Supervisor was 2026.12.4. The example addon was built from
`develop@3a7ee7b52223595cd7da08ebd14ad7b0fb44a2b6` with the exact packed
Core `0.1.0` archive SHA-256
`8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268`.
The generated addon archive SHA-256 was
`ad7181abdfede52ca071ce6e786fbff8578d7f22470563069b3f212367c361ad`.

[`ingress-chrome.json`](ingress-chrome.json) is the original sanitized browser
receipt (SHA-256 `69c4b3d46bf893ebb584aabe58d47f38fafd0bd2e55458b1c453e135175e43e4`).
[`bundle.json`](bundle.json) identifies the eight served asset hashes and addon
slug (SHA-256 `b58985e81575b4cd2101dc070cd2f01f3500bdad1d31612232d98d9fd8cddc62`).
Neither file contains a login, token or Ingress URL.

## Replay

Use a disposable checkout of that revision on macOS ARM64 with Node 24, pnpm,
the repository dependencies, installed Google Chrome and a running Docker
engine. Copy this `replay/` directory to
`work/ingress-current-core-20261219/replay/` in that checkout. Supply the
exact Core tarball at `test-results/packages/vypdev-ha-ui-0.1.0.tgz`, and check
its SHA-256 before building. The VM download is pinned to official HA OS 18.4
image SHA-256 `1616dd368542591f7b144fc4b21fa51c8d1d23b4545a5b3904011d11ed724a3`.
The replay uses local ports assigned by Docker and a fresh synthetic HA user.

```sh
echo '8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268  test-results/packages/vypdev-ha-ui-0.1.0.tgz' | shasum -a 256 -c -
node work/ingress-current-core-20261219/replay/build.mjs test-results/packages/vypdev-ha-ui-0.1.0.tgz
bash work/ingress-current-core-20261219/replay/boot.sh
```

Wait for `GET /api/onboarding` at the port in `.scratch/native-port` to return
200. Run `onboard.mjs` with `HA_UI_LAB_PORT=127.0.0.1:<port>` once on this fresh
VM. It writes disposable mode-0600 credentials under the lab directory. Start
the archive transfer process in a separate terminal before installing the
addon; keep it running until the eight console steps finish:

```sh
HA_UI_LAB_PORT="$(cat work/ingress-current-core-20261219/.scratch/native-port)" node work/ingress-current-core-20261219/replay/onboard.mjs
docker exec ha-ui-ingress-current-core-20261219 python3 /share/serve-transfer.py
```

In another terminal, with the transfer process still running:

```sh
python3 work/ingress-current-core-20261219/replay/console.py work/ingress-current-core-20261219/replay/install-addon.commands 150
node work/ingress-current-core-20261219/replay/verify.mjs
```

`verify.mjs` opens authenticated Supervisor Ingress in installed Chrome 159
at 390×723, 412×828, 412×514 and 1280×840 CSS pixels. Each profile checks
anonymous 401, all eight exact asset hashes, Area/Entity/Icon selections,
custom icon entry, the live host change from light/en-GB/LTR to dark/es/RTL,
zero horizontal overflow and zero page errors. The three mobile sizes are
Chrome viewports, not physical devices.

This is protected serving and interaction acceptance for the stated archive.
It does not compare the entire native Ingress frame pixel by pixel and does not
exercise Companion, Gateway or Domus. The separate standalone whole-page
comparison records the current normal-GPU Chrome brand-image variation.
VoiceOver is outside this qualification scope.

The VM, Docker image/builder, scratch addon archive and synthetic credentials
were deleted after this receipt. Replays should retire their own isolated
resources and credentials when complete.

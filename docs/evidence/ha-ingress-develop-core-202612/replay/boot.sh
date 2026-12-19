#!/bin/bash
set -euo pipefail
umask 077

lab="$(cd -- "$(dirname -- "$0")/.." && pwd -P)"
scratch="$lab/.scratch"
name='ha-ui-ingress-current-core-20261219'
builder='ha-ui-ingress-current-core-20261219'
image='ha-ui-ingress-current-core-qemu:20261219'

mkdir -p "$scratch/volume" "$scratch/guest-share"
test -z "$(docker ps -a -q --filter "name=^/${name}$")"
test ! -e "$scratch/volume/haos.qcow2"
test ! -e "$scratch/builder-owned"
test ! -e "$scratch/image-owned"
if docker image inspect "$image" >/dev/null 2>&1; then
  echo 'Image name is already in use.' >&2
  exit 1
fi

prepare_disk() {
  local url='https://github.com/home-assistant/operating-system/releases/download/18.4/haos_generic-aarch64-18.4.qcow2.xz'
  local digest='1616dd368542591f7b144fc4b21fae51c8d1d23b4545a5b3904011d11ed724a3'
  if [ ! -e "$scratch/haos.qcow2.xz" ]; then
    curl --fail --silent --show-error --location --retry 2 --max-time 240 "$url" -o "$scratch/haos.qcow2.xz.download"
    mv "$scratch/haos.qcow2.xz.download" "$scratch/haos.qcow2.xz"
  fi
  printf '%s  %s\n' "$digest" "$scratch/haos.qcow2.xz" | shasum -c -a 256
  xz -dc "$scratch/haos.qcow2.xz" > "$scratch/volume/haos.qcow2"
}

prepare_disk > "$scratch/disk.log" 2>&1 &
disk_preparation=$!
docker buildx create --driver docker-container --name "$builder" > "$scratch/builder-owned"
docker buildx build --builder "$builder" --platform linux/arm64 --load --tag "$image" \
  "$lab/replay/qemu-container" > "$scratch/build.log" 2>&1
docker image inspect --format '{{.Id}}' "$image" > "$scratch/image-owned"
wait "$disk_preparation"
cp "$lab/replay/serve-transfer.py" "$scratch/guest-share/"
docker run --detach --name "$name" --label ha-ui.purpose=ingress-current-core-20261219 --cpus 3.25 --memory 6g \
  -p 127.0.0.1::8123 -p 127.0.0.1::4455 \
  --mount "type=bind,src=$scratch/volume,dst=/state" \
  --mount "type=bind,src=$scratch/guest-share,dst=/share,readonly" \
  "$image" qemu-system-aarch64 -machine virt -cpu max -accel tcg,thread=multi -smp 4 -m 4096 \
  -bios /usr/share/AAVMF/AAVMF_CODE.fd -display none -monitor none \
  -chardev socket,id=console,host=0.0.0.0,port=4455,server=on,wait=off -serial chardev:console \
  -drive if=none,file=/state/haos.qcow2,format=qcow2,id=os -device virtio-blk-pci,drive=os \
  -netdev user,id=network,hostfwd=tcp:0.0.0.0:8123-:80 -device virtio-net-pci,netdev=network,romfile= > "$scratch/container-id"
docker port "$name" 8123/tcp > "$scratch/native-port"
docker port "$name" 4455/tcp > "$scratch/console-port"
cat "$scratch/native-port"

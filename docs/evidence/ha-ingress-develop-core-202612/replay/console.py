from pathlib import Path
import fcntl,re,secrets,socket,sys,time

root=Path(__file__).resolve().parent.parent/'.scratch'
lock=(root/'console.lock').open('w')
fcntl.flock(lock,fcntl.LOCK_EX)
local=(root/'console-port').read_text().strip()
assert re.fullmatch(r'127\.0\.0\.1:[0-9]+',local)
source=Path(sys.argv[1])
commands=[line for line in source.read_text().splitlines() if line and not line.startswith('#')]
timeout=float(sys.argv[2]) if len(sys.argv)>2 else 35
seq=secrets.token_hex(4)
with socket.create_connection(('127.0.0.1',int(local.split(':')[1])),3) as sock:
 sock.settimeout(.35)
 def send(line):sock.sendall((line+'\n').encode())
 def wait(test, seconds):
  data=bytearray()
  end=time.monotonic()+seconds
  while time.monotonic()<end:
   try:
    block=sock.recv(65536)
    if not block:raise RuntimeError('The test console closed')
    data.extend(block)
   except TimeoutError:
    pass
   text=data.decode('utf-8','replace')
   if test(text):return text
  return None
 def marker(command,label,seconds):
  name='SAFARI_LAB_'+seq+'_'+label
  send(command+'; code=$?; echo '+name+':$code')
  result=wait(lambda text:bool(re.search(r'^'+name+r':([0-9]+)\r?$',text,re.MULTILINE)),seconds)
  if result is None:return None
  code=int(re.search(r'^'+name+r':([0-9]+)\r?$',result,re.MULTILINE).group(1))
  return code,result
 send('')
 prompt=wait(lambda text:('#' in text or 'ha >' in text or 'login:' in text),5)
 if prompt and 'login:' in prompt:
  send('root')
  prompt=wait(lambda text:('#' in text or 'ha >' in text or 'Password:' in text),10)
  if prompt and 'Password:' in prompt:raise RuntimeError('Unexpected password prompt in a clean console')
 if prompt and 'ha >' in prompt:
  send('login')
  wait(lambda text:'#' in text,8)
 root_status=marker('test "$(id -u)" = 0','ROOT',5)
 if root_status is None or root_status[0]!=0:
  print('Isolated guest shell unavailable',file=sys.stderr)
  raise SystemExit(2)
 for i,command in enumerate(commands):
  assert len(command)<480
  reply=marker(command,'STEP_'+str(i),timeout)
  if reply is None:
   print(f'Isolated console did not acknowledge step {i+1}',file=sys.stderr)
   raise SystemExit(3)
  code,data=reply
  if code or source.name.startswith('diagnose'):
   filtered=re.sub(r'\x1b\[[0-9;?]*[A-Za-z]','',data).replace('\r','')
   print(filtered[-2500:],flush=True)
  if code:raise SystemExit(code)
  print(f'Isolated console step {i+1} completed',flush=True)

import socket

with open('/share/reference-app.tar.gz', 'rb') as archive:
    payload = archive.read()
header = ('HTTP/1.1 200 OK\r\nContent-Type: application/gzip\r\n'
          f'Content-Length: {len(payload)}\r\nConnection: close\r\n\r\n').encode()
with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as server:
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(('127.0.0.1', 8090))
    server.listen(4)
    while True:
        connection, _ = server.accept()
        with connection:
            connection.settimeout(4)
            try:
                request = connection.makefile('rb').readline(2048).split()
                if len(request) == 3 and request[:2] == [b'GET', b'/reference-app.tar.gz']:
                    connection.sendall(header + payload)
                else:
                    connection.sendall(b'HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n')
            except OSError:
                continue

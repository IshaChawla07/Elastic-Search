const http = require('http');

const doPost = (path, body) =>
  new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(
      {
        hostname: 'localhost',
        port: 5000,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data)
        }
      },
      (res) => {
        let text = '';
        res.on('data', (chunk) => {
          text += chunk;
        });
        res.on('end', () => {
          resolve({ status: res.statusCode, body: text });
        });
      }
    );

    req.on('error', reject);
    req.write(data);
    req.end();
  });

(async () => {
  for (const q of ['vaanya', 'Antointe Perret']) {
    const r = await doPost('/entity-search', { field: 'name', value: q });
    console.log('QUERY', q, 'STATUS', r.status);
    const json = JSON.parse(r.body);
    console.log(json.slice(0, 8).map((h, i) => ({ rank: i + 1, name: h.name })));
    console.log('---');
  }
})();

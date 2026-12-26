// Prints raw responses for the three drinks, plus GET.
// Usage: node scripts/probe-brew.mjs [baseURL]
const base = process.argv[2] ?? 'http://127.0.0.1:8787';
const board = ['coffee', 'black_tea', 'coffee', 'black_tea', 'coffee', 'green_tea', 'coffee', 'black_tea', 'coffee', 'black_tea', 'coffee', 'coffee'];
for (const slot of [1, 5, 0]) {
  const response = await fetch(`${base}/api/brew`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slot, board }),
  });
  const text = await response.text();
  console.log(`POST slot=${slot} -> ${response.status} ${response.statusText}`);
  for (const [name, value] of response.headers) console.log(`  ${name}: ${value}`);
  console.log(`  body (${text.length} chars): ${text}`);
}
const get = await fetch(`${base}/api/brew`);
console.log(`GET -> ${get.status} ${get.statusText} allow=${get.headers.get('allow')}`);

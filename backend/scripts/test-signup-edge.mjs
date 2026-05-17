const tests = [
  { name: "short-pass", body: { fullName: "X", email: "short@test.com", password: "12345" } },
  { name: "invalid-email", body: { fullName: "X", email: "notanemail", password: "testpass123" } },
  { name: "missing-fields", body: { fullName: "X" } },
];

for (const t of tests) {
  const r = await fetch("http://127.0.0.1:3000/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
    body: JSON.stringify(t.body),
  });
  console.log(t.name, r.status, await r.json());
}

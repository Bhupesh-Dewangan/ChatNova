const API = "http://127.0.0.1:3000/api";
const ORIGIN = "http://localhost:5173";

const testEmail = `apitest_${Date.now()}@example.com`;
const password = "testpass123";

let cookieJar = "";

const browserHeaders = {
  "Content-Type": "application/json",
  Origin: ORIGIN,
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

function storeCookies(response) {
  const setCookie = response.headers.getSetCookie?.() || [];
  if (setCookie.length) {
    cookieJar = setCookie.map((c) => c.split(";")[0]).join("; ");
  }
}

async function request(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...browserHeaders,
      ...(cookieJar ? { Cookie: cookieJar } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  storeCookies(res);

  let data;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  return { status: res.status, data, ok: res.ok };
}

const results = [];

function log(name, res) {
  results.push({ name, ok: res.ok, status: res.status, data: res.data });
  console.log(
    `${res.ok ? "PASS" : "FAIL"} ${name} -> ${res.status}`,
    JSON.stringify(res.data)?.slice(0, 150) ?? ""
  );
}

async function run() {
  console.log("\n=== Auth APIs ===\n");

  log("POST /auth/signup", await request("POST", "/auth/signup", {
    fullName: "API Test User",
    email: testEmail,
    password,
  }));

  log("POST /auth/login", await request("POST", "/auth/login", {
    email: testEmail,
    password,
  }));

  log("GET /auth/check", await request("GET", "/auth/check"));

  console.log("\n=== Message APIs ===\n");

  const contacts = await request("GET", "/messages/contacts");
  log("GET /messages/contacts", contacts);

  log("GET /messages/chats", await request("GET", "/messages/chats"));

  if (Array.isArray(contacts.data) && contacts.data[0]?._id) {
    const userId = contacts.data[0]._id;
    log(`GET /messages/user/:id`, await request("GET", `/messages/user/${userId}`));
    log(
      `POST /messages/send/:id`,
      await request("POST", `/messages/send/${userId}`, { text: "Hello from API test" })
    );
  } else {
    console.log("SKIP send/message (no other contacts)");
  }

  log("POST /auth/logout", await request("POST", "/auth/logout"));
  const checkAfterLogout = await request("GET", "/auth/check");
  const logoutCheckOk = checkAfterLogout.status === 401;
  results.push({
    name: "GET /auth/check (after logout)",
    ok: logoutCheckOk,
    status: checkAfterLogout.status,
    data: checkAfterLogout.data,
  });
  console.log(
    `${logoutCheckOk ? "PASS" : "FAIL"} GET /auth/check (after logout) -> ${checkAfterLogout.status}`,
    JSON.stringify(checkAfterLogout.data)?.slice(0, 150) ?? ""
  );

  const health = await fetch("http://localhost:3000/");
  log("GET /", { ok: health.ok, status: health.status, data: await health.text() });

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    console.log("Failed:", failed.map((f) => `${f.name} (${f.status})`).join(", "));
    process.exit(1);
  }
}

run().catch((err) => {
  console.error("Test runner error:", err.message);
  process.exit(1);
});

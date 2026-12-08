const baseUrl = process.env.SUPABASE_URL;
const apiKey = process.env.SUPABASE_ANON_KEY;

if (!baseUrl || !apiKey) {
  console.error("SUPABASE_URL and SUPABASE_ANON_KEY must be configured.");
  process.exit(1);
}

const functions = [
  "student-registration",
  "student-portal",
  "admin-management",
  "placement-test",
  "curriculum-lesson",
  "ai-teacher",
  "ai-chat",
  "vocabulary",
  "learning-hub",
  "word-image",
];

let failed = 0;

for (const name of functions) {
  try {
    const response = await fetch(baseUrl.replace(/\/+$/, "") + "/functions/v1/" + name, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: apiKey,
      },
      body: JSON.stringify({
        action: name === "learning-hub" ? "summary" : "healthcheck",
        initData: "invalid-health-check-payload",
        message: "healthcheck",
      }),
      signal: AbortSignal.timeout(12000),
    });

    // Invalid Telegram initData must never be accepted. 4xx means the function
    // is reachable and rejected the unauthenticated request as expected.
    if (response.status >= 400 && response.status < 500) {
      console.log("PASS " + name + ": reachable; invalid Telegram session rejected (" + response.status + ")");
    } else {
      failed += 1;
      const body = (await response.text()).slice(0, 240);
      console.error("FAIL " + name + ": unexpected HTTP " + response.status + " " + body);
    }
  } catch (error) {
    failed += 1;
    console.error("FAIL " + name + ": " + error.message);
  }
}

console.log("Checked " + functions.length + " deployed Edge Functions.");
if (failed > 0) {
  console.error(failed + " Edge Function smoke check(s) failed.");
  process.exit(1);
}
console.log("All Edge Function smoke checks passed.");

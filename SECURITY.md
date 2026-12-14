# Security policy

Report vulnerabilities privately through GitHub Security Advisories:
https://github.com/nirholas/x402-providers/security/advisories/new

Scope notes:
- Every tool is read-only; nothing here holds keys or moves funds. Payments in the web UI run in the
  three.ws x402 modal in your own wallet.
- Facilitator URLs come from configuration (`X402_FACILITATORS`), never from requests, so the API
  cannot be used to fetch arbitrary hosts.
- Listing data (names, descriptions, icons, URLs) is third-party content: the UI escapes it and never
  follows it automatically.

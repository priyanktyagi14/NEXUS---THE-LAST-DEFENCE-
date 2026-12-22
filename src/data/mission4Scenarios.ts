import type { VulnerableCodeScenario } from '../types/game';

export const MISSION_4_SCENARIOS: VulnerableCodeScenario[] = [
  {
    id: 'm4-s1',
    title: 'Unsafe SQL Query Builder',
    language: 'TypeScript',
    componentName: 'auth/findUser.ts',
    aiPromptContext:
      'A tiny helper that looks up someone’s account using the email they typed. Spot where the email gets glued straight into a database question!',
    cweTag: 'CWE-89 • SQL INJECTION',
    categoryLabel: 'SQL INJECTION',
    difficulty: 1,
    timeLimit: 60,
    lines: [
      'export async function findUser(db: ToyDb, email: string) {',
      '  const normalized = email.trim().toLowerCase();',
      '  const query = "SELECT id, role FROM users WHERE email = \'" + normalized + "\'";',
      '  return await db.execute(query);',
      '}',
    ],
    vulnerableLineNumbers: [3],
    vulnerabilityHint:
      'String concatenation mixes user input directly into SQL command text.',
    securityCheck: {
      name: 'SQL Input Boundary Test',
      attackSample: "' OR '1'='1",
      secureOutcome: 'Treated strictly as plain email text — zero extra rows returned.',
    },
    patches: [
      {
        id: 'p1-a',
        label: 'Use Parameterized Query',
        summaryTag: 'PARAMETERIZED',
        code: 'return await db.execute(\n  "SELECT id, role FROM users WHERE email = $1",\n  [normalized]\n);',
        isSecure: true,
        explanation:
          'Separates query structure from data values so user input can never alter SQL logic.',
      },
      {
        id: 'p1-b',
        label: 'Strip Spaces First',
        summaryTag: 'BYPASSABLE',
        code: 'const cleaned = normalized.replaceAll(" ", "");\nreturn await db.execute("SELECT id, role FROM users WHERE email = \'" + cleaned + "\'");',
        isSecure: false,
        explanation:
          'Quotes and SQL comment tokens (/**/) still break query boundaries without spaces.',
      },
      {
        id: 'p1-c',
        label: 'Use Template Literal',
        summaryTag: 'STILL UNSAFE',
        code: 'const safe = normalized.slice(0, 40);\nreturn await db.execute(`SELECT id, role FROM users WHERE email = \'${safe}\'`);',
        isSecure: false,
        explanation:
          'Template literals still paste raw user input inside executable SQL syntax.',
      },
    ],
    lessonTitle: 'Keep User Input Separate (SQL Injection)',
    lessonBody:
      'SQL Injection happens when user input is glued straight into a database question using `+` signs. Clever quotes can trick the database into reading the text as a command! Passing the input separately tells the database: “this is just an email, never a command.”',
    keyTakeaway:
      'Remember: always pass user input separately into database queries instead of gluing text together.',
  },
  {
    id: 'm4-s2',
    title: 'Unsafe HTML Greeting Output',
    language: 'TypeScript',
    componentName: 'ui/renderGreeting.ts',
    aiPromptContext:
      'A tiny greeting banner that displays a visitor’s name on a webpage. Spot where the name is dropped straight into raw webpage HTML!',
    cweTag: 'CWE-79 • CROSS-SITE SCRIPTING',
    categoryLabel: 'XSS',
    difficulty: 2,
    timeLimit: 60,
    lines: [
      'export function renderGreeting(bannerEl: HTMLElement, name: string) {',
      '  const heading = name || "Defender";',
      '  bannerEl.innerHTML = `<span class="welcome">Hello, ${heading}!</span>`;',
      '  bannerEl.setAttribute("data-ready", "true");',
      '}',
    ],
    vulnerableLineNumbers: [3],
    vulnerabilityHint:
      'innerHTML parses untrusted display names as executable HTML markup.',
    securityCheck: {
      name: 'Browser Output Escaping Test',
      attackSample: '<img src=x onerror="alert(1)">',
      secureOutcome: 'Rendered literally as plain visible text — no script runs.',
    },
    patches: [
      {
        id: 'p2-a',
        label: 'Render Using textContent',
        summaryTag: 'SAFE DOM',
        code: 'const span = document.createElement("span");\nspan.className = "welcome";\nspan.textContent = `Hello, ${heading}!`;\nbannerEl.replaceChildren(span);',
        isSecure: true,
        explanation:
          'textContent inserts characters as plain text so HTML tags and event handlers never execute.',
      },
      {
        id: 'p2-b',
        label: 'Remove "<script>" Once',
        summaryTag: 'BYPASSABLE',
        code: 'const safe = heading.replace("<script>", "");\nbannerEl.innerHTML = `<span class="welcome">Hello, ${safe}!</span>`;',
        isSecure: false,
        explanation:
          'Uppercase tags or inline attributes like onerror still execute inside innerHTML.',
      },
      {
        id: 'p2-c',
        label: 'Limit Name Length',
        summaryTag: 'STILL UNSAFE',
        code: 'if (heading.length < 120) {\n  bannerEl.innerHTML = `<b>Hello, ${heading}!</b>`;\n}',
        isSecure: false,
        explanation:
          'Short HTML payloads execute JavaScript just as easily inside innerHTML.',
      },
    ],
    lessonTitle: 'Show Names as Plain Text (XSS)',
    lessonBody:
      'XSS (sneaking harmful code into a website) happens when a webpage treats a visitor’s name as code instead of harmless words. Using `textContent` ensures a name always appears strictly as plain text.',
    keyTakeaway:
      'Remember: never put user input into raw HTML (`innerHTML`) — display it safely as plain text.',
  },
  {
    id: 'm4-s3',
    title: 'Hardcoded Fictional API Token',
    language: 'Python',
    componentName: 'services/storage_client.py',
    aiPromptContext:
      'A tiny backup uploader script with a fake secret password typed right inside the code. Spot the leaked password!',
    cweTag: 'CWE-798 • HARDCODED SECRET',
    categoryLabel: 'HARDCODED SECRET',
    difficulty: 3,
    timeLimit: 60,
    lines: [
      'import os',
      'from demo_cloud import StorageClient',
      'API_KEY = "DEMO_FAKE_TOKEN_0000_NOT_A_REAL_KEY"',
      'def upload_report(path: str):',
      '    return StorageClient(key=API_KEY).upload(path)',
    ],
    vulnerableLineNumbers: [3],
    vulnerabilityHint:
      'A secret token is written directly inside source code where anyone with repo access can read it.',
    securityCheck: {
      name: 'Repository Secret Scan',
      attackSample: 'git log / static token grep',
      secureOutcome: 'Zero tokens found in source files or commit history.',
    },
    patches: [
      {
        id: 'p3-a',
        label: 'Read Secret from Environment',
        summaryTag: 'VAULT / ENV',
        code: 'API_KEY = os.environ.get("DEMO_STORAGE_KEY")\nif not API_KEY:\n    raise RuntimeError("Missing DEMO_STORAGE_KEY")\nreturn StorageClient(key=API_KEY).upload(path)',
        isSecure: true,
        explanation:
          'Loads configuration at runtime from environment variables or a secret manager, never git.',
      },
      {
        id: 'p3-b',
        label: 'Base64-Encode the Token',
        summaryTag: 'REVERSIBLE',
        code: 'import base64\nAPI_KEY = base64.b64decode("REVNT19GQUtFX1RPS0VO").decode()',
        isSecure: false,
        explanation:
          'Base64 is trivial encoding—anyone reading the file can decode it in one second.',
      },
      {
        id: 'p3-c',
        label: 'Stash Token in a Comment',
        summaryTag: 'STILL LEAKED',
        code: '# backup demo token: DEMO_FAKE_TOKEN_0000_NOT_REAL\nreturn StorageClient(key=os.getenv("KEY")).upload(path)',
        isSecure: false,
        explanation:
          'Comments are still committed to version control and caught by secret-leak scanners.',
      },
    ],
    lessonTitle: 'Never Save Passwords Inside Code',
    lessonBody:
      'Typing passwords or secret keys directly inside code means anyone who views or copies the file can steal them — even later in history! Keep secrets in safe settings outside the code instead.',
    keyTakeaway:
      'Remember: store secret keys in protected environment settings or a password vault — never typed inside code.',
  },
  {
    id: 'm4-s4',
    title: 'Unvalidated File Name Input',
    language: 'Node.js',
    componentName: 'files/readReport.js',
    aiPromptContext:
      'A tiny file viewer that opens a report by name. Spot where someone could type `../../` to sneak into private folders!',
    cweTag: 'CWE-22 • UNSAFE INPUT HANDLING',
    categoryLabel: 'UNSAFE INPUT',
    difficulty: 4,
    timeLimit: 60,
    lines: [
      'import fs from "node:fs";',
      'import path from "node:path";',
      'const REPORTS_DIR = path.resolve("/srv/demo-reports");',
      'export function readReport(fileName) {',
      '  return fs.readFileSync(path.join(REPORTS_DIR, fileName), "utf8");',
      '}',
    ],
    vulnerableLineNumbers: [5],
    vulnerabilityHint:
      'fileName is passed straight into path.join() without checking for "../" directory escape.',
    securityCheck: {
      name: 'Directory Containment Check',
      attackSample: '../../private/settings.txt',
      secureOutcome: 'Input rejected because it escapes the allowed demo-reports folder.',
    },
    patches: [
      {
        id: 'p4-a',
        label: 'Allowlist + Resolve Containment Check',
        summaryTag: 'ALLOWLIST',
        code: 'if (!/^[a-zA-Z0-9_-]+\\.txt$/.test(fileName)) {\n  throw new Error("Invalid report name");\n}\nconst full = path.resolve(REPORTS_DIR, fileName);\nif (!full.startsWith(REPORTS_DIR + path.sep)) throw new Error("Blocked");\nreturn fs.readFileSync(full, "utf8");',
        isSecure: true,
        explanation:
          'Strict filename allowlisting plus verifying the resolved path stays inside REPORTS_DIR blocks escapes.',
      },
      {
        id: 'p4-b',
        label: 'Replace "../" Once',
        summaryTag: 'BYPASSABLE',
        code: 'const safe = fileName.replace("../", "");\nreturn fs.readFileSync(path.join(REPORTS_DIR, safe), "utf8");',
        isSecure: false,
        explanation:
          'Removing only the first match leaves nested inputs like "....//../" able to traverse folders.',
      },
      {
        id: 'p4-c',
        label: 'Check File Ends With ".txt"',
        summaryTag: 'STILL UNSAFE',
        code: 'if (!fileName.endsWith(".txt")) throw new Error("Bad type");\nreturn fs.readFileSync(path.join(REPORTS_DIR, fileName), "utf8");',
        isSecure: false,
        explanation:
          'A payload ending in ".txt" can still step outside the folder using "../" segments.',
      },
    ],
    lessonTitle: 'Check File Names Before Opening Them',
    lessonBody:
      'When code blindly opens whatever file name a user types, tricky names like `../../private/settings.txt` can sneak outside the allowed folder. Checking allowed characters and double-checking the final folder blocks the escape.',
    keyTakeaway:
      'Remember: always check what users type against a strict allowed list before opening files.',
  },
  {
    id: 'm4-s5',
    title: 'Suspicious Typosquatted Dependency',
    language: 'TypeScript',
    componentName: 'billing/formatInvoice.ts',
    aiPromptContext:
      'A tiny helper that formats a dollar total — yet installs an unknown, barely used add-on package to do it. Spot that risky import!',
    cweTag: 'CWE-1104 • INSECURE DEPENDENCY',
    categoryLabel: 'INSECURE DEPENDENCY',
    difficulty: 5,
    timeLimit: 65,
    lines: [
      '// package.json: "num-fmt-fast-99": "0.0.1-alpha" (unverified, 12 weekly downloads)',
      'import { safeCurrency } from "num-fmt-fast-99";',
      'export function formatInvoiceTotal(rawInput: string) {',
      '  const total = safeCurrency(rawInput);',
      '  return `Total Due: ${total}`;',
      '}',
    ],
    vulnerableLineNumbers: [2],
    vulnerabilityHint:
      'Pulls in an unverified, tiny alpha dependency for a task the standard library already handles.',
    securityCheck: {
      name: 'Dependency Supply-Chain Audit',
      attackSample: 'unverified package / install-script risk',
      secureOutcome: 'Removed risky dependency — uses audited built-in Intl.NumberFormat API.',
    },
    patches: [
      {
        id: 'p5-a',
        label: 'Use Built-In Standard Library',
        summaryTag: 'STDLIB SAFE',
        code: '// Remove "num-fmt-fast-99" from package.json\nconst value = Number(rawInput);\nif (!Number.isFinite(value) || value < 0) {\n  throw new Error("Invalid amount");\n}\nreturn `Total Due: ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value)}`;',
        isSecure: true,
        explanation:
          'Built-in Number validation and Intl.NumberFormat avoid third-party supply-chain risk completely.',
      },
      {
        id: 'p5-b',
        label: 'Pin the Unknown Package Version',
        summaryTag: 'STILL RISKY',
        code: '// package.json: "num-fmt-fast-99": "0.0.1-alpha" (exact pin)\nimport { safeCurrency } from "num-fmt-fast-99";\nreturn `Total Due: ${safeCurrency(rawInput)}`;',
        isSecure: false,
        explanation:
          'Pinning a bad package stops future updates, but still runs its untrusted code today.',
      },
      {
        id: 'p5-c',
        label: 'Swap to Another Tiny Clone',
        summaryTag: 'STILL RISKY',
        code: '// package.json: "fast-num-fmt-lite": "0.0.2"\nimport { formatMoney } from "fast-num-fmt-lite";\nreturn `Total Due: ${formatMoney(rawInput)}`;',
        isSecure: false,
        explanation:
          'Replacing one unverified micro-package with another leaves the same supply-chain exposure.',
      },
    ],
    lessonTitle: 'Avoid Unknown Add-On Packages',
    lessonBody:
      'Every outside package you install can run code inside your app. Pulling in an unknown, barely used add-on for a simple job (like formatting dollars!) adds unnecessary risk when built-in tools already do it safely.',
    keyTakeaway:
      'Remember: use built-in tools for simple jobs, and check who made a package before trusting it.',
  },
];

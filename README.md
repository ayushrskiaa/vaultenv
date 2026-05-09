# 🔐 Vaultenv

> A local encrypted secrets vault for developers. Keep API keys and credentials off your screen, out of your logs, and away from AI agents — without changing your app code.

---

## The Problem

When you develop with AI agents like Claude Code, your secrets are everywhere:

```bash
# Agent reads your .env → sees your real API key
OPENAI_API_KEY=sk-proj-abc123...

# Agent reads your logs → sees your real API key
console.log(process.env.OPENAI_API_KEY)  # sk-proj-abc123...

# Agent reads git history → sees your real API key
git log --diff-filter=A -- .env
```

Even when you're careful, secrets leak — into logs, into agent context, into git history.

---

## The Solution

Vaultenv stores all your secrets **AES-256-GCM encrypted** on your local machine and injects them directly into your app at runtime — without ever exposing them to your shell, your logs, or any AI agent.

```bash
# Register your secret once
vault set OPENAI_API_KEY "sk-proj-abc123..."

# Run your app — real key injected into child process only
vault run -- npm start

# Anything outside vault run sees nothing
echo $OPENAI_API_KEY   # (empty)
```

Your app reads `process.env.OPENAI_API_KEY` exactly as before. **Zero code changes.**

---

## How It Works

```
vault run -- node app.js
     │
     ├── 1. Reads master key silently from OS Keyring
     ├── 2. Decrypts ~/.secure-vault/vault.encrypted in memory
     ├── 3. Injects real secrets as env vars into child process only
     └── 4. Spawns your app
               │
               └── process.env.OPENAI_API_KEY = "sk-proj-abc123..."
                              ↑
                   Only exists here — in child process memory.
                   Not in your shell. Not in agent context. Not on disk.
```

---

## Security

| Threat | Protection |
|--------|-----------|
| AI agent reads shell environment | ✅ Secrets only in child process — not in parent shell |
| Secrets committed to git via `.env` | ✅ `.env` holds only non-secret config |
| Vault file stolen from disk | ✅ AES-256-GCM — unreadable without master password |
| Machine stolen while powered off | ✅ OS Keyring clears on shutdown — vault locks automatically |
| Wrong password attempt | ✅ Password verified before anything is stored in keyring |
| Secrets appear in logs | ✅ Only the child process has them — parent/agent context sees nothing |

### Encryption Spec

| Property | Value |
|----------|-------|
| Algorithm | AES-256-GCM |
| Key size | 256 bits |
| Key derivation | PBKDF2-SHA256, 100,000 iterations |
| Salt | 32 bytes random, unique per installation |
| IV/Nonce | 16 bytes random, unique per encryption |
| Auth tag | 16 bytes tamper detection |

---

## Installation

**Requirements:** Node.js 16+

```bash
# Clone the repo
git clone https://github.com/yourusername/vaultenv.git
cd vaultenv

# Install dependencies
npm install

# Link globally so vault works from any directory
npm link
```

> **Windows users:** If `vault` is not recognized after `npm link`, see [Windows PATH fix](#windows-path-fix) below.

---

## Quick Start

```bash
# 1. Create your encrypted vault (first time only)
vault init

# 2. Register your secrets
vault set OPENAI_API_KEY "sk-proj-..."
vault set STRIPE_API_KEY "sk_live_..." --type api_key
vault set DB_PASSWORD "mypassword"  --type credential

# 3. Run your app — secrets injected automatically
vault run -- npm start
vault run -- node app.js
vault run -- npm run dev
```

---

## Commands

### `vault init`
Create a new encrypted vault. Run once per machine.

```bash
vault init
```
- Prompts for a master password (twice to confirm)
- Creates `~/.secure-vault/vault.encrypted`
- Unlocks the vault for the session via OS Keyring

---

### `vault set <name> <value>`
Register a secret in the vault.

```bash
vault set OPENAI_API_KEY "sk-proj-abc123"
vault set STRIPE_API_KEY "sk_live_xyz"  --type api_key
vault set DB_PASSWORD    "secret"       --type credential
```

If the key already exists you will be prompted to **overwrite**, **rename**, or **cancel**.

**Available types:** `api_key` · `credential` · `token` · `generic`

---

### `vault list`
Show all registered secrets — names and masked hints only, never full values.

```bash
vault list

# KEY NAME          HINT            TYPE         REGISTERED
# -----------------------------------------------------------
# OPENAI_API_KEY    ********HJ8A    api_key      2026-05-10
# DB_PASSWORD       ****word        credential   2026-05-10
```

---

### `vault get <name>`
Show the masked hint for a single secret.

```bash
vault get OPENAI_API_KEY
#   OPENAI_API_KEY  =  ********HJ8A
#   Type: api_key  |  Registered: 2026-05-10
```

---

### `vault run -- <command>`
Run any command with vault secrets injected as environment variables.

```bash
vault run -- npm start
vault run -- npm run dev
vault run -- node app.js
vault run -- python main.py
```

---

### `vault rotate <name> <newValue>`
Update the value of an existing secret.

```bash
vault rotate OPENAI_API_KEY "sk-proj-newkey123"
```

---

### `vault delete <name>`
Permanently remove a secret. Prompts for confirmation.

```bash
vault delete OLD_API_KEY
```

---

### `vault populate`
Interactively populate the vault from a `.vault-template.json` file. Used for team onboarding.

```bash
vault populate
vault populate --template path/to/template.json
```

---

### `vault lock`
Manually lock the vault and clear the session key from OS Keyring.

```bash
vault lock
```

---

### `vault unlock`
Unlock the vault with your master password.

```bash
vault unlock
```
- Verifies password before storing anything in OS Keyring
- Stays unlocked until machine shuts down

---

### `vault status`
Show vault path, lock state, and secret count.

```bash
vault status

# 🔐 Vault Status
#   Location   C:\Users\you\.secure-vault\vault.encrypted
#   Status     ✓ Unlocked (OS Keyring session active)
#   Secrets    3 registered
#   Last run   5/10/2026, 10:32:00 AM — node app.js
```

---

### `vault audit`
View the local access log. Actions are recorded — secret values are never logged.

```bash
vault audit
vault audit --tail 20

# TIMESTAMP               ACTION              DETAIL
# -----------------------------------------------------------------------
# 5/10/2026, 12:00:00 AM  vault_init          vault created
# 5/10/2026, 12:05:00 AM  secret_set          key: OPENAI_API_KEY
# 5/10/2026, 10:32:00 AM  vault_run           node app.js (2 secrets injected)
```

---

## Team Onboarding

Commit a `.vault-template.json` to your repo. It lists what secrets are needed and where to get them — no actual values are stored in this file.

```json
{
  "OPENAI_API_KEY": {
    "type": "api_key",
    "description": "Get from OpenAI Dashboard → API Keys"
  },
  "STRIPE_API_KEY": {
    "type": "api_key",
    "description": "Get from Stripe Dashboard → Developers → API Keys"
  },
  "DB_PASSWORD": {
    "type": "credential",
    "description": "Get from team 1Password vault → Dev DB"
  }
}
```

New developer setup:

```bash
git clone <repo>
npm install
vault init              # create local vault, set master password
vault populate          # guided setup — prompts for each secret value
vault run -- npm start  # everything works
```

Each developer has their own independent encrypted vault. Secrets are never shared, synced, or committed.

---

## What Goes Where

```bash
# .env — safe to commit, no secrets here
PORT=3001
NODE_ENV=development
DB_HOST=localhost
DB_NAME=myapp

# vault — all secrets (never in .env)
vault set OPENAI_API_KEY "..."
vault set STRIPE_API_KEY "..."
vault set DB_PASSWORD    "..."
```

Your app code stays unchanged — it reads `process.env` as normal. `vault run` handles injection transparently, and `dotenv` works alongside it without conflict.

---

## Data Storage

```
~/.secure-vault/
├── vault.encrypted   ← all secrets (AES-256-GCM encrypted)
├── config.json       ← PBKDF2 salt (no secrets)
└── audit.log         ← access history (no secret values)
```

The vault is global across all projects on your machine.

---

## Session Behaviour

| Event | Vault state |
|-------|------------|
| `vault init` or `vault unlock` | Unlocked — master key stored in OS Keyring |
| Machine running | Stays unlocked — no password prompt |
| Machine shutdown / restart | Locked automatically — OS Keyring cleared |
| `vault lock` | Locked immediately |
| Wrong password entered | Stays locked — nothing written to Keyring |

---

## Vaultenv vs Other Tools

| | **Vaultenv** | HashiCorp Vault | Doppler | direnv |
|--|--|--|--|--|
| Local only | ✅ | ❌ (server) | ❌ (cloud) | ✅ |
| Encrypted at rest | ✅ | ✅ | ✅ | ❌ |
| Free | ✅ | Partial | Partial | ✅ |
| Zero server setup | ✅ | ❌ | ❌ | ✅ |
| AI agent protection | ✅ | ✅ | ✅ | ❌ |
| Works offline | ✅ | ❌ | ❌ | ✅ |
| Setup time | ~1 min | Hours | ~10 min | ~5 min |

Vaultenv fills a specific gap: **free, offline, zero-setup** secret management for local development with strong protection against AI agent exposure.

---

## Windows PATH Fix

If `vault` is not recognized after `npm link`, add the npm global bin to your PATH permanently:

```powershell
[Environment]::SetEnvironmentVariable(
  "PATH",
  $env:PATH + ";C:\Users\$env:USERNAME\AppData\Roaming\npm",
  "User"
)
```

Restart PowerShell — `vault` will work from any directory.

---

## Running Tests

```bash
npm test
# 28 passing
```

Tests cover AES-256-GCM encrypt/decrypt, PBKDF2 key derivation, salt uniqueness, tamper detection, and the full vault lifecycle (init, set, get, list, delete, rotate).

---

## Project Structure

```
├── bin/
│   └── vault.js              ← CLI entry point
├── src/
│   ├── cli.js                ← Command registration (Commander)
│   ├── commands/
│   │   ├── init.js           ← vault init
│   │   ├── unlock.js         ← vault unlock
│   │   ├── lock.js           ← vault lock
│   │   ├── set.js            ← vault set + conflict resolution
│   │   ├── get.js            ← vault get
│   │   ├── list.js           ← vault list
│   │   ├── delete.js         ← vault delete
│   │   ├── rotate.js         ← vault rotate
│   │   ├── run.js            ← vault run (process wrapper)
│   │   ├── populate.js       ← vault populate
│   │   ├── status.js         ← vault status
│   │   └── audit.js          ← vault audit
│   └── lib/
│       ├── crypto.js         ← AES-256-GCM, PBKDF2, maskValue
│       ├── vault.js          ← Encrypted file read/write
│       ├── keyring.js        ← OS Keyring session (keytar)
│       ├── audit.js          ← Append-only JSONL logger
│       └── guards.js         ← requireUnlockedVault, requireNoVault
├── tests/
│   ├── crypto.test.js        ← 15 tests
│   └── vault.test.js         ← 13 tests
├── .vault-template.json      ← Example team template (commit this)
├── .gitignore
└── package.json
```

---

## Important Notes

- **No password recovery** — if you lose your master password the vault cannot be decrypted. Run `vault init` again and re-register your secrets.
- **Lock affects new processes only** — if your app is already running when you lock the vault it keeps working. Restart it without `vault run` to fully revoke access.
- **Global vault** — one vault for all projects on your machine, secrets distinguished by name.

---

## License

MIT

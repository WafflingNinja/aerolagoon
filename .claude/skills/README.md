# Vendored security audit skills

Copied for the security audit of December 2026. Each folder keeps its upstream license.

| Folder | Source | Commit | License |
|---|---|---|---|
| security-audit | github.com/cloudflare/security-audit-skill (skills/security-audit) | b76cf16 | MIT |
| full-stack-security-audit | github.com/toshipon/claude-code-security-audit-skill (plugins/security-audit/skills/security-audit, plus references/) | e606715 | MIT |
| audit-context-building, sharp-edges, fp-check | github.com/trailofbits/skills (plugins/*/skills/*) | c8b8821 | CC BY-SA 4.0 |
| insecure-defaults | github.com/trailofbits/skills (plugins/insecure-defaults, whole plugin) | c8b8821 | CC BY-SA 4.0 |

Local changes: the Toshipon skill's `name` was changed from `security-audit` to `full-stack-security-audit` so it does not clash with the Cloudflare skill. `insecure-defaults` ships no SKILL.md upstream; it is a command and workflow plugin.

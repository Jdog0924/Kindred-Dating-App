# Security Policy

## Status and scope

Kindred is a front-end concept/demo. The inspected build stores demo profile preferences, likes, matches, and messages in the visitor's browser. It has no live accounts, server-side messages, payment processing, identity verification, or operational moderation. The supported development line is `main`.

## Report a vulnerability

Do not publish exploit details in a public issue. Use GitHub's private vulnerability reporting feature from the repository's **Security** tab when enabled. Otherwise contact the repository owner privately through GitHub before disclosure.

## Initial review findings

- The current browser state is user-controlled and is not a secure account store. Never use local storage as an authorization boundary or source of truth for a live dating service.
- Demo profile data and sample dashboard figures must remain clearly labeled as illustrative. Do not imply that the owner dashboard, member counts, subscriptions, payments, verification, reporting, or blocking are real services.
- The current UI has a report/block concept, but its own safety documentation correctly states that these actions are local demo behavior, not operational moderation or protection.
- Profile images and fonts are loaded from third-party hosts. Disclose these requests appropriately or self-host assets where licensing permits.
- A production dating service would process highly sensitive personal data. Age assurance, privacy impact assessment, data minimization, retention/deletion, access controls, secure messaging, blocking/reporting, human moderation, incident response, and legal review are launch blockers.

## Required controls before launch

- Implement verified adult access with an appeals process and age-appropriate safeguards.
- Add server-side authorization for every profile, message, match, report, block, and admin action.
- Protect sensitive identity, contact, and location data; never expose precise location by default.
- Make reporting and blocking effective across accounts and devices, with staffed escalation.
- Add real consent and privacy controls, clear subscription renewal and cancellation terms if paid features are introduced, and accessible keyboard/touch flows.
- Complete security testing, privacy/legal review, vendor review, and incident-response planning.

Only test systems and accounts you own or are explicitly authorized to assess.

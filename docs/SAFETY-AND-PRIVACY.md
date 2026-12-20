# Safety, privacy, and trust

Trust is foundational to Kindred. These are requirements for a real service, not claims that the current browser build already provides them.

## Privacy principles
- Collect the minimum information needed to provide the service.
- Explain why each sensitive field is requested and make optional disclosure genuinely optional.
- Never expose legal names, contact details, precise location, or identity documents on public profiles.
- Use encryption in transit and at rest, strict access controls, secure secrets management, and documented retention limits.
- Provide clear account access, correction, deletion, and consent controls.
- Do not sell sensitive identity or dating data.
- Avoid precise location display. Use approximate distance bands and let members control location permissions.
- Keep sensitive identity details out of analytics, crash logs, URLs, and notification previews.

## Safety operations required before launch
1. Age assurance with privacy safeguards and an appeals process.
2. Reporting for profiles, messages, impersonation, harassment, threats, and non-consensual content.
3. Blocking that prevents unwanted contact and profile visibility between blocked accounts.
4. Trained human review, escalation paths, response targets, and documented enforcement.
5. Account integrity controls and a transparent appeal process.
6. Procedures for credible threats and urgent safety concerns.
7. If verification is offered, explain exactly what is checked, minimize retention, and never imply verification guarantees safety.

## Messaging safeguards
- Rate-limit new conversations and suspicious behavior.
- Give members control over who can message them.
- Put block and report actions inside conversations.
- Make message deletion and retention policies understandable.
- Protect message content from unnecessary staff access.
- Never claim end-to-end encryption unless implemented and independently assessed.

## Current browser build
This repository is a front-end implementation. Sample profiles, likes, matches, and messages are local browser data. There is no live account system, remote storage, real identity verification, live moderation, or production messaging service. The report and block interface is not a substitute for operational safety infrastructure.

## Review checklist
- [ ] Threat model and privacy impact assessment completed
- [ ] Data map and retention schedule approved
- [ ] Security review and penetration testing completed
- [ ] Accessible reporting and blocking tested
- [ ] Moderation team, escalation, and appeals operational
- [ ] Age-assurance process reviewed
- [ ] Vendor agreements and incident response plan in place
- [ ] Privacy notice and community standards published


## Third-party requests in the current prototype

- The app serves DM Sans and Manrope from local repository assets with their OFL license files. It does not request Google Fonts.
- Sample portrait images are loaded from `images.unsplash.com`. This sends normal connection metadata from the visitor's browser to Unsplash. The photos are demonstration content, not verified member photos.
- The reviewed app source does not include an analytics SDK or advertising tracker.
- Profile data, preferences, likes, matches, and demo messages are stored in browser local storage.

The user-facing prototype notices are available at `/privacy.html`, `/terms.html`, and `/cookies.html`. They describe the demo only and are not a substitute for a legally reviewed production policy.

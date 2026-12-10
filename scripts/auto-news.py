"""Retired publisher guard.

The former Argos/Trafilatura job wrote excerpt-only machine translations
straight to content/security-*.json. It bypassed original-source checks,
editorial review and event-level deduplication.

All RAVEN intelligence publishing now goes through the approved bilingual
content/inbox JSON and publish-intelligence GitHub Action.
"""
if __name__ == "__main__":
    raise SystemExit(
        "Legacy direct-to-archive news publishing is disabled. "
        "Use content/inbox and the reviewed bilingual publisher."
    )

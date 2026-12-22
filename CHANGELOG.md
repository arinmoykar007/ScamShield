# Changelog

## v1.2.0

Application revision `3b24b8268f3c904b051e60015626ac5a2954572c`. The release tag includes the closing documentation.

- Improved multilingual credential and payment detection, including recruitment deposits linked to employment promises across sentences.
- Added tall-image OCR splitting and transcript review. Simplified confirmation and separate AI and domain reputation consent in English, Hindi and Bengali.
- Added optional Google Safe Browsing v5 domain-root hash-prefix checks with local full-hash verification.
- Integrated Gemini, Groq and OpenRouter with server-side eligibility checks, evidence validation, risk protection, quotas, cooldowns and operational monitoring. Ordinary registration and login remain unchanged.
- Verified live Groq scoring for an authorized adult pilot with MFA. Gemini remains disabled under current free-tier eligibility constraints. OpenRouter remains disabled after upstream shared-capacity rate limiting. Full failover and failback were simulated. Rules remain available independently.

See [production evidence and test limits](docs/TESTING_AND_EVALUATION.md#production-smoke-tests) and [security and privacy](docs/SECURITY_AND_PRIVACY.md). OCR and free hosting remain resource constrained. Email delivery and recovery remain restricted. Keep the repository private pending credential revocation and asset rights review. No independent penetration test has been completed.

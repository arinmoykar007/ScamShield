# Changelog

## v1.3.0 · U39–U44

- Improve detection engine reliability, evidence validation, automatic fallback and recovery. Optional enhanced analysis remains restricted to the existing authorized pilot.
- Add isolated synthetic evaluation, persistent usage accounting, deadline-aware routing and service health reporting. Preserve existing eligibility and capacity restrictions.
- Prepare optional Google linking with local reauthentication and revocable provider-specific access checks. Keep linking and ordinary-user access to enhanced analysis disabled. Real Google linking remains unverified.
- Restore default address selection for the local Atlas connection. Local connectivity remains intermittent. See [deployment and rollback](docs/B24_DEPLOYMENT.md#u44-production-record).
- The owner confirmed all 14 synthetic production classifications on the [deployed application](docs/TESTING_AND_EVALUATION.md#production-smoke-tests). The latest enhanced analysis response failed evidence validation and the independent engine supplied the result.

## v1.2.0

Application revision `3b24b8268f3c904b051e60015626ac5a2954572c`. The release tag includes the closing documentation.

- Improved multilingual credential and payment detection, including recruitment deposits linked to employment promises across sentences.
- Added tall-image OCR splitting and transcript review. Simplified confirmation and separate enhanced-analysis and domain reputation consent in English, Hindi and Bengali.
- Added optional Google Safe Browsing v5 domain-root hash-prefix checks with local full-hash verification.
- Integrated optional enhanced analysis with server-side eligibility checks, evidence validation, risk protection, quotas, cooldowns and operational monitoring. Ordinary registration and login remain unchanged.
- Verified live assisted scoring for an authorized adult pilot with MFA. Other integrations remained disabled because of eligibility or capacity constraints. Full failover and recovery were simulated. The independent detection engine remains available.

See [production evidence and test limits](docs/TESTING_AND_EVALUATION.md#production-smoke-tests) and [security and privacy](docs/SECURITY_AND_PRIVACY.md). OCR and free hosting remain resource constrained. Email delivery and recovery remain restricted. Keep the repository private pending credential revocation and asset rights review. No independent penetration test has been completed.

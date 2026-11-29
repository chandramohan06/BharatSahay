# Phase 4 — Deterministic Eligibility Engine Architecture

## 1. Executive Summary & Core Principle

BharatSahay Phase 4 introduces the **Deterministic Eligibility Engine** (`v1.0.0`), establishing the foundational principle:

> **THE LLM MUST NEVER MAKE THE FINAL ELIGIBILITY DECISION.**

The LLM is strictly confined to natural language understanding, user attribute extraction, unit normalization, and synthesizing grounded explanations. The actual eligibility verdict (`ELIGIBLE`, `NOT_ELIGIBLE`, `NEEDS_MORE_INFORMATION`, `INSUFFICIENT_VERIFIED_RULES`, or `RULE_CONFLICT`) is calculated purely and synchronously by a deterministic rules engine executing verified official scheme rules.

```
USER QUERY (Hindi / English / Hinglish)
            ↓
PHASE 3 QUERY UNDERSTANDING & PROFILE EXTRACTION
            ↓
STRUCTURED CITIZEN PROFILE (With Provenance)
            ↓
DETERMINISTIC ELIGIBILITY ENGINE (v1.0.0)
            ↓
VERIFIED SCHEME RULES & LOGICAL GROUPS
            ↓
RULE-BY-RULE EVALUATION
            ↓
ELIGIBLE / NOT_ELIGIBLE / NEEDS_MORE_INFORMATION / RULE_CONFLICT
            ↓
DETERMINISTIC REASONS (✓ / ✗ / ?)
            ↓
OFFICIAL PROVENANCE & CITATIONS
            ↓
GROUNDED AI EXPLANATION (Cannot Alter Engine Status)
            ↓
CITIZEN ELIGIBILITY UI
```

---

## 2. Structured Eligibility Rule Model

Rules are structured objects directly traceable to Phase 2 official gazettes and portals:

```typescript
export interface IEligibilityRule {
  ruleId: string;
  field: string;
  operator: RuleOperator;
  value: unknown;
  unit?: string;
  sourceReference?: string;
  explanation?: string;
  source?: IEligibilityRuleSource;
}
```

### Supported Operators (15 Operators)
The engine supports 15 comparison operators:
1. `EQUALS` / `EQUAL`: Case-insensitive string equality, exact boolean or numeric match.
2. `NOT_EQUALS` / `NOT_EQUAL`: Inverted equality.
3. `LESS_THAN`: Numeric `<`.
4. `LESS_THAN_OR_EQUAL`: Numeric `≤`.
5. `GREATER_THAN`: Numeric `>`.
6. `GREATER_THAN_OR_EQUAL`: Numeric `≥`.
7. `IN`: Case-insensitive array membership check.
8. `NOT_IN`: Disallow specified list membership.
9. `BETWEEN`: Inclusive numerical range `[min, max]`.
10. `NOT_BETWEEN`: Numerical range exclusion.
11. `EXISTS`: Attribute presence check.
12. `NOT_EXISTS`: Attribute absence check.
13. `CONTAINS`: Substring or array element containment.
14. `NOT_CONTAINS`: Substring or array element non-containment.
15. `MATCHES`: Regular expression matching.

---

## 3. Logical Rule Groups

Complex government policies require Boolean logic:
- `ALL`: Conjunction (AND). Passes only if all child rules/subgroups evaluate to `PASS`. If any child fails, group evaluates to `FAIL`. If any is unknown without failure, evaluates to `UNKNOWN`.
- `ANY`: Disjunction (OR). Passes if at least one child evaluates to `PASS`.
- `NOT`: Inversion. Inverts the child evaluation result.

Groups support arbitrary nesting.

---

## 4. Normalization Engine

### Currency Normalization
- Indian numbering system units:
  - `₹2 lakh` / `2.5 Lakh` → `200000` / `250000` INR
  - `₹50,000` → `50000` INR
  - `1.5 cr` / `1.5 crore` → `15000000` INR
- Preserves decimal precision while stripping currency symbols (`₹`, `Rs.`, commas).

### Land Unit Normalization
- Standardized to `acre`:
  - `1 hectare` = `2.47105 acres`
  - Normalized comparisons allow rules defined in acres to evaluate profiles supplied in hectares without false mismatches.
- Ambiguous or unconvertible units trigger `NEEDS_MORE_INFORMATION`.

---

## 5. Non-Negotiable Safety & Privacy Rules

### Zero Default Assumptions
- Missing age: **NEVER** assumed.
- Missing income: **NEVER** assumed to be ₹0.
- Missing land: **NEVER** assumed to be 0 or owned.
- Missing farmer status: **NEVER** assumed.
- Missing state: **NEVER** assumed to be user's current IP location.
If any mandatory criterion lacks verified user data, the engine returns `NEEDS_MORE_INFORMATION` with the exact list of missing attributes.

### Privacy By Design
- Raw citizen profiles are evaluated in-memory and **never logged** to disk or audit logs.
- Evaluation events log only metadata (`evaluationId`, `schemeCode`, `status`, timestamp) using anonymized identifiers (`ELG-${timestamp}-${random}`).

---

## 6. Official Provenance & Citations

Every evaluated rule preserves linkage back to Phase 2 verified sources:
- `sourceId`
- `section` (e.g. `Eligibility Criteria - Section 2`)
- `pageNumber`
- `sourceUrl` (e.g. `https://pmkisan.gov.in`)

---

## 7. API Endpoints

### 1. `POST /api/v1/eligibility/evaluate`
Direct, sub-millisecond evaluation for structured profile inputs.
- **Request**:
  ```json
  {
    "schemeId": "SCHEME_PM_KISAN",
    "profile": {
      "farmerStatus": { "value": true, "provenance": "USER_STATED" },
      "landHolding": { "value": 3, "unit": "acre", "provenance": "USER_STATED" }
    }
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "evaluationId": "ELG-1790279443956-NCTK2TE",
      "status": "ELIGIBLE",
      "schemeCode": "SCHEME_PM_KISAN",
      "schemeName": "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
      "versionNumber": 1,
      "engineVersion": "1.0.0",
      "passedRules": ["pmkisan_farmer_status", "pmkisan_land_holding"],
      "citations": [...]
    }
  }
  ```

### 2. `POST /api/v1/eligibility/check`
Conversational natural-language evaluation for Hindi, English, and Hinglish queries.
Integrates Phase 3 query understanding + heuristic fallback + deterministic engine + grounded AI explanation.

### 3. `GET /api/v1/eligibility/schemes/:id/rules`
Returns published verified rules and official sources for the specified scheme.

---

## 8. Verification & Test Metrics

- **Unit Tests (`tests/eligibilityEngine.test.ts`)**: 27/27 passed. Covers all 15 operators, rule groups (`ALL`/`ANY`/`NOT`), missing information, unit/currency normalization, citations, and adversarial injection defense.
- **Integration Tests (`tests/eligibilityApi.test.ts`)**: 8/8 passed. Covers API contract, rate limiting, natural language pipeline, and validation.
- **Full Backend Suite**: 66/66 Jest tests passed across all 6 test suites with 0 regressions.
- **Python AI Suite**: 13/13 Pytest tests passed.
- **Phase 2 Data Validation**: 0 errors across 16 canonical government schemes.
- **Evaluation Speed**: Average rule evaluation latency: **0.140 ms** (sub-millisecond).

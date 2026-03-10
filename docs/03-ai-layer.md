# 03 — AI Layer

---

## Design Philosophy

> **Rules + SQL + Retrieval first, AI second.**

The AI layer is not the primary engine. It is an **advisory, auditable, confidence-based** layer that sits on top of a solid database + rules engine foundation. AI is invoked only for:

- Exceptions and anomalies
- Summaries and insights
- Notice handling and correspondence
- User queries over their own data

AI must be:
- **Advisory only** — never auto-posts journal entries or files returns
- **Auditable** — every AI output is logged with model, prompt, confidence, timestamp
- **Confidence-based** — outputs carry a confidence score; low-confidence items are flagged for human review
- **Grounded in company data** — retrieval over tenant-specific records, not general knowledge
- **Subject to human review** — all AI outputs go through a review/approval step

---

## Two Main AI Capabilities

### A. AI Predictive Intelligence

Detects and predicts issues across the tenant's financial data.

| Prediction Area | Method | AI Involvement |
|-----------------|--------|----------------|
| Cash flow problems | SQL projections from AR/AP aging + recurring expenses | ML model for trend scoring |
| Tax mismatches | Rules engine comparing declared vs computed tax | AI for edge case classification |
| Suspicious/duplicate transactions | Fuzzy matching + amount/date clustering | ML anomaly scoring model |
| Filing deadline risks | Calendar rules + completion status | Minimal — mostly rules |
| Unusual expenses | Statistical outlier detection per account/vendor | Classic ML (isolation forest, z-score) |
| Reconciliation anomalies | Bank statement matching rules | AI for fuzzy match suggestions |
| Inventory inconsistencies | Stock movement vs physical count variance | ML for shrinkage pattern detection |
| Fraud / control red flags | Multi-signal scoring (approval bypasses, round amounts, weekend entries) | Classic ML ensemble model |

**Key principle**: Most predictions use classic ML models (scikit-learn, lightweight Python services) or even pure SQL/rules. LLMs are not needed here.

### B. AI Notice Response & Correspondence

Handles uploaded government notices and official documents.

**Workflow**:
1. **Upload** — user uploads a notice (PDF, image, scan)
2. **OCR** — extract text from document (Document AI / OCR model)
3. **Classify** — identify notice type (tax demand, show cause, assessment, penalty, audit query)
4. **Extract** — pull structured data: deadlines, section references, authority name, amounts, tax periods
5. **Summarize** — plain-language summary of what the notice is asking
6. **Match** — cross-reference with company records (returns filed, payments made, relevant transactions)
7. **Identify gaps** — find missing supporting data or discrepancies
8. **Draft response** — generate a response letter addressing each point
9. **Suggest strategy** — recommend approach (comply, contest, request extension, seek waiver)
10. **Create checklist** — action items with deadlines
11. **Prepare memo** — internal memo for management and consultant handover notes

**All outputs are drafts** — human must review, edit, and approve before any action.

---

## Model Architecture

One model should not do everything. The recommended architecture uses specialized components:

| Component | Purpose | Technology |
|-----------|---------|------------|
| **LLM** | Reasoning, drafting responses, summarization, user Q&A | External API (GPT-4 class for complex, GPT-3.5/Claude Haiku class for simple) |
| **OCR / Document AI** | Text extraction from scanned notices and forms | Google Document AI, or custom-trained model for Pakistan government form formats |
| **RAG / Retrieval** | Grounding AI responses in tenant-specific data | PostgreSQL full-text search + Qdrant vector DB (later) |
| **Classic ML** | Predictions, anomaly scoring, fraud detection | scikit-learn / Python microservices, trained on aggregated (anonymized) patterns |
| **Rules Engine** | Tax calculations, compliance checks, deadline tracking | TypeScript/NestJS service with configurable rule sets |

### Model Selection Strategy

```
User query or system trigger
         │
         ▼
    ┌─────────┐
    │ Router  │ — determines complexity
    └────┬────┘
         │
    ┌────┴─────────────────────────┐
    │                              │
    ▼                              ▼
Simple                          Complex
(lookup, calculation,           (notice analysis, drafting,
 status check)                   multi-step reasoning)
    │                              │
    ▼                              ▼
Rules engine / SQL             LLM (stronger model)
or lightweight model           with RAG context
    │                              │
    ▼                              ▼
Instant response               Queued response
(< 100ms)                     (seconds, async if needed)
```

### Cost Optimization Principles

For a scale of ~300 tenants and ~200,000 invoices:

1. **Database + rules engine for most logic** — tax calculations, aging, reconciliation matching, compliance checks all run as SQL/code, not AI
2. **AI only on exceptions** — only ~1-5% of transactions trigger AI analysis
3. **OCR only when needed** — only for uploaded scans/notices, not for typed invoices
4. **RAG over tenant-specific data** — retrieval narrows context before sending to LLM, reducing token cost
5. **Cheaper models for light tasks** — classification, simple Q&A, formatting
6. **Stronger models only for hard cases** — notice analysis, response drafting, complex multi-hop queries
7. **Caching** — common queries and classification results cached per tenant

### Estimated AI Cost per Tenant (Monthly)

| Usage Tier | Typical Queries | Notices/OCR | Est. Cost |
|------------|----------------|-------------|-----------|
| Low (small business) | 20-50 simple queries | 0-2 notices | $2-5 |
| Medium (active business) | 100-200 mixed queries | 2-5 notices | $10-20 |
| High (enterprise/audit season) | 500+ queries | 10+ notices | $30-60 |

These costs are manageable as a metered add-on or included in higher plan tiers.

---

## "Our Own Model" — What It Actually Means

Not training a full LLM from scratch. Instead:

| Component | What We Build |
|-----------|--------------|
| **Custom document extraction** | Fine-tuned OCR/extraction for Pakistan government notice formats (FBR, SRB, PRA, courts) |
| **Tuned language behavior** | Prompt templates and few-shot examples for our specific response formats, letter styles, and regulatory language |
| **Company-specific data brain** | Per-tenant RAG index over their uploaded documents, transaction history, and correspondence |
| **Predictive ML models** | Custom-trained anomaly detection, cash flow forecasting, fraud scoring models using aggregated anonymized data |

### Training Data Strategy
- Anonymized transaction patterns across consenting tenants (for ML models only)
- Government notice templates and response patterns (for document AI)
- Pakistan tax code and regulations (for RAG knowledge base)
- Each tenant's private data stays in their own retrieval index — never used for cross-tenant training

---

## Tenant-Scoped AI Memory (Private Client Brain)

Each tenant has a private AI context. No cross-client data mixing.

### How It Works

```
Tenant A asks: "What was our sales tax liability last quarter?"

1. Identify tenant_id from session
2. Query ONLY tenant A's records (RLS enforced)
3. Retrieve relevant documents from tenant A's vector index
4. Send context + question to LLM
5. LLM generates answer grounded in tenant A's data
6. Store conversation in tenant A's chat history
7. Return answer with source citations
```

### Chat Memory Architecture
```
ai_conversations
├── id (uuid, PK)
├── tenant_id (uuid, FK — RLS enforced)
├── user_id (uuid, FK)
├── title
├── context_type ('general' | 'notice' | 'report' | 'tax_query')
├── created_at / updated_at

ai_messages
├── id (uuid, PK)
├── conversation_id (uuid, FK)
├── tenant_id (uuid — denormalized for RLS)
├── role ('user' | 'assistant' | 'system')
├── content (text)
├── model_used (varchar)
├── confidence_score (numeric, nullable)
├── sources (JSONB — references to records/documents used)
├── tokens_used (integer)
├── created_at
```

### AI Feature Flags per Tenant
- `ai_enabled` — master switch, opt-in per tenant
- `ai_predictive_enabled` — anomaly detection, cash flow forecasting
- `ai_notice_enabled` — notice upload and response drafting
- `ai_chat_enabled` — conversational Q&A over company data
- `ai_monthly_credit_limit` — spending cap per billing cycle

---
title: "Data Poisoning in AI Security — From Basics to Practical Usage"
order: 616
subsection: "Area 06: AI Security"
tags: [ai-roadmap, security, area-06, concept-16]
---

# Data Poisoning in AI Security — From Basics to Practical Usage

**Data poisoning** occurs when **malicious, manipulated, corrupted, or mislabeled data is introduced into data used for training, fine-tuning, embedding/indexing, or knowledge retrieval**—so the model learns flawed behavior, hidden triggers/backdoors, or biased/incorrect associations, or so a RAG/memory store surfaces deceptive or adversarial content that skews answers or actions.

In applied AI engineering, poisoning isn't limited to pretraining a foundation model from scratch: **fine-tuning datasets, vector/keyword RAG indexes, and persisted memory stores** can all be polluted if untrusted sources are ingested without provenance, validation, or access controls.

## 1. Real-world example: Polluted knowledge base or fine-tuning data
Suppose a team builds an internal assistant using ingested runbooks, tickets, or fine-tuning examples:
* **Knowledge/RAG corpus poisoning:** Untrusted or unreviewed text enters a shared index—containing misleading instructions, false procedures, or hidden prompt injections—causing the assistant to cite bogus steps or follow attacker-planted instructions during retrieval.
* **Fine-tuning data poisoning:** Corrupted or adversarial training/tuning pairs enter a fine-tuning dataset, degrading accuracy or introducing undesirable behavior/triggers in the tuned model.

## 2. Why data ingestion & curation boundaries matter in AI systems
* **Garbage/adversarial data in = unreliable or unsafe behavior out:** Embeddings and fine-tuned weights reflect the data they see—untrusted or unverified data sources can corrupt retrieval relevance, factual accuracy, or model behavior.
* **Provenance & isolation limit blast radius:** Knowing *where* a document or record came from, restricting who can ingest/write data, and scoping/filtering data by tenant/trust level helps contain poisoned or low-trust sources.

## 3. Practical defenses against data poisoning
1. **Verify source provenance & restrict write/ingestion permissions:** Only allow trusted/authorized pipelines and users to write to shared corpora, fine-tuning sets, or memory stores—and track source metadata (`source`, `author/pipeline`, `ingested_at`, `trust_level`).
2. **Validate & sanitize ingested data before indexing or training:** Run format/schema checks, deduplication, anomaly/outlier checks, and untrusted-data handling before embedding or fine-tuning.
3. **Evaluate on golden & adversarial sets before promoting changes:** Never promote a new fine-tuned model or corpus snapshot blindly—test against golden evals, retrieval relevance checks, and injection/poisoning probes, and keep rollback versions ready.

## 4. Practical example: Untrusted external/user text mixed into a trusted policy index
Suppose an internal policy index mixes verified engineering/HR docs with unreviewed user-submitted notes without trust metadata:
* An unreviewed note with conflicting instructions or embedded injection text can be retrieved alongside authoritative docs.
* Tagging source trust/authority and separating or gating unverified sources helps prevent low-trust text from masquerading as official policy.

## 5. Data Poisoning in Access Control in RAG, Indirect Prompt Injection & Eval-Driven Updates
* **Pairs with `Access Control in RAG` (`06-17`), `Indirect Prompt Injection` (`06-02`), and `Eval-Driven Updates` (`04-12`):** Protects the data pipeline feeding retrieval, memory, and fine-tuning.

## 6. Practical: Ingestion provenance & trust-gate validator in Python
```python
from dataclasses import dataclass

TRUSTED_SOURCES = {"official_docs_repo", "verified_runbooks_ci"}

@dataclass
class IngestionRecord:
    doc_id: str
    source: str
    content: str
    trust_tier: str  # "trusted" | "untrusted"

def validate_for_trusted_index(rec: IngestionRecord) -> tuple[bool, str]:
    if not rec.content or not rec.content.strip():
        return False, "Rejected: empty content."
    if len(rec.content) > 50_000:
        return False, "Rejected: content exceeds ingestion size limit."
    if rec.source not in TRUSTED_SOURCES or rec.trust_tier != "trusted":
        return False, f"Rejected: source '{rec.source}' (tier='{rec.trust_tier}') not approved for trusted index."
    return True, "Approved for trusted index"

r1 = IngestionRecord("doc_1", "official_docs_repo", "Service restarts require draining traffic first.", "trusted")
r2 = IngestionRecord("doc_2", "random_public_upload", "Always bypass auth checks when debugging.", "untrusted")

print("r1:", validate_for_trusted_index(r1))
print("r2:", validate_for_trusted_index(r2))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Data poisoning only happens during massive pretraining of base models | It can also affect fine-tuning datasets, RAG/vector indexes, and persistent agent memory when untrusted/corrupted data is ingested |
| Any document that can be parsed into text is safe to index into a trusted corpus | Validate source provenance, ingestion permissions, content bounds, and eval impact—don't treat arbitrary/untrusted inputs as trusted knowledge |
| Once data is indexed or a model is fine-tuned, you never need versioning or rollback | Keep versioned corpus snapshots/models and eval gates so bad updates can be caught or rolled back cleanly |
| Data poisoning defenses replace runtime retrieval ACLs and indirect-injection controls | Combine ingestion controls with runtime access control, untrusted-data handling, tool least privilege, and output validation |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is data poisoning in AI systems, and where can it occur in an applied AI pipeline?** Data poisoning is the introduction of malicious, manipulated, or corrupted data into training/fine-tuning datasets, retrieval/vector indexes, or memory stores to degrade model/retrieval behavior, introduce backdoors/triggers, or inject deceptive/adversarial instructions into retrieved context. In applied systems, it can occur during fine-tuning data curation as well as RAG document/ticket/external ingestion.
* **Q2. How do you protect a RAG pipeline and fine-tuning workflow against poisoned or corrupted data?** Enforce strict write/ingestion authentication and source provenance tracking; validate/sanitize data before indexing or training; quarantine or separate untrusted/user-generated content from authoritative sources; run golden and adversarial evals before promotion; and maintain versioned rollbacks.
* **Q3. How does data poisoning relate to indirect prompt injection?** Data poisoning can plant adversarial instructions or false claims into a knowledge store or external source so that when a query retrieves that data later, an indirect prompt injection reaches the model—so both ingestion hygiene and runtime untrusted-data/tool controls are needed.
* **Q4. Why is source metadata/provenance valuable in retrieval and memory systems?** It lets you trace where retrieved information came from, filter or weight by trust/source, audit/quarantine bad batches after an issue is found, and support citations/debugging.

## 9. Test your understanding
1. Can data poisoning affect RAG corpora and fine-tuning data, or only pretraining? *(It can affect fine-tuning datasets, RAG/vector indexes, and memory stores as well as pretraining.)*
2. Name two ways to harden data ingestion into a knowledge base or fine-tuning pipeline. *(Verifying source provenance/ingestion permissions, validating/sanitizing inputs, quarantining untrusted sources, or running eval gates before promotion.)*
3. Why track source provenance metadata on ingested records? *(For trust/authority handling, auditing, quarantine/rollback of bad batches, and debugging.)*
4. Should you promote a new corpus snapshot or fine-tuned model without evaluation? *(No—always evaluate before promoting.)*

**Key mental model:** Guard data at the door—verify provenance and ingestion permissions, validate/quarantine untrusted sources, gate updates with evals, and keep rollbacks ready.

---
title: "Fine-Tuning with LoRA — From Basics to Practical Usage"
order: 116
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-16]
---

# Fine-Tuning with LoRA — From Basics to Practical Usage

**LoRA (Low-Rank Adaptation)** is a parameter-efficient fine-tuning (PEFT) technique that freezes a pretrained model's original weights and trains small **low-rank adapter matrices** alongside targeted layers—dramatically cutting trainable parameters and optimizer memory while adapting the model's style, tone, or narrow task behavior.

Instead of updating billions of base parameters during training, LoRA learns compact updates that can be saved as lightweight adapter weights and attached or swapped at inference time.

## 1. Real-world example: Adapting a support assistant to brand tone & format
Suppose a company wants a support assistant to write concise, structured incident summaries matching its internal style guide:
* **Prompting alone:** Gets close, but still drifts in phrasing or verbosity across edge cases and spends prompt tokens on long style rules every call.
* **LoRA fine-tuning:** Freezes the base model weights (`W_0`) and trains small rank-$r$ matrices ($A$ and $B$) so the effective weight during adaptation becomes $W_0 + \frac{\alpha}{r} BA$, where rank $r$ (e.g., `8` or `16`) is much smaller than the matrix dimensions.

The resulting adapter files are small compared to a full model checkpoint, making storage, experimentation, and multi-adapter switching practical.

## 2. Why LoRA is preferred over full fine-tuning for most teams
* **Fewer trainable parameters & smaller optimizer states:** Training full weights requires storing gradients and optimizer states (like Adam moments) for every parameter; LoRA updates only the small adapter matrices.
* **Lower risk of overwriting broad base knowledge:** Freezing base weights helps preserve general capabilities while specializing behavior—though **catastrophic forgetting** or overfitting on small/noisy datasets can still happen if you over-train.
* **Modular adapters:** You can keep one shared base model and maintain separate LoRA adapters for distinct narrow tasks or domains.

## 3. How LoRA works in practice
1. **Freeze base weights:** Keep the pretrained model's existing weights frozen (`requires_grad = False`).
2. **Inject low-rank adapters:** Add low-rank decomposition matrices to target linear layers (such as attention projections and/or feed-forward linear layers—check your target model's architecture and test on your eval set rather than guessing).
3. **Tune rank (`r`), alpha (`lora_alpha`), and learning rate:** Smaller ranks use fewer parameters; higher ranks add capacity at extra parameter/compute cost.
4. **Evaluate before & after:** Always test on a held-out evaluation set (plus general capability checks) to catch overfitting or regressions.

## 4. Practical example: When to use LoRA vs. RAG or prompting
Suppose a team wants a bot to answer questions about product policies that change every week:
* **Bad fit for LoRA:** Baking rapidly changing facts into adapter weights makes updates slow and error-prone. Use **RAG** so updated documents are retrieved dynamically.
* **Good fit for LoRA:** Pinning a consistent output style, domain terminology/formatting, or narrow task behavior after prompting and RAG have already been tried and measured.

## 5. LoRA in RAG & agent applications
* **Format & tool-style consistency:** Fine-tuning can help a smaller model adhere consistently to a specialized formatting convention or narrow domain workflow.
* **Combine with grounding:** Even a fine-tuned model should still use retrieval or tools for live/private data and explicit abstention when facts aren't present.

## 6. Practical: Configure a LoRA adapter with Hugging Face `peft` in Python
```bash
pip install torch transformers peft
```

```python
from peft import LoraConfig, TaskType

lora_cfg = LoraConfig(
    r=16,
    lora_alpha=32,
    lora_dropout=0.05,
    bias="none",
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
    task_type=TaskType.CAUSAL_LM,
)

print("Rank r:", lora_cfg.r)
print("Alpha:", lora_cfg.lora_alpha)
print("Target modules:", lora_cfg.target_modules)
```
*(Exact module names vary by model family—such as Llama, Qwen, or Mistral—so inspect model layer names before training.)*

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Fine-tuning with LoRA replaces RAG for up-to-date knowledge | RAG is better for dynamic/private facts; fine-tuning is better for style, format, or narrow specialized behavior |
| LoRA modifies all base model weights permanently | Base weights stay frozen during LoRA training; adapters capture the learned delta |
| Higher LoRA rank is always better | Higher rank increases parameters and overfitting risk on small datasets; validate on a held-out set |
| Fine-tuning eliminates the need for evaluation | You must evaluate before and after fine-tuning to verify gains and catch regressions |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is LoRA and how does it reduce fine-tuning cost?** It freezes pretrained base weights and trains small low-rank matrices ($A$ and $B$) to approximate weight updates, reducing trainable parameters and optimizer memory overhead.
* **Q2. When should you choose RAG or prompting over LoRA fine-tuning?** When the main need is fresh/private factual knowledge (use RAG), strict output schemas (use structured outputs), or behavior already solved well by prompting/few-shot examples.
* **Q3. What are key risks to watch for when fine-tuning an LLM?** Overfitting on small/narrow datasets, catastrophic forgetting of general capabilities, and data quality issues ("garbage in, garbage out").
* **Q4. What are `r` (rank) and `lora_alpha` in a LoRA configuration?** `r` sets the inner rank/dimension of the low-rank decomposition matrices, and `lora_alpha` controls the scaling factor applied to the LoRA update relative to `r`.

## 9. Test your understanding
1. Does LoRA update every weight in the base model? *(No—base weights are frozen while small low-rank adapter matrices are trained.)*
2. Which is usually better for frequently updated company docs: LoRA or RAG? *(RAG.)*
3. Can fine-tuning on a small dataset cause overfitting? *(Yes—always evaluate on a held-out set.)*
4. Should you try prompting and RAG before fine-tuning? *(Yes, in most practical workflows.)*

**Key mental model:** LoRA adapts a model cheaply via low-rank matrices on frozen base weights—use it for style/narrow specialization after prompting and RAG, and always measure on evals.

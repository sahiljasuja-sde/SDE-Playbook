---
title: "Quantization in LLMs — From Basics to Practical Usage"
order: 118
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-18]
---

# Quantization in LLMs — From Basics to Practical Usage

**Quantization** represents model weights (and sometimes activations or KV cache) using **fewer bits** (such as 8-bit or 4-bit instead of 16-bit/32-bit floating point) to shrink memory footprint and speed up inference—typically with a small trade-off in numerical precision and model quality.

Because LLM weights and KV caches take substantial memory, quantization is one of the most practical ways to fit models onto hardware and improve serving efficiency.

## 1. Real-world example: Hosting an open-weight model on a single GPU
Suppose you want to self-host a mid-sized open-weight model (`e.g., 8B` or `14B` parameters):
* At `16-bit` (`FP16` / `BF16`), model weights alone take roughly `2 bytes` per parameter (plus KV cache and runtime overhead).
* At `8-bit` (`INT8` / `FP8`) or `4-bit` (`INT4` / `NF4`), weight memory drops roughly by `~2x` or `~4x` respectively (excluding overhead), letting you fit larger models or serve more concurrent requests on the same GPU.

## 2. Why quantization matters in production inference
* **Memory savings:** Smaller bit-widths reduce VRAM needed for model weights, leaving more room for **KV cache** and larger batch sizes.
* **Bandwidth & speed:** Moving fewer bytes from memory to compute units can improve throughput and token generation speed, especially in memory-bandwidth-bound decoding.
* **Small quality trade-off:** Mapping continuous floating-point numbers into fewer discrete levels introduces rounding/quantization error—usually small on well-quantized models, but worth verifying on your actual task.

## 3. Common quantization concepts
* **Post-Training Quantization (PTQ):** Quantizes an already-trained model (using calibration data or direct conversion) without full retraining.
* **Quantization-Aware Training (QAT):** Simulates quantization effects during training so weights adapt to lower precision.
* **Weights vs. activations vs. KV cache:** Weight-only quantization shrinks stored parameters; quantizing activations or KV cache can further save memory/compute depending on hardware and runtime support.

## 4. Practical example: Testing 4-bit vs. 8-bit vs. 16-bit on your eval set
Suppose your app extracts structured JSON and answers domain questions:
* Don't assume 4-bit has zero impact on *your* hardest edge cases (like subtle math, code edge cases, or rare formatting rules).
* Run the **same golden eval suite** across `BF16/FP16`, `8-bit`, and `4-bit` quantized versions, comparing accuracy, latency, and throughput side by side.

## 5. Quantization in RAG & AI system design
* **Self-hosted inference cost:** Quantization helps fit models onto fewer or cheaper GPUs and increases concurrent request capacity by freeing VRAM for KV cache.
* **Pair with system metrics:** Measure **TTFT**, **p95 latency**, **throughput**, and **eval score** together rather than looking at model size alone.

## 6. Practical: Illustrative symmetric INT8 quantization & dequantization in NumPy
```bash
pip install numpy
```

```python
import numpy as np

weights_fp32 = np.array([-0.84, -0.21, 0.0, 0.43, 0.96], dtype=np.float32)

# Symmetric INT8 scaling factor: map max abs value to 127
max_abs = np.max(np.abs(weights_fp32))
scale = max_abs / 127.0 if max_abs > 0 else 1.0

weights_int8 = np.clip(np.round(weights_fp32 / scale), -127, 127).astype(np.int8)
reconstructed_fp32 = weights_int8.astype(np.float32) * scale

print("Original FP32:     ", weights_fp32)
print("Quantized INT8:    ", weights_int8)
print("Dequantized FP32:  ", np.round(reconstructed_fp32, 4))
print("Max abs error:     ", round(float(np.max(np.abs(weights_fp32 - reconstructed_fp32))), 6))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Quantization always improves quality | It compresses precision to save memory/speed; quality usually stays close or slightly degrades—verify on evals |
| 4-bit quantization divides total GPU memory by 4 across the whole server | Weight size shrinks roughly ~4x vs. 16-bit, but activations, KV cache, and runtime overhead still take memory |
| Every GPU/runtime accelerates every quantized format equally | Speedups depend on hardware support (e.g., tensor cores/kernels) and inference engine implementation |
| Quantization and fine-tuning are the same thing | Quantization reduces numerical precision/bit-width; fine-tuning adapts model behavior on data |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is LLM quantization and why is it used in production?** It represents weights (and optionally activations/KV cache) in lower bit-widths like 8-bit or 4-bit to cut memory usage, improve hardware fit/throughput, and lower serving cost with a small precision trade-off.
* **Q2. What is the difference between PTQ and QAT?** Post-Training Quantization (PTQ) quantizes a trained model (often with a calibration set), whereas Quantization-Aware Training (QAT) models quantization behavior during training so the network adapts to lower precision.
* **Q3. How does lower-bit weight quantization affect serving capacity?** It reduces VRAM spent on static model weights, allowing larger models to fit or freeing GPU memory for more KV cache and concurrent requests.
* **Q4. How do you decide between 4-bit, 8-bit, and 16-bit in production?** Benchmark all candidates on your domain eval set for accuracy alongside latency, throughput, and GPU memory/cost.

## 9. Test your understanding
1. Does quantization use more bits or fewer bits per weight? *(Fewer bits, such as 8-bit or 4-bit instead of 16-bit/32-bit.)*
2. What is the main trade-off of quantization? *(Lower memory/compute cost vs. potential minor quality loss from reduced precision.)*
3. Why should you test quantized models on your own eval set? *(Because precision sensitivity varies by task, model, and quantization method.)*
4. Does quantizing weights eliminate KV cache memory completely? *(No—KV cache still uses memory based on batch size, sequence length, and model dimensions.)*

**Key mental model:** Quantization trades a small amount of numerical precision for lower memory and faster/cheaper inference—always verify quality on your eval suite.

# StreamJIT

**Duplex inference for Timely Proactive Video Interaction**

[🌐 Project page](https://yxy0807.github.io/StreamJIT/) · [📄 arXiv:2612.15490](https://arxiv.org/abs/2612.15490) · [PDF](assets/StreamJIT.pdf) · [📚 Citation](https://yxy0807.github.io/StreamJIT/#citation)

Xuyi Yang\*, Xiaohan Wang\*, Wenhao Zhang, Chenlong Wang, Ziyu Xu, Hohin Kwan, Zheng Ji, Songlin Yang, and Anyi Rao. \*Equal contribution.

StreamJIT prepares candidate answers while observing a video. A temporal notification module decides when to deliver an answer, allowing a monitoring request to distinguish a new event from one that is still in progress.

![A monitoring request to alert once per dip, illustrated with a sandwich being dipped into egg](assets/notification-example.webp)

## 📊 Results

On the JIT-Respond main evaluation (77 requests), StreamJIT fulfills 38.96% of requests, compared with 15.58% for Qwen3-VL-4B-Instruct. Success requires a timely notification for every target and zero extra notifications. In the single-H100 execution-mode comparison, advance preparation reduces mean onset-to-delivery latency from 1.36 s with triggered asynchronous execution to 0.92 s.

## 📦 Release status

| Resource | Availability |
| --- | --- |
| Paper | [arXiv](https://arxiv.org/abs/2612.15490) · [PDF](assets/StreamJIT.pdf) |
| Project page | [Live site](https://yxy0807.github.io/StreamJIT/) |
| 💻 Model and evaluation code | Coming soon |
| 🗂️ JIT-Respond dataset | Coming soon |

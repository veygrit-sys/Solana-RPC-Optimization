# Bilingual paper candidate / 日英改訂候補

同じバンクと完全な索引を前提に、正常な合成100件・32 BデータのJSON本文は43,461→22,100 B、要求100→1。一件では本文が460→469 B。HTTP全体、並列往復、公式環境の性能は未計測。

With the same trusted bank and a complete index, 100 synthetic accounts with 32-byte payloads yielded 43,461 versus 22,100 JSON-body bytes and 100 versus one method call. One account increased from 460 to 469 bytes. End-to-end HTTP, parallel round trips and official deployment performance remain open.

[Source revision](https://github.com/veygrit-sys/Solana-Systems-Research/blob/d4cc272fc51bd49730341fcb51a2374f54406f15/research/verification/20261228-1750-rpc2-same-view-json-batching/README.md)。

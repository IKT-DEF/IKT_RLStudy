// 统一数据生成器（MINSTD 线性同余）：每份合约给出种子，按顺序调用 nxt()
unsigned long long X;
unsigned nxt() { X = X * 48271 % 2147483647; return (unsigned)X; }

#include <stdio.h>
int main(void) {
    /* 全部换成“72 MHz 时钟的周期数”来算，避免浮点误差 */
    const unsigned long period = 72000000UL / 50;  /* 20 ms = 1 440 000 个时钟 */
    const unsigned long span = 72000000UL / 500;   /* 0.5→2.5 ms 的 2 ms = 144 000 个时钟 */
    /* 0.1° 分辨率：180° 要分成 1800 份，每份 80 个时钟，所以 PSC+1 ≤ 80 */
    for (unsigned long d = span / 1800; d >= 1; d--) {      /* d = PSC + 1，从大往小试 */
        if (period % d || (span / 1800) % d) continue;     /* 20 ms 和每 0.1° 都要是整数个计数 */
        if (period / d > 65536) continue;                /* ARR 是 16 位 */
        printf("PSC = %lu, ARR = %lu, CCR(90deg) = %lu\n", d - 1, period / d - 1, 72000000UL * 3 / 2000 / d);
        break;
    }
    return 0;
}

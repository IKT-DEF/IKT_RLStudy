#include <stdio.h>
int main(void) {
    double pclk = 36e6, baud = 921600;
    double div = pclk / (16 * baud);                /* USARTDIV = 2.4414 */
    unsigned mant = (unsigned)div;
    unsigned frac = (unsigned)((div - mant) * 16 + 0.5);   /* 小数部分 4 位，四舍五入 */
    if (frac == 16) { mant++; frac = 0; }           /* 舍入进位到整数部分 */
    unsigned brr = mant << 4 | frac;
    double real = pclk / (16 * (mant + frac / 16.0));
    printf("BRR = %u (0x%X), real = %.1f bps, error = %+.3f%%\n", brr, brr, real, (real / baud - 1) * 100);
    return 0;
}

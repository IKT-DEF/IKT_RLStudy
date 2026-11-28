#include <stdio.h>
int main(void) {
    double adcclk = 12e6; int ch = 4;
    const double ts[] = {1.5, 7.5, 13.5, 28.5, 41.5, 55.5, 71.5, 239.5};
    printf("55.5 周期: 每通道 %.2f kHz\n", adcclk / (ch * (55.5 + 12.5)) / 1e3);
    for (int i = 7; i >= 0; i--) {                 /* 从长往短找第一个满足 ≥100 kHz 的 */
        double fs = adcclk / (ch * (ts[i] + 12.5));
        if (fs >= 100e3) { printf("最长可选 %.1f 周期 -> %.1f kHz\n", ts[i], fs / 1e3); break; }
    }
    return 0;
}

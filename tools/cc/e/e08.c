#include <stdio.h>
int main(void) {
    double vdd = 3.3, vol = 0.4, iol = 3e-3, cb = 200e-12, tr = 1000e-9;
    double rmin = (vdd - vol) / iol;                /* 再小，器件就拉不到 0.4 V 以下 */
    double rmax = tr / (0.8473 * cb);               /* 再大，上升沿就超时 */
    printf("Rmin = %.1f ohm, Rmax = %.0f ohm (快速模式 300 ns: %.0f ohm)\n", rmin, rmax, 300e-9 / (0.8473 * cb));
    return 0;
}

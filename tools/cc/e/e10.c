#include <stdio.h>
#include <math.h>
int main(void) {
    double baud = 19200; int smod = 1;
    double n1 = (1 << smod) / 32.0 * 11059200 / 12 / baud;    /* 256 - TH1 = 3.000 */
    printf("11.0592 MHz: TH1 = %d (0x%X)\n", 256 - (int)lround(n1), 256 - (int)lround(n1));
    double n2 = (1 << smod) / 32.0 * 12e6 / 12 / baud;        /* 3.255，只能取 3 */
    int th1 = 256 - (int)lround(n2);
    double real = (1 << smod) / 32.0 * 12e6 / 12 / (256 - th1);
    printf("12 MHz: TH1 = %d, real = %.1f bps, error = %+.2f%%\n", th1, real, (real / baud - 1) * 100);
    return 0;
}

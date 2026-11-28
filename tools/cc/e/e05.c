#include <stdio.h>
#include <math.h>
int main(void) {
    double clk = 72e6, f = 38e3;
    unsigned period = (unsigned)lround(clk / f);    /* ARR + 1：一周期的计数个数 */
    unsigned arr = period - 1, ccr = (unsigned)lround(period / 3.0);
    printf("ARR = %u, CCR = %u, f = %.1f Hz, duty = %.2f%%\n", arr, ccr, clk / period, 100.0 * ccr / period);
    return 0;
}

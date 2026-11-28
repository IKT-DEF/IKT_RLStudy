#include <stdio.h>
#include <math.h>
int main(void) {
    double R = 10e3, C = 100e-9, V = 3.3, vth = 2.0;
    double t = R * C * log(V / (V - vth));          /* 由 Vc = V(1 - e^(-t/RC)) 反解 */
    double cmin = 10e-3 / (R * log(V / (V - vth))); /* 要 10 ms 需要的电容 */
    printf("t = %.3f ms, Cmin = %.3f uF\n", t * 1e3, cmin * 1e6);
    return 0;
}

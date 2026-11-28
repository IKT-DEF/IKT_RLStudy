#include <stdio.h>
int main(void) {
    const double e24[] = {10,11,12,13,15,16,18,20,22,24,27,30,33,36,39,43,47,51,56,62,68,75,82,91};
    double vcc = 5.0, vf = 2.0, vol = 0.45, imax = 0.008;
    double rmin = (vcc - vf - vol) / imax;          /* 318.75 Ω：电阻不能比它小 */
    for (double dec = 1; dec <= 1e6; dec *= 10)
        for (int i = 0; i < 24; i++) {
            double r = e24[i] * dec;
            if (r >= rmin) { printf("R = %.0f ohm, I = %.3f mA\n", r, (vcc - vf - vol) / r * 1000); return 0; }
        }
    return 0;
}

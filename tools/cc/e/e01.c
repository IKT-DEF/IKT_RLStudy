#include <stdio.h>
#include <math.h>
int main(void) {
    double I = 3.0, dT = 10.0, k = 0.048;          /* 外层 k = 0.048，内层 k = 0.024 */
    double A = pow(I / (k * pow(dT, 0.44)), 1 / 0.725);   /* 截面积，单位 mil² */
    double t = 1.378;                               /* 1 oz 铜厚 ≈ 35 µm ≈ 1.378 mil */
    double w_mil = A / t, w_mm = w_mil * 0.0254;
    printf("A = %.1f mil^2, W = %.1f mil = %.3f mm\n", A, w_mil, w_mm);
    return 0;
}

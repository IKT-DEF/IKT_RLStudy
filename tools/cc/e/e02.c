#include <stdio.h>
#include <math.h>
int main(void) {
    double er = 4.4, h = 0.2, w = 0.35, t = 0.035;  /* 单位都用 mm，公式里只出现比值 */
    double z0 = 87.0 / sqrt(er + 1.41) * log(5.98 * h / (0.8 * w + t));
    printf("w/h = %.2f (公式适用 0.1~2.0), Z0 = %.2f ohm\n", w / h, z0);
    return 0;
}

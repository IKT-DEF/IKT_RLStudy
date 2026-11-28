#include <stdio.h>
int main(void) {
    double pre = 64, lsi = 40e3, want = 1.5;
    unsigned rlr = (unsigned)(want * lsi / pre) - 1;   /* (RLR+1) = 937.5 向下取整 = 937 */
    printf("RLR = %u, 名义 %.4f s, LSI=60k 时 %.4f s, LSI=30k 时 %.4f s\n", rlr,
           pre * (rlr + 1) / lsi, pre * (rlr + 1) / 60e3, pre * (rlr + 1) / 30e3);
    return 0;
}

#!/bin/bash
# 用 manimgl 按 1280×720、30fps 渲染全部线代动画
cd /home/claude/anim
mkdir -p final
for S in Combo Planes3D ColumnMachine GridTransform ShearArea Inverse Span3D NullSpace ChangeBasis Eigen EigenSplit LeastSquares Projection3D QuadAxes BowlSaddle; do
  xvfb-run -a -s "-screen 0 1920x1080x24" manimgl gl.py $S -w -m -c "#14171c" > log_hd_$S.txt 2>&1
  echo "$S $?" >> final/status.txt
  cp videos/$S.mp4 final/ 2>/dev/null
done
echo DONE >> final/status.txt

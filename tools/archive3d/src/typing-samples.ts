// IKT 改造版：原项目这里是从原 PV 截取的三个 38ms 短音（不在 MIT 授权内），已整体删除。
// 现在用程序合成三种略有差别的机械键击声：短促的噪声瞬态 + 衰减的高频共振，不含任何外部录音。
export const TYPING_SAMPLE_RATE = 48000;

function click(seed: number, body: number, ring: number, length = 0.038) {
  const n = Math.round(TYPING_SAMPLE_RATE * length), out = new Float32Array(n);
  let s = seed;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / TYPING_SAMPLE_RATE;
    const transient = rand() * Math.exp(-t * 900);          // 触点
    lp += (rand() - lp) * 0.18;                              // 低通噪声，模拟键帽“噗”的一下
    const thud = lp * Math.exp(-t * 160) * 0.6;
    const tone = Math.sin(2 * Math.PI * body * t) * Math.exp(-t * 220) * 0.35
      + Math.sin(2 * Math.PI * ring * t) * Math.exp(-t * 520) * 0.18;
    const edge = Math.min(1, i / 24, (n - i) / 96);          // 首尾淡变
    out[i] = (transient * 0.55 + thud + tone) * edge * 0.8;
  }
  return out;
}

/** 三个合成键击，播放时轮流取用（接口与原项目一致，供 audio.ts 使用）。 */
export const TYPING_SAMPLES: Float32Array[] = [
  click(11, 1850, 4200),
  click(29, 1620, 3900, 0.034),
  click(47, 2050, 4600, 0.04),
];

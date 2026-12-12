// IKT 改造版：原项目用 Novecento 字体描出的固定字形（字体许可不在 MIT 内），这里改成普通文字，
// 字体用本站已有的 Saira（SIL OFL）。接口保持不变：setText(前缀) 实现逐字出现。
import "./boot-lettering.css";

/** 原项目在这里加载授权字体；改造版不需要，直接返回。 */
export async function loadBootWebfonts() {
  return false;
}

export class BootLettering {
  private value: string | undefined;
  constructor(private host: HTMLElement, _keys: string[]) {
    host.classList.add("has-boot-lettering", "boot-lettering-text");
    host.dataset.letteringRenderer = "text";
    host.textContent = "";
  }
  useWebfonts() {}
  setText(value: string) {
    if (this.value === value) return;
    this.value = value;
    this.host.textContent = value;
  }
}

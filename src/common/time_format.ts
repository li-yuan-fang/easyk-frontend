/**
 * 将秒数转换为视频常用的时间格式
 * 例如: 65      -> "01:05"
 *       3661    -> "01:01:01"
 *       3661.5  -> "01:01:01.500"
 */

export interface FormatOptions {
  /** 是否显示小时位。'auto' 表示超过 1 小时才显示。默认 'auto' */
  showHours?: boolean | 'auto';
  /** 是否显示毫秒。默认 false */
  showMilliseconds?: boolean | 'auto';
  /** 毫秒分隔符，'.' 或 ','。默认 '.' */
  millisecondSeparator?: '.' | ',';
}

const pad = (n: number, len = 2): string => String(n).padStart(len, '0');

export function formatDuration(
  seconds: number,
  options: FormatOptions = {}
): string {
  const {
    showHours = 'auto',
    showMilliseconds = false,
    millisecondSeparator = '.',
  } = options;

  if (!Number.isFinite(seconds)) {
    throw new TypeError(`formatDuration 需要一个有限数字，收到: ${seconds}`);
  }

  const negative = seconds < 0;
  const abs = Math.abs(seconds);

  // 关键: 先换算成整数毫秒，避免浮点误差在分段取余时累积
  const totalMs = Math.round(abs * 1000);

  const ms = totalMs % 1000;
  const totalSeconds = Math.floor(totalMs / 1000);
  const s = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const m = totalMinutes % 60;
  const h = Math.floor(totalMinutes / 60);

  const shouldShowHours = showHours === true || (showHours === 'auto' && h > 0);
  const shouldShowMilliseconds = showMilliseconds === true || (showMilliseconds === 'auto' && ms > 0);

  const parts: string[] = [];
  if (shouldShowHours) parts.push(pad(h));
  parts.push(pad(m), pad(s));

  let result = parts.join(':');
  if (shouldShowMilliseconds) {
    result += `${millisecondSeparator}${pad(ms, 3)}`;
  }

  return negative ? `-${result}` : result;
}

/**
 * SRT 字幕时间格式: HH:MM:SS.mmm
 * 例如 3661.5 -> "01:01:01.500"
 */
export function formatVideoTime(seconds: number): string {
  // SRT 时间不支持负数，负值按 0 处理
  const safe = Math.max(0, seconds);
  return formatDuration(safe, {
    showHours: 'auto',
    showMilliseconds: 'auto',
    millisecondSeparator: '.',
  });
}

/**
 * 将常见的简单视频时间字符串转换为浮点秒数。
 *
 * 支持格式：
 *  - 纯秒数：     "0"、"90"、"0.00"、"90.5"
 *  - 分:秒：      "01:00"、"1:30"、"02:00.03"
 *  - 时:分:秒：   "01:02:03"、"01:02:03.456"
 *  - 逗号小数：   "00:01:02,345"（SRT 字幕风格）
 *
 * @throws 输入无法解析时抛出 Error
 */
export function decodeTime(input: string): number {
  if (typeof input !== 'string') {
    throw new TypeError(`decodeTime: 期望 string，实际收到 ${typeof input}`);
  }

  const str = input.trim();
  if (!str) {
    throw new Error('decodeTime: 输入为空字符串');
  }

  const parts = str.split(':');
  if (parts.length > 3) {
    throw new Error(`decodeTime: 无法解析 "${input}"（冒号段数过多）`);
  }

  const nums = parts.map((raw) => {
    const s = raw.trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$|^\.\d+$/.test(s)) {
      throw new Error(`decodeTime: "${input}" 中的 "${raw}" 无效`);
    }
    return Number(s);
  });

  // 从右往左：秒、分、时，每往上一层乘以 60
  //   [90]        -> 90
  //   [1, 30]     -> 1*60 + 30          = 90
  //   [1, 2, 3.5] -> 1*3600 + 2*60 + 3.5
  const total = nums.reduce((acc, v) => acc * 60 + v, 0);

  if (!Number.isFinite(total)) {
    throw new Error(`decodeTime: 无法解析 "${input}"`);
  }
  return total;
}
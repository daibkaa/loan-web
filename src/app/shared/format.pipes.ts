import { Pipe, PipeTransform } from '@angular/core';

/** LN-01M9ST3TNK0VN8HMKCC3Y49W5F -> LN-01M9…Y49W5F (title giu ma day du). */
@Pipe({ name: 'shortId' })
export class ShortIdPipe implements PipeTransform {
  transform(id: string | null | undefined, head = 7, tail = 6): string {
    if (!id) return '—';
    return id.length <= head + tail + 1 ? id : `${id.slice(0, head)}…${id.slice(-tail)}`;
  }
}

/** Thoi gian tuong doi tieng Viet: "5 phút trước". */
@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(iso: string | null | undefined): string {
    if (!iso) return '—';
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return 'vừa xong';
    if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
    if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
    return `${Math.floor(s / 86400)} ngày trước`;
  }
}

/** 100000000 -> "100 tr", 1500000000 -> "1,5 tỷ" (gon cho cot phu). */
@Pipe({ name: 'vndShort' })
export class VndShortPipe implements PipeTransform {
  transform(v: number | null | undefined): string {
    if (v == null) return '—';
    const fmt = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
    if (v >= 1e9) return `${fmt(v / 1e9)} tỷ`;
    if (v >= 1e6) return `${fmt(v / 1e6)} tr`;
    return v.toLocaleString('vi-VN');
  }
}

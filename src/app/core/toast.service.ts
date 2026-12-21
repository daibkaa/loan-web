import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; kind: 'error' | 'success' | 'info'; title: string; detail?: string; }

/** Thong bao noi (aria-live polite), tu dong an sau 6s. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private seq = 0;
  readonly toasts = signal<Toast[]>([]);

  show(t: Omit<Toast, 'id'>, ttlMs = 6000): void {
    // khong xep chong cung mot thong bao (vd nhieu request cung mat mang)
    if (this.toasts().some((x) => x.title === t.title)) return;
    const id = ++this.seq;
    this.toasts.update((l) => [...l.slice(-3), { ...t, id }]);
    if (ttlMs > 0) setTimeout(() => this.dismiss(id), ttlMs);
  }

  error(title: string, detail?: string): void { this.show({ kind: 'error', title, detail }); }
  success(title: string, detail?: string): void { this.show({ kind: 'success', title, detail }, 4000); }

  dismiss(id: number): void { this.toasts.update((l) => l.filter((x) => x.id !== id)); }
}

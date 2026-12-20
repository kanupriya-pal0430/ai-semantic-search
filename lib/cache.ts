/** A small cache: the oldest unused entry leaves first (LRU), and entries expire. */
export class Cache<T> {
  private map = new Map<string, { value: T; expires: number }>();
  constructor(private max: number, private ttlMs: number, private now = Date.now) {}

  get(key: string): T | undefined {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    this.map.delete(key);
    if (hit.expires <= this.now()) return undefined;
    this.map.set(key, hit); // a Map keeps insertion order, so this marks it as just used
    return hit.value;
  }

  set(key: string, value: T) {
    this.map.delete(key);
    this.map.set(key, { value, expires: this.now() + this.ttlMs });
    if (this.map.size > this.max) this.map.delete(this.map.keys().next().value!);
  }
}

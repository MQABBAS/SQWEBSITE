// Tiny publish/subscribe hub so systems can talk without knowing each other.
const listeners = {};

export const Events = {
  on(name, fn) {
    (listeners[name] ??= []).push(fn);
    return () => this.off(name, fn);
  },
  off(name, fn) {
    listeners[name] = (listeners[name] || []).filter(f => f !== fn);
  },
  emit(name, data) {
    for (const fn of [...(listeners[name] || [])]) fn(data);
  },
};

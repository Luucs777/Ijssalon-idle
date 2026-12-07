// Mini event-bus zodat spellogica, 3D-wereld en UI los van elkaar blijven.
const listeners = new Map();

export const bus = {
  on(event, fn) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(fn);
    return () => listeners.get(event).delete(fn);
  },
  emit(event, ...args) {
    listeners.get(event)?.forEach((fn) => fn(...args));
  },
};

export function isFiniteNumber(value: unknown): value is number {
  return (
    typeof value === "number" && Number.isFinite(value) && !Number.isNaN(value)
  );
}

export function safeElementFromPoint(x: number, y: number): Element | null {
  if (!isFiniteNumber(x) || !isFiniteNumber(y)) return null;
  return document.elementFromPoint(x, y);
}

export function getFiniteClientCoordinate(
  value: number | undefined | null,
  fallback = 0,
): number {
  if (value == null || !isFiniteNumber(value)) return fallback;
  return value;
}

export function getFiniteDragCoordinate(
  e: React.DragEvent | MouseEvent | TouchEvent,
  type: "x" | "y",
): number {
  if ("touches" in e && e.touches.length > 0) {
    return type === "x"
      ? getFiniteClientCoordinate(e.touches[0].clientX)
      : getFiniteClientCoordinate(e.touches[0].clientY);
  }
  if ("clientX" in e) {
    return type === "x"
      ? getFiniteClientCoordinate(e.clientX)
      : getFiniteClientCoordinate(e.clientY);
  }
  return 0;
}

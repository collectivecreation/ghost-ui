export function progressSector(end: number, radius = 6, start = 0) {
  if (end <= start) return "";
  const point = (fraction: number) => {
    const angle = fraction * Math.PI * 2 - Math.PI / 2;
    return [9 + radius * Math.cos(angle), 9 + radius * Math.sin(angle)];
  };
  const [x, y] = point(end);
  const [startX, startY] = start === 0 ? [9, 9 - radius] : point(start);
  return `M 9 9 L ${startX} ${startY} A ${radius} ${radius} 0 ${end - start > 0.5 ? 1 : 0} 1 ${x} ${y} Z`;
}

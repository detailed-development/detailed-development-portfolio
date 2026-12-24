export function seededRandom(seed) {
  return () => {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
}

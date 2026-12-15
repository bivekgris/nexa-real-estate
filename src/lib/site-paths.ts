export function publicPath(path: string) {
  return `${process.env.NEXT_PUBLIC_NEXA_BASE_PATH ?? ""}${path}`;
}

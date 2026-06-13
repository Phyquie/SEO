import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="font-display text-lg font-semibold">
      <span className="text-primary">Pulse</span>Audit
    </Link>
  );
}

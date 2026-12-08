import Link from "next/link";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="glass rounded-[22px] p-6">
        <h1 className="text-2xl font-extrabold">You&apos;re offline</h1>
        <p className="mt-2 text-[15px] text-muted">This page hasn&apos;t been saved for offline use yet. Your log is safe on this device.</p>
        <Link href="/today" className="mt-5 inline-flex h-12 items-center rounded-full bg-brand px-6 font-bold text-on-brand">
          Open Today
        </Link>
      </div>
    </main>
  );
}

import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[67.2rem] flex-1 flex-col items-center justify-center gap-6 p-6 text-center md:gap-8 md:p-10">
      <div className="panel w-full p-6 md:p-8">
        <p aria-hidden="true" className="mb-2 text-2xl tracking-[0.4em] text-[var(--gold)]">✦ ❄ ✦</p>
        <h1 className="font-display text-5xl uppercase md:text-7xl">Quiz Time</h1>
        <p className="mt-3 text-lg font-semibold md:text-2xl">
          Julemusikquiz 2026
        </p>
      </div>

      <div className="grid w-full gap-4 md:grid-cols-2">
        <Link
          className="quiz-button bg-[var(--teal)] p-6 text-2xl font-black uppercase md:p-8 md:text-3xl"
          href="/audience"
        >
          Publikumsskærm
        </Link>
        <Link
          className="quiz-button bg-[var(--pink)] p-6 text-2xl font-black uppercase md:p-8 md:text-3xl"
          href="/host"
        >
          Værtskontrol
        </Link>
      </div>

      <p className="text-sm font-semibold md:text-base">
        Brug <code>/audience</code> på storskærmen og <code>/host</code> på din telefon eller laptop.
      </p>
    </main>
  );
}

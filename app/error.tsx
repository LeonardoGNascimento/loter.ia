"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-50 px-4 text-center dark:bg-zinc-950">
      <div className="text-4xl">😵</div>
      <h1 className="text-xl font-bold">Algo deu errado</h1>
      <p className="max-w-sm text-sm text-zinc-500">
        Um erro inesperado aconteceu nesta tela. Toque em tentar de novo — se
        continuar, recarregue a página.
      </p>
      {error?.message && (
        <p className="max-w-md break-all rounded-lg bg-zinc-100 px-3 py-2 text-xs text-zinc-500 dark:bg-zinc-900">
          {error.message}
        </p>
      )}
      <button
        onClick={reset}
        className="rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
      >
        Tentar de novo
      </button>
    </main>
  );
}

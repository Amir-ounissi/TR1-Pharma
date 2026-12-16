/** Squelette affiché pendant le chargement d’une page du catalogue, à la place d’un écran vide. */
export default function CatalogueLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Chargement du catalogue…</span>
      <div aria-hidden="true">
        <div className="h-10 w-2/3 max-w-xl rounded-md bg-[#e6e9ee]" />
        <div className="mt-4 h-4 w-full max-w-lg rounded bg-[#eceff3]" />
        <div className="mt-2 h-4 w-5/6 max-w-md rounded bg-[#eceff3]" />
        <div className="mt-10 flex gap-2">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-11 w-28 rounded-md bg-[#e6e9ee]" />)}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-lg border border-[#e6e9ee] bg-white">
              <div className="h-40 bg-[#eef1f4] sm:h-48" />
              <div className="space-y-2 p-4">
                <div className="h-3 w-1/3 rounded bg-[#e6e9ee]" />
                <div className="h-4 w-4/5 rounded bg-[#e6e9ee]" />
                <div className="h-3 w-1/2 rounded bg-[#eceff3]" />
                <div className="mt-4 h-11 rounded-md bg-[#eceff3]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

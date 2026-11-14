function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const base =
    "flex h-9 min-w-9 items-center justify-center rounded-full border px-3 text-sm";

  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <button
          onClick={() => onChange(page - 1)}
          className={`${base} border-line hover:bg-canvas`}
        >
          Prev
        </button>
      )}

      {pages.map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={`${base} ${
            n === page
              ? "border-blush bg-blush font-semibold"
              : "border-line hover:bg-canvas"
          }`}
        >
          {n}
        </button>
      ))}

      {page < totalPages && (
        <button
          onClick={() => onChange(page + 1)}
          className={`${base} border-line hover:bg-canvas`}
        >
          Next
        </button>
      )}
    </nav>
  );
}

export default Pagination;

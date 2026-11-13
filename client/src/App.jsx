function App() {
  return (
    <div className="min-h-screen">
      <div className="bg-blush-soft py-2 text-center text-xs">
        Free delivery to all 58 wilayas on orders over [AMOUNT] DA
      </div>

      <section className="grid bg-canvas md:grid-cols-2">
        <div className="px-14 py-20">
          <p className="mb-4 text-xs tracking-widest text-berry">
            NEW COLLECTION
          </p>
          <h1 className="font-display text-6xl leading-tight font-medium">
            Softly worn, beautifully modest.
          </h1>
          <p className="mt-6 max-w-sm text-muted">
            Hijabs in fluid fabrics and gentle colors, made for every day.
          </p>
          <div className="mt-8 flex gap-3">
            <button className="rounded-full bg-blush px-7 py-3 text-sm font-semibold">
              Shop now
            </button>
            <button className="rounded-full border border-blush px-7 py-3 text-sm">
              Browse categories
            </button>
          </div>
        </div>
        <div className="flex items-center justify-center bg-blush-deep text-sm text-wine">
          [HERO PHOTO]
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12">
        <h2 className="mb-6 text-center font-display text-3xl">
          Shop by category
        </h2>
        <div className="grid grid-cols-4 gap-4">
          <div className="h-32 rounded-3xl bg-blush-soft" />
          <div className="h-32 rounded-3xl bg-cream" />
          <div className="h-32 rounded-3xl bg-sage" />
          <div className="h-32 rounded-3xl bg-lavender" />
        </div>
        <p className="mt-6 font-semibold text-berry">1 200 DA</p>
      </section>
    </div>
  );
}

export default App;

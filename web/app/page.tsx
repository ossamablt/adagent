"use client";

import { useEffect, useState } from "react";

type Language = "ar" | "fr" | "en";
type Ad = { title: string; text: string; cta: string };
type Product = {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
};
type Generation = { ads: Ad[]; model: string };

const LANGUAGES: { value: Language; label: string }[] = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "ar", label: "العربية" },
];

function AdCard({ ad, rtl }: { ad: Ad; rtl: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${ad.title}\n\n${ad.text}\n\n${ad.cta}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked by the browser; nothing else to do.
    }
  }

  return (
    <article
      dir={rtl ? "rtl" : "ltr"}
      className="flex flex-col gap-2 rounded-lg border border-zinc-300 p-4 dark:border-zinc-700"
    >
      <h2 className="text-lg font-semibold">{ad.title}</h2>
      <p>{ad.text}</p>
      <p className="font-medium">{ad.cta}</p>
      <button
        type="button"
        onClick={copy}
        className="mt-1 self-start rounded-md border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-700"
      >
        {copied ? "Copied ✓" : "Copy"}
      </button>
    </article>
  );
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState<number | null>(null);
  const [language, setLanguage] = useState<Language>("en");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(Generation & { language: Language }) | null>(null);

  useEffect(() => {
    fetch("/api/products")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((list: Product[]) => {
        setProducts(list);
        setProductId(list[0]?.id ?? null);
      })
      .catch(() => setError("Could not load products."));
  }, []);

  const product = products.find((p) => p.id === productId);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (productId === null) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message;
        throw new Error(msg ?? "Something went wrong");
      }
      setResult({ ...data, language });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const field =
    "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">AdAgent</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Pick a product and get 3 ready-to-use ads.
      </p>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Product
          <select
            className={field}
            value={productId ?? ""}
            onChange={(e) => setProductId(Number(e.target.value))}
            disabled={products.length === 0}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        {product && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {product.description}{" "}
            <span className="font-medium">
              {product.price.toLocaleString("fr-DZ")} DZD · {product.category}
            </span>
          </p>
        )}
        <label className="flex flex-col gap-1 text-sm font-medium">
          Language
          <select
            className={field}
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={loading || productId === null}
          className="rounded-lg bg-black px-4 py-2 font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {loading ? "Writing…" : "Write my ads"}
        </button>
      </form>

      {error && (
        <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}

      {result && (
        <section className="flex flex-col gap-4">
          {result.ads.map((ad, i) => (
            <AdCard key={i} ad={ad} rtl={result.language === "ar"} />
          ))}
          <p className="text-xs text-zinc-500">Model: {result.model}</p>
        </section>
      )}
    </main>
  );
}

"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ProductPhoto, shotsFor } from "@/components/ProductPhoto";
import { cartoucheClipPath } from "@/lib/cartouche";
import type { Category, Product } from "@/data/catalog";

const EASE = [0.16, 1, 0.3, 1] as const;

const pale = (hex: string) => ["#F4ECE0", "#F7F5F0", "#F6F3EC", "#FBF8F3", "#FBFAF7", "#141210"].includes(hex);

type Props = { product: Product; category: Category };

/** Opens on the flavour named in ?v=. */
export function ProductViewFromUrl(props: Props) {
  const params = useSearchParams();
  const start = Math.min(Math.max(0, Number(params.get("v") ?? 0) || 0), props.product.variants.length - 1);
  return <ProductView key={start} {...props} start={start} />;
}

/** Without ?v= it renders on the server too, so the static HTML carries the name, photo and text. */
export function ProductView({ product: p, category, start = 0 }: Props & { start?: number }) {
  const [i, setI] = useState(start);
  const [shot, setShot] = useState(0);
  const [shotFor, setShotFor] = useState(start);
  if (shotFor !== i) {
    // a new flavour starts on its own photo
    setShotFor(i);
    setShot(0);
  }
  const v = p.variants[i];
  const shots = shotsFor(p, i);
  const current = shots[Math.min(shot, shots.length - 1)];
  const stage = pale(v.bg) ? category.bg : v.bg;
  const ingredients = v.ingredients ?? p.ingredients;
  const seals = v.seals ?? p.seals;

  return (
    <div className="grid gap-10 md:grid-cols-12 md:gap-12">
      {/* stage */}
      <div className="md:col-span-6 md:col-start-1">
        <div className="md:sticky md:top-24">
          <svg width="0" height="0" className="absolute" aria-hidden="true">
            <clipPath id="pdp-cartouche" clipPathUnits="objectBoundingBox">
              <path d={cartoucheClipPath(0.86)} />
            </clipPath>
          </svg>
          <motion.div
            className="relative mx-auto aspect-[0.86] w-full max-w-[560px]"
            animate={{ backgroundColor: stage }}
            transition={{ duration: 0.7, ease: EASE }}
            style={{ clipPath: "url(#pdp-cartouche)" }}
          >
            <AnimatePresence initial={false}>
              <motion.div
                key={current ?? `label-${i}`}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: EASE }}
              >
                <ProductPhoto product={p} variant={i} photo={current} fill priority sizes="(min-width: 768px) 45vw, 92vw" />
              </motion.div>
            </AnimatePresence>
          </motion.div>
          {shots.length > 1 && (
            <div role="group" aria-label="Fotos del producto" className="mx-auto mt-5 flex max-w-[560px] justify-center gap-3">
              {shots.map((k, n) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={n === shot}
                  aria-label={`Foto ${n + 1} de ${shots.length}`}
                  onClick={() => setShot(n)}
                  className={`relative h-20 w-16 overflow-hidden rounded-xl border-2 transition-all md:h-24 md:w-20 ${
                    n === shot ? "border-ink" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <ProductPhoto product={p} variant={i} photo={k} fill sizes="80px" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* details */}
      <div className="md:col-span-6 md:pt-6">
        <p className="kicker text-ink/65">{category.name}</p>
        <h1 className="font-display mt-4 text-[13vw] leading-[0.88] tracking-[-0.02em] md:text-[5.4vw]">{p.name}</h1>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={i}
            className="font-display mt-3 text-[7vw] italic text-ink-2 md:text-[2.2vw]"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            {p.variants.length > 1 ? v.name : p.sizes[0]}
          </motion.p>
        </AnimatePresence>
        <p className="mt-6 max-w-lg text-[1.08rem] leading-relaxed text-ink-2">{p.description}</p>

        {p.variants.length > 1 && (
          <fieldset className="mt-10">
            <legend className="kicker mb-4 text-ink/65">
              {p.category === "cafe" || p.category === "harinas" ? "Variedad" : "Sabor"} · {p.variants.length}
            </legend>
            <div className="flex flex-wrap gap-2">
              {p.variants.map((x, n) => (
                <button
                  key={x.name}
                  type="button"
                  aria-pressed={n === i}
                  onClick={() => setI(n)}
                  className={`flex items-center gap-2.5 rounded-full border py-2 pl-2 pr-4 text-[0.95rem] transition-colors ${
                    n === i ? "border-ink bg-ink text-paper" : "border-ink/20 hover:border-ink/60"
                  }`}
                >
                  <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: pale(x.bg) ? x.ink : x.bg }} />
                  {x.name}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <dl className="mt-10 border-t-[3px] border-ink">
          <div className="flex justify-between gap-6 border-b border-ink/20 py-3">
            <dt className="font-semibold">Presentación</dt>
            <dd className="text-right">{p.sizes.join(" · ")}</dd>
          </div>
          {p.highlights?.length ? (
            <div className="flex justify-between gap-6 border-b border-ink/20 py-3">
              <dt className="font-semibold">Destacado</dt>
              <dd className="text-right">
                {p.highlights.map((h) => (
                  <span key={h} className="block">
                    {h}
                  </span>
                ))}
              </dd>
            </div>
          ) : null}
          {v.note && (
            <div className="flex justify-between gap-6 border-b border-ink/20 py-3">
              <dt className="font-semibold">{v.name}</dt>
              <dd className="text-right">{v.note}</dd>
            </div>
          )}
          {seals?.includes("jalav-israel") && (
            <div className="flex justify-between gap-6 border-b border-ink/20 py-3">
              <dt className="font-semibold">Kosher</dt>
              <dd className="text-right">Jalav Israel (según etiqueta)</dd>
            </div>
          )}
          {seals?.includes("kosher") && (
            <div className="flex justify-between gap-6 border-b border-ink/20 py-3">
              <dt className="font-semibold">Kosher</dt>
              <dd className="text-right">Sello kosher en el empaque</dd>
            </div>
          )}
        </dl>

        {ingredients && (
          <details className="group mt-6 border-b border-ink/20 pb-4" open>
            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
              Ingredientes{p.variants.length > 1 && v.ingredients ? ` · ${v.name}` : ""}
              <span aria-hidden="true" className="text-xl transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-2">{ingredients}</p>
          </details>
        )}

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/#donde-comprar"
            className="inline-flex items-center justify-center rounded-full bg-ink px-7 py-4 text-paper transition-transform hover:-translate-y-0.5"
          >
            Dónde comprar
          </Link>
          <Link href={`/productos?c=${p.category}`} className="inline-flex items-center justify-center rounded-full border border-ink/25 px-7 py-4 hover:border-ink">
            Ver más productos
          </Link>
        </div>
        <p className="mt-6 text-xs text-ink/65">
          Información tomada del catálogo y las etiquetas Fresh Lovers. Consulta siempre la etiqueta del producto.
        </p>
      </div>
    </div>
  );
}

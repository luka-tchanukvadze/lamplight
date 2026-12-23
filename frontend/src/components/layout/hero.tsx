import Image from 'next/image';

export function Hero() {
  return (
    <section className="hero">
      <div className="absolute inset-x-0 bottom-0 -z-1 h-[52%] sm:inset-y-0 sm:right-0 sm:left-auto sm:h-full sm:w-[62%]">
        <Image
          src="/hero-desk.webp"
          alt=""
          fill
          preload
          sizes="(min-width: 640px) 62vw, 100vw"
          className="hero-photo object-cover object-[60%_60%]"
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-10 pb-[42%] sm:flex sm:flex-col sm:justify-center sm:px-8 sm:py-12 not-short:md:min-h-[26rem] not-short:lg:min-h-[30rem] not-short:xl:min-h-[36rem]">
        <h1 className="max-w-md text-4xl leading-[0.98] font-bold tracking-[-0.035em] min-[22rem]:text-[2.6rem] sm:text-5xl md:text-6xl lg:max-w-xl lg:text-7xl">
          Things for a desk after dark
        </h1>
        <p className="mt-4 max-w-sm text-[#c9c7d3] lg:mt-6 lg:max-w-md lg:text-lg">
          A lamp, a notebook, something warm to drink. Twelve objects for people who do their best
          work when the street is quiet.
        </p>
        <a
          href="#shop"
          className="mt-6 inline-flex h-12 items-center self-start rounded-full bg-[#ffb84a] px-7 text-sm font-semibold text-[#22170a] transition-colors hover:bg-[#ffc970]"
        >
          See all twelve
        </a>
      </div>
    </section>
  );
}

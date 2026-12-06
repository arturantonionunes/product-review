import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/auth">) {
  return (
    <main className="flex flex-1 flex-col items-center px-4 py-8 sm:justify-center sm:py-16">
      <div className="w-full max-w-[27rem]">
        <Link
          href="/"
          className="mb-5 flex w-fit items-center gap-2.5 rounded-xl px-1 py-0.5 text-sm font-medium outline-none transition-shadow duration-200 ease-soft focus-visible:ring-4 focus-visible:ring-ring/25"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-5 fill-primary"
          >
            <rect x="1" y="11" width="4.5" height="8" rx="1.5" />
            <rect x="7.75" y="6" width="4.5" height="13" rx="1.5" />
            <rect x="14.5" y="1" width="4.5" height="18" rx="1.5" />
          </svg>
          Avaliação de Produto
        </Link>
        <div className="animate-surface-in rounded-3xl bg-card p-6 shadow-surface ring-1 ring-foreground/5 sm:p-9">
          {children}
        </div>
      </div>
    </main>
  );
}

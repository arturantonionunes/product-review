import { SiteHeader } from "@/components/site-header";

export default function PlatformLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only rounded-xl bg-card px-4 py-2.5 text-sm font-medium shadow-surface outline-none ring-4 ring-ring/25 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Pular para o conteúdo
      </a>
      <SiteHeader />
      <main
        id="conteudo"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 outline-none sm:px-6 sm:py-12 lg:px-8"
      >
        {children}
      </main>
    </>
  );
}

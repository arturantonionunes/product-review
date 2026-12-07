"use client";

import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import {
  RotateCwIcon,
  SparklesIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { AiSummaryResponse } from "@/lib/validation/ai-summaries";
import { aiSummaryQueryKey, fetchAiSummary } from "../_lib/ai-summary";
import { formatAverage, formatFeedbackCount } from "../_lib/format";
import { Stars } from "./stars";

// The ring and the tinted top set this card apart from the plain surfaces
// around it: it is the only content on the page written by a model.
const AI_SURFACE =
  "relative overflow-hidden rounded-3xl bg-card shadow-surface ring-1 ring-primary/20";

function AiBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
      <SparklesIcon aria-hidden="true" className="size-3.5" />
      Resumo com IA
    </span>
  );
}

function Glow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-primary/10 to-transparent"
    />
  );
}

export function AiSummaryCard({
  productId,
  initialData,
}: {
  productId: string;
  initialData?: AiSummaryResponse;
}) {
  const query = useQuery({
    queryKey: aiSummaryQueryKey(productId),
    queryFn: ({ signal }) => fetchAiSummary(productId, signal),
    initialData,
    // The page only reads the stored summary. When it is missing or behind
    // the feedbacks, marking the seed as old makes the browser request it,
    // and the API writes it.
    initialDataUpdatedAt: initialData?.status === "pending" ? 0 : undefined,
    staleTime: 60_000,
    retry: false,
  });

  const data = query.data;
  const summary = data?.summary ?? null;
  const isUpdating = query.isFetching && data?.status !== "empty";

  return (
    <section
      aria-labelledby="resumo-ia-titulo"
      aria-busy={isUpdating}
      className={AI_SURFACE}
    >
      <Glow />
      <div className="relative px-6 pt-6 pb-6 sm:px-8 sm:pt-7 sm:pb-7">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div>
            <AiBadge />
            <h2
              id="resumo-ia-titulo"
              className="mt-3 text-xl font-semibold tracking-[-0.015em]"
            >
              O que os clientes dizem
            </h2>
          </div>
          {data && data.average !== null ? (
            <Average average={data.average} count={data.count} />
          ) : null}
        </div>

        <output aria-live="polite" className="sr-only">
          {isUpdating
            ? summary
              ? "Atualizando o resumo com as novas avaliações…"
              : "Gerando resumo com IA…"
            : ""}
        </output>

        {!data ? (
          query.isError ? (
            <Unavailable
              message="Não foi possível carregar o resumo."
              retrying={query.isFetching}
              onRetry={() => void query.refetch()}
            />
          ) : (
            <Generating />
          )
        ) : data.status === "empty" ? (
          <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
            Quando o produto receber avaliações, a IA lê todos os comentários e
            resume aqui o que os clientes acharam.
          </p>
        ) : summary ? (
          <>
            <SummaryBody summary={summary} />
            <Footer
              data={data}
              basedOn={summary.feedbackCount}
              isUpdating={isUpdating}
              onRetry={() => void query.refetch()}
            />
          </>
        ) : isUpdating || data.status === "pending" ? (
          <Generating />
        ) : (
          <Unavailable
            message="Não foi possível gerar o resumo agora. Tente novamente em alguns segundos."
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        )}
      </div>
    </section>
  );
}

function Average({ average, count }: { average: number; count: number }) {
  return (
    <div className="flex items-center gap-3">
      <p className="text-[2.5rem] leading-none font-semibold tracking-[-0.04em] tabular-nums">
        {formatAverage(average)}
      </p>
      <div>
        <Stars value={average} label={`Média ${formatAverage(average)} de 5`} />
        <p className="mt-1 text-[0.8125rem] text-muted-foreground">
          Média de {formatFeedbackCount(count)}
        </p>
      </div>
    </div>
  );
}

function SummaryBody({
  summary,
}: {
  summary: NonNullable<AiSummaryResponse["summary"]>;
}) {
  const hasPoints = summary.positives.length + summary.negatives.length > 0;
  return (
    <>
      <p className="mt-5 text-[0.9375rem] leading-relaxed text-pretty whitespace-pre-line text-foreground/90">
        {summary.text}
      </p>
      {hasPoints ? (
        <div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <Points
            title="Pontos positivos"
            items={summary.positives}
            icon={<ThumbsUpIcon aria-hidden="true" className="size-3.5" />}
            iconClassName="bg-accent text-primary"
          />
          <Points
            title="Pontos de atenção"
            items={summary.negatives}
            icon={<ThumbsDownIcon aria-hidden="true" className="size-3.5" />}
            iconClassName="bg-secondary text-foreground/60"
          />
        </div>
      ) : null}
    </>
  );
}

function Points({
  title,
  items,
  icon,
  iconClassName,
}: {
  title: string;
  items: string[];
  icon: React.ReactNode;
  iconClassName: string;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-[0.8125rem] font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      <ul className="mt-2.5 flex flex-col gap-2">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-sm">
            <span
              className={cn(
                "mt-px flex size-5 shrink-0 items-center justify-center rounded-full",
                iconClassName,
              )}
            >
              {icon}
            </span>
            <span className="leading-snug">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Footer({
  data,
  basedOn,
  isUpdating,
  onRetry,
}: {
  data: AiSummaryResponse;
  basedOn: number;
  isUpdating: boolean;
  onRetry: () => void;
}) {
  const behind = basedOn !== data.count;
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/70 pt-4 text-xs text-muted-foreground">
      <p>
        Gerado por IA a partir de {formatFeedbackCount(basedOn)}
        {behind ? ` (de ${data.count})` : ""}. Pode conter imprecisões.
      </p>
      {isUpdating ? (
        <span className="inline-flex items-center gap-1.5 font-medium text-primary">
          <SparklesIcon aria-hidden="true" className="size-3 animate-pulse" />
          Atualizando…
        </span>
      ) : behind && data.status === "unavailable" ? (
        <button
          type="button"
          onClick={onRetry}
          className="font-medium text-primary underline-offset-2 outline-none hover:underline focus-visible:underline"
        >
          Atualizar resumo
        </button>
      ) : null}
    </div>
  );
}

function Generating() {
  return (
    <div className="mt-5" aria-hidden="true">
      <p className="flex items-center gap-2 text-sm font-medium text-primary">
        <SparklesIcon className="size-4 animate-pulse" />
        Lendo as avaliações e gerando o resumo…
      </p>
      <div className="mt-4 flex flex-col gap-2.5">
        <Skeleton className="h-3.5 w-full rounded-full bg-secondary" />
        <Skeleton className="h-3.5 w-11/12 rounded-full bg-secondary" />
        <Skeleton className="h-3.5 w-3/4 rounded-full bg-secondary" />
      </div>
    </div>
  );
}

function Unavailable({
  message,
  retrying,
  onRetry,
}: {
  message: string;
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button
        variant="outline"
        onClick={onRetry}
        disabled={retrying}
        className="h-9 shrink-0 px-3.5"
      >
        <RotateCwIcon
          aria-hidden="true"
          className={cn(retrying && "animate-spin")}
        />
        {retrying ? "Tentando…" : "Tentar novamente"}
      </Button>
    </div>
  );
}

export function AiSummarySkeleton() {
  return (
    <div aria-hidden="true" className={AI_SURFACE}>
      <Glow />
      <div className="relative px-6 pt-6 pb-7 sm:px-8 sm:pt-7">
        <Skeleton className="h-6 w-32 rounded-full bg-secondary" />
        <Skeleton className="mt-3 h-6 w-56 rounded-full bg-secondary" />
        <div className="mt-5 flex flex-col gap-2.5">
          <Skeleton className="h-3.5 w-full rounded-full bg-secondary/70" />
          <Skeleton className="h-3.5 w-11/12 rounded-full bg-secondary/70" />
          <Skeleton className="h-3.5 w-3/4 rounded-full bg-secondary/70" />
        </div>
      </div>
    </div>
  );
}

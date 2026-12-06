"use client";

import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import {
  CircleAlertIcon,
  MessageSquareTextIcon,
  PencilLineIcon,
  RotateCwIcon,
} from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { avatarUrl } from "@/lib/avatar";
import type { Feedback, FeedbacksResponse } from "@/lib/validation/feedbacks";
import {
  COMPOSER_ID,
  feedbacksQueryKey,
  fetchFeedbacks,
} from "../_lib/feedbacks";
import {
  formatAverage,
  formatFeedbackCount,
  formatFullDate,
  formatRelativeTime,
  formatStars,
} from "../_lib/format";
import { FeedbackItemsSkeleton, SURFACE } from "./skeletons";
import { Stars } from "./stars";

export function FeedbackList({
  productId,
  initialData,
}: {
  productId: string;
  initialData?: FeedbacksResponse;
}) {
  const query = useQuery({
    queryKey: feedbacksQueryKey(productId),
    queryFn: ({ signal }) => fetchFeedbacks(productId, signal),
    initialData,
    // Server-seeded data is fresh; skip the immediate refetch on hydration.
    staleTime: 30_000,
  });
  // Items present on first render appear as-is; anything added afterwards
  // (a feedback just published) gets a short entrance.
  const [initialIds] = useState(
    () => new Set(initialData?.items.map((item) => item.id)),
  );

  const data = query.data;
  const hasItems = Boolean(data && data.items.length > 0);

  return (
    <section aria-labelledby="avaliacoes-titulo" className={SURFACE}>
      <div className="flex items-center justify-between gap-4 px-6 pt-6 pb-6 sm:px-8 sm:pt-8">
        <h2
          id="avaliacoes-titulo"
          className="text-xl font-semibold tracking-[-0.015em]"
        >
          Avaliações
        </h2>
        {hasItems ? (
          <a
            href={`#${COMPOSER_ID}`}
            className={buttonVariants({
              variant: "outline",
              className: "h-9 px-3.5",
            })}
          >
            <PencilLineIcon aria-hidden="true" />
            Escrever avaliação
          </a>
        ) : null}
      </div>

      {data ? (
        hasItems ? (
          <>
            <Summary data={data} />
            <ol
              aria-label="Avaliações mais recentes primeiro"
              className="divide-y divide-border/70 border-t border-border/70"
            >
              {data.items.map((feedback) => (
                <FeedbackItem
                  key={feedback.id}
                  feedback={feedback}
                  isNew={!initialIds.has(feedback.id)}
                />
              ))}
            </ol>
          </>
        ) : (
          <EmptyState />
        )
      ) : query.isError ? (
        <ErrorState
          message={query.error.message}
          retrying={query.isFetching}
          onRetry={() => query.refetch()}
        />
      ) : (
        <>
          <output className="sr-only">Carregando avaliações…</output>
          <div aria-hidden="true">
            <FeedbackItemsSkeleton />
          </div>
        </>
      )}
    </section>
  );
}

function Summary({ data }: { data: FeedbacksResponse }) {
  const { count, average } = data.summary;
  const perScore = [5, 4, 3, 2, 1].map((score) => ({
    score,
    total: data.items.filter((item) => item.score === score).length,
  }));
  const largest = Math.max(1, ...perScore.map((row) => row.total));

  return (
    <div className="grid gap-6 px-6 pb-7 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10 sm:px-8">
      <div>
        <p className="text-[3.5rem] leading-none font-semibold tracking-[-0.045em] tabular-nums">
          {average === null ? "–" : formatAverage(average)}
        </p>
        {average !== null ? (
          <Stars
            value={average}
            label={`Média ${formatAverage(average)} de 5`}
            className="mt-3"
          />
        ) : null}
        <p className="mt-1.5 text-sm text-muted-foreground">
          {formatFeedbackCount(count)}
        </p>
      </div>

      <ul aria-label="Distribuição das notas" className="flex flex-col gap-1.5">
        {perScore.map(({ score, total }) => (
          <li
            key={score}
            className="grid grid-cols-[1rem_minmax(0,1fr)_2rem] items-center gap-3 text-[0.8125rem]"
          >
            <span aria-hidden="true" className="font-medium tabular-nums">
              {score}
            </span>
            <span
              aria-hidden="true"
              className="h-2 overflow-hidden rounded-full bg-secondary"
            >
              <span
                className="block h-full rounded-full bg-primary transition-[width] duration-500 ease-soft"
                style={{ width: `${(total / largest) * 100}%` }}
              />
            </span>
            <span
              aria-hidden="true"
              className="text-right text-muted-foreground tabular-nums"
            >
              {total}
            </span>
            <span className="sr-only">
              {formatStars(score)}: {formatFeedbackCount(total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function initials({ firstName, lastName }: Feedback["author"]) {
  return `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase();
}

function FeedbackItem({
  feedback,
  isNew,
}: {
  feedback: Feedback;
  isNew: boolean;
}) {
  const { author } = feedback;
  const fullName = `${author.firstName} ${author.lastName}`.trim();

  return (
    <li
      className={cn("flex gap-4 px-6 py-5 sm:px-8", isNew && "animate-reveal")}
    >
      <Avatar className="size-10 bg-accent">
        <AvatarImage src={avatarUrl(author.id)} alt="" />
        <AvatarFallback
          delay={600}
          className="bg-accent text-[0.8125rem] font-semibold text-accent-foreground"
        >
          {initials(author)}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <p className="min-w-0 truncate text-[0.9375rem] font-medium">
            {fullName}
          </p>
          <time
            dateTime={feedback.createdAt}
            title={formatFullDate(feedback.createdAt)}
            suppressHydrationWarning
            className="shrink-0 text-[0.8125rem] text-muted-foreground"
          >
            {formatRelativeTime(feedback.createdAt, Date.now())}
          </time>
        </div>
        <Stars
          value={feedback.score}
          label={`Nota ${feedback.score} de 5`}
          className="mt-1"
          starClassName="size-3.5"
        />
        {/* Rendered as text: React escapes it, so HTML in a comment shows
            literally. pre-line keeps the author's line breaks. */}
        <p className="mt-2.5 text-[0.9375rem] leading-relaxed wrap-break-word whitespace-pre-line text-foreground/85">
          {feedback.comment}
        </p>
      </div>
    </li>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center px-6 pt-2 pb-10 text-center sm:px-8">
      <span className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
        <MessageSquareTextIcon aria-hidden="true" className="size-5" />
      </span>
      <p className="mt-4 font-medium">Ainda não há avaliações.</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Seja a primeira pessoa a avaliar.
      </p>
      <a
        href={`#${COMPOSER_ID}`}
        className={buttonVariants({
          variant: "outline",
          className: "mt-5 h-9 px-3.5",
        })}
      >
        <PencilLineIcon aria-hidden="true" />
        Escrever avaliação
      </a>
    </div>
  );
}

function ErrorState({
  message,
  retrying,
  onRetry,
}: {
  message: string;
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-6 mb-6 flex flex-col items-start gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3.5 sm:mx-8 sm:mb-8 sm:flex-row sm:items-center"
    >
      <CircleAlertIcon
        aria-hidden="true"
        className="hidden size-4 shrink-0 text-destructive sm:block"
      />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium text-destructive">
          Não foi possível carregar as avaliações
        </p>
        <p className="mt-0.5 text-destructive/90">{message}</p>
      </div>
      <Button
        variant="outline"
        onClick={onRetry}
        disabled={retrying}
        className="h-9 px-3.5"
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

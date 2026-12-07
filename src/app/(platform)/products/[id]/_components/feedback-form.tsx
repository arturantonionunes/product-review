"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { CircleAlertIcon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { avatarUrl } from "@/lib/avatar";
import {
  type CreateFeedbackInput,
  createFeedbackSchema,
  FEEDBACK_COMMENT_MAX,
  type Feedback,
  type FeedbacksResponse,
} from "@/lib/validation/feedbacks";
import { aiSummaryQueryKey } from "../_lib/ai-summary";
import {
  type FeedbackRequestError,
  feedbacksQueryKey,
  postFeedback,
  withNewFeedback,
} from "../_lib/feedbacks";
import { SURFACE } from "./skeletons";
import { StarRating } from "./star-rating";

type Author = Feedback["author"];

export function FeedbackForm({
  productId,
  author,
}: {
  productId: string;
  author: Author;
}) {
  const queryClient = useQueryClient();
  const form = useForm<CreateFeedbackInput>({
    resolver: zodResolver(createFeedbackSchema),
    mode: "onTouched",
    defaultValues: { comment: "" },
  });

  const publish = useMutation<
    { message: string; feedback: Feedback },
    FeedbackRequestError,
    CreateFeedbackInput
  >({
    mutationFn: (input) => postFeedback(productId, input),
    onSuccess: async ({ message, feedback }) => {
      const queryKey = feedbacksQueryKey(productId);
      // A refetch already in flight started before this insert: let it
      // resolve first and it would overwrite the prepended feedback.
      await queryClient.cancelQueries({ queryKey });
      // Show the new feedback at the top right away. If the list never
      // loaded, prepending would hide the others, so refetch instead.
      if (queryClient.getQueryData<FeedbacksResponse>(queryKey)) {
        queryClient.setQueryData<FeedbacksResponse>(queryKey, (current) =>
          current ? withNewFeedback(current, feedback) : current,
        );
      } else {
        void queryClient.invalidateQueries({ queryKey });
      }
      // The AI summary no longer covers every feedback: fetching it again
      // makes the API rewrite it with this one included.
      void queryClient.invalidateQueries({
        queryKey: aiSummaryQueryKey(productId),
      });
      toast.success(message);
      form.reset();
    },
    onError: (error) => {
      for (const [name, messages] of Object.entries(error.fieldErrors ?? {})) {
        if (messages?.[0]) {
          form.setError(name as keyof CreateFeedbackInput, {
            message: messages[0],
          });
        }
      }
    },
  });

  const { errors } = form.formState;
  const comment = useWatch({ control: form.control, name: "comment" }) ?? "";
  const overLimit = comment.length > FEEDBACK_COMMENT_MAX;
  const sessionExpired = publish.error?.httpStatus === 401;

  function describedBy(...ids: Array<string | false | undefined>) {
    return ids.filter(Boolean).join(" ") || undefined;
  }

  return (
    <div className={cn(SURFACE, "p-6 sm:p-8")}>
      <div className="flex items-center gap-3">
        <Avatar className="size-10 bg-accent">
          <AvatarImage src={avatarUrl(author.id)} alt="" />
          <AvatarFallback
            delay={600}
            className="bg-accent text-[0.8125rem] font-semibold text-accent-foreground"
          >
            {`${author.firstName.charAt(0)}${author.lastName.charAt(0)}`.toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h2 className="text-lg leading-snug font-semibold tracking-[-0.01em]">
            Escreva sua avaliação
          </h2>
          <p className="truncate text-[0.8125rem] text-muted-foreground">
            Publicando como {author.firstName} {author.lastName}
          </p>
        </div>
      </div>

      <form
        noValidate
        aria-label="Nova avaliação"
        onSubmit={form.handleSubmit((values) => publish.mutate(values))}
        className="mt-7"
      >
        <FieldGroup>
          {publish.error ? (
            <Alert
              variant="destructive"
              className="animate-reveal rounded-xl border-destructive/25 bg-destructive/5 px-3.5 py-3"
            >
              <CircleAlertIcon />
              {sessionExpired ? (
                <>
                  <AlertTitle>Sua sessão expirou. Entre novamente.</AlertTitle>
                  <AlertDescription>
                    <Link href="/auth/sign-in">Entrar na conta</Link> e depois
                    volte a esta página para publicar.
                  </AlertDescription>
                </>
              ) : (
                <>
                  <AlertTitle>Não foi possível publicar a avaliação</AlertTitle>
                  <AlertDescription>{publish.error.message}</AlertDescription>
                </>
              )}
            </Alert>
          ) : null}

          <Field>
            <span id="feedback-score-label" className="text-sm font-medium">
              Sua nota
            </span>
            <Controller
              control={form.control}
              name="score"
              render={({ field, fieldState }) => (
                <StarRating
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  labelledBy="feedback-score-label"
                  describedBy={describedBy(
                    fieldState.invalid && "feedback-score-error",
                  )}
                  invalid={fieldState.invalid}
                  disabled={publish.isPending}
                />
              )}
            />
            <FieldError
              id="feedback-score-error"
              errors={[errors.score]}
              className="animate-reveal text-[0.8125rem]"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="feedback-comment">Comentário</FieldLabel>
            <Textarea
              id="feedback-comment"
              rows={5}
              placeholder="Conte o que achou: o que funcionou bem, o que poderia melhorar e para quem você recomendaria."
              aria-invalid={Boolean(errors.comment)}
              aria-describedby={describedBy(
                errors.comment && "feedback-comment-error",
                "feedback-comment-count",
              )}
              disabled={publish.isPending}
              className="max-h-96 min-h-32 resize-y rounded-xl bg-muted px-3.5 py-3 text-base leading-relaxed shadow-recessed transition-[background-color,border-color,box-shadow] duration-200 ease-soft hover:border-foreground/25 focus-visible:border-ring focus-visible:bg-card focus-visible:shadow-none focus-visible:ring-4 focus-visible:ring-ring/15 aria-invalid:ring-0 aria-invalid:focus-visible:ring-4 aria-invalid:focus-visible:ring-destructive/15 md:text-sm"
              {...form.register("comment")}
            />
            <div className="flex items-start gap-4">
              <FieldError
                id="feedback-comment-error"
                errors={[errors.comment]}
                className="animate-reveal text-[0.8125rem]"
              />
              <p
                id="feedback-comment-count"
                className={cn(
                  "ml-auto shrink-0 text-xs text-muted-foreground tabular-nums transition-colors duration-200 ease-soft",
                  overLimit && "font-medium text-destructive",
                )}
              >
                {comment.length}/{FEEDBACK_COMMENT_MAX}
                <span className="sr-only"> caracteres</span>
              </p>
            </div>
          </Field>

          <Button
            type="submit"
            size="lg"
            disabled={publish.isPending}
            className="mt-1 w-full sm:w-fit"
          >
            {publish.isPending && <Loader2Icon className="animate-spin" />}
            {publish.isPending ? "Publicando…" : "Publicar avaliação"}
          </Button>
        </FieldGroup>
      </form>
    </div>
  );
}

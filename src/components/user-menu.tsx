"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { Loader2Icon, LogOutIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { avatarUrl } from "@/lib/avatar";

export type UserMenuAccount = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
};

const SIGN_OUT_ERROR = "Não foi possível sair da conta. Tente novamente.";

async function requestSignOut(): Promise<void> {
  let response: Response;
  try {
    response = await fetch("/api/v1/sign-out", { method: "POST" });
  } catch {
    throw new Error(
      "Sem conexão com o servidor. Verifique sua internet e tente novamente.",
    );
  }
  if (!response.ok) {
    const body: { message?: string } | null = await response
      .json()
      .catch(() => null);
    throw new Error(body?.message ?? SIGN_OUT_ERROR);
  }
}

function initials({ firstName, lastName }: UserMenuAccount) {
  return `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase();
}

function AccountAvatar({
  account,
  className,
}: {
  account: UserMenuAccount;
  className?: string;
}) {
  return (
    // The accent background matches the DiceBear backdrop, so the circle
    // reads as one shape while the image loads.
    <Avatar className={cn("bg-accent", className)}>
      <AvatarImage src={avatarUrl(account.id)} alt="" />
      <AvatarFallback
        delay={600}
        className="bg-accent text-[0.8125rem] font-semibold text-accent-foreground"
      >
        {initials(account)}
      </AvatarFallback>
    </Avatar>
  );
}

export function UserMenu({ account }: { account: UserMenuAccount }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isNavigating, startTransition] = useTransition();
  const fullName = `${account.firstName} ${account.lastName}`.trim();

  const signOut = useMutation<void, Error>({
    mutationFn: requestSignOut,
    onSuccess: () => {
      // Nothing fetched for this account may outlive the session.
      queryClient.removeQueries();
      startTransition(() => {
        router.push("/");
        router.refresh();
      });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const signingOut = signOut.isPending || isNavigating;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex min-w-0 items-center gap-3 rounded-xl p-1 outline-none transition-[background-color,box-shadow] duration-200 ease-soft hover:bg-foreground/[0.04] focus-visible:ring-4 focus-visible:ring-ring/25 data-popup-open:bg-foreground/[0.05] sm:pl-3">
        {/* Visible from sm up; below that it stays as the button's accessible
            name, so the avatar-only trigger is still announced by name. */}
        <span className="sr-only text-right sm:not-sr-only sm:flex sm:min-w-0 sm:flex-col">
          <span className="truncate text-sm leading-5 font-medium sm:max-w-[16rem]">
            {fullName}
          </span>
          <span className="truncate text-xs leading-4 text-muted-foreground sm:max-w-[16rem]">
            {account.email}
          </span>
        </span>
        <AccountAvatar account={account} className="size-9" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-72 rounded-2xl p-1.5 shadow-surface ring-foreground/[0.06]"
      >
        <div className="flex items-center gap-3 px-2.5 pt-2.5 pb-3">
          <AccountAvatar account={account} className="size-11" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{fullName}</p>
            <p className="truncate text-[0.8125rem] text-muted-foreground">
              {account.email}
            </p>
          </div>
        </div>
        <DropdownMenuSeparator className="-mx-1.5 my-1" />
        <DropdownMenuItem
          closeOnClick={false}
          aria-disabled={signingOut || undefined}
          onClick={() => {
            if (!signingOut) {
              signOut.mutate();
            }
          }}
          className="gap-2.5 rounded-xl px-2.5 py-2 text-[0.875rem] [&_svg]:text-muted-foreground"
        >
          {signingOut ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            <LogOutIcon />
          )}
          {signingOut ? "Saindo…" : "Sair"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

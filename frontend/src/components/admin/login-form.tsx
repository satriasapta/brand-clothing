"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api, getErrorMessage } from "@/lib/api-client";
import { loginSchema, type LoginValues } from "@/lib/validators";
import type { AdminUser } from "@/types/api";

export function LoginForm() {
  const router = useRouter();
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const errors = form.formState.errors;

  const mutation = useMutation({
    mutationFn: (values: LoginValues) => api.post<{ admin: AdminUser }>("/admin/auth/login", values),
    onSuccess: () => {
      router.replace("/admin");
      router.refresh();
    },
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-5">
      <Field data-invalid={!!errors.email}>
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input
          id="email"
          type="email"
          autoComplete="username"
          className="h-11"
          aria-invalid={!!errors.email}
          {...form.register("email")}
        />
        <FieldError errors={[errors.email]} />
      </Field>
      <Field data-invalid={!!errors.password}>
        <FieldLabel htmlFor="password">Password</FieldLabel>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          className="h-11"
          aria-invalid={!!errors.password}
          {...form.register("password")}
        />
        <FieldError errors={[errors.password]} />
      </Field>

      {mutation.isError && (
        <p className="rounded-md bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending || mutation.isSuccess}>
        {(mutation.isPending || mutation.isSuccess) && <Loader2 className="animate-spin" />}
        Masuk
      </Button>
    </form>
  );
}

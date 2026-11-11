"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { inputClass } from "@/components/shop/address-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSetCustomer } from "@/lib/account";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  PASSWORD_MIN_LENGTH,
  customerLoginSchema,
  normalizePhone,
  registerSchema,
  type CustomerLoginValues,
  type RegisterValues,
} from "@/lib/validators";
import type { Customer } from "@/types/api";

/** Input password dengan tombol teks lihat/sembunyikan. */
export function PasswordInput({ className, ...props }: ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn(inputClass, "pr-28", className)} />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 px-3.5 text-sm text-muted-foreground hover:text-foreground"
      >
        {visible ? "Sembunyikan" : "Lihat"}
      </button>
    </div>
  );
}

function FormError({ error }: { error: unknown }) {
  return (
    <p className="border-l-2 border-destructive pl-3 text-sm text-destructive" role="alert">
      {getErrorMessage(error)}
    </p>
  );
}

/** Setelah sesi dibuat: simpan ke cache, pindah halaman, lalu segarkan data server (header, guard akun). */
function useSessionRedirect(next: string) {
  const router = useRouter();
  const setCustomer = useSetCustomer();
  return (customer: Customer) => {
    setCustomer(customer);
    router.replace(next);
    router.refresh();
  };
}

export function LoginForm({ next }: { next: string }) {
  const finish = useSessionRedirect(next);
  const form = useForm<CustomerLoginValues>({
    resolver: zodResolver(customerLoginSchema),
    defaultValues: { email: "", password: "" },
  });
  const errors = form.formState.errors;

  const mutation = useMutation({
    mutationFn: (values: CustomerLoginValues) => api.post<{ customer: Customer }>("/account/login", values),
    onSuccess: ({ customer }) => finish(customer),
  });
  const busy = mutation.isPending || mutation.isSuccess;

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-5">
      <Field data-invalid={!!errors.email}>
        <FieldLabel htmlFor="login-email">Email</FieldLabel>
        <Input
          id="login-email"
          type="email"
          inputMode="email"
          autoComplete="username"
          className={inputClass}
          aria-invalid={!!errors.email}
          {...form.register("email")}
        />
        <FieldError errors={[errors.email]} />
      </Field>
      <Field data-invalid={!!errors.password}>
        <FieldLabel htmlFor="login-password">Password</FieldLabel>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          {...form.register("password")}
        />
        <FieldError errors={[errors.password]} />
      </Field>

      {mutation.isError && <FormError error={mutation.error} />}

      <Button type="submit" size="xl" className="w-full" disabled={busy}>
        {busy && <Loader2 className="size-5 animate-spin" />}
        Masuk
      </Button>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const finish = useSessionRedirect(next);
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", phone: "", password: "" },
    mode: "onTouched",
  });
  const errors = form.formState.errors;

  const mutation = useMutation({
    mutationFn: (values: RegisterValues) =>
      api.post<{ customer: Customer }>("/account/register", {
        name: values.name,
        email: values.email,
        password: values.password,
        phone: values.phone ? normalizePhone(values.phone) : null,
      }),
    onSuccess: ({ customer }) => finish(customer),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        form.setError("email", { message: "Email ini sudah terdaftar" });
      }
    },
  });
  const busy = mutation.isPending || mutation.isSuccess;

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-5">
      <Field data-invalid={!!errors.name}>
        <FieldLabel htmlFor="register-name">Nama lengkap</FieldLabel>
        <Input
          id="register-name"
          autoComplete="name"
          className={inputClass}
          aria-invalid={!!errors.name}
          {...form.register("name")}
        />
        <FieldError errors={[errors.name]} />
      </Field>
      <Field data-invalid={!!errors.email}>
        <FieldLabel htmlFor="register-email">Email</FieldLabel>
        <Input
          id="register-email"
          type="email"
          inputMode="email"
          autoComplete="username"
          className={inputClass}
          aria-invalid={!!errors.email}
          {...form.register("email")}
        />
        <FieldError errors={[errors.email]} />
      </Field>
      <Field data-invalid={!!errors.phone}>
        <FieldLabel htmlFor="register-phone">
          Nomor HP (WhatsApp) <span className="font-normal text-muted-foreground">(opsional)</span>
        </FieldLabel>
        <Input
          id="register-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="08xxxxxxxxxx"
          className={inputClass}
          aria-invalid={!!errors.phone}
          {...form.register("phone")}
        />
        <FieldError errors={[errors.phone]} />
      </Field>
      <Field data-invalid={!!errors.password}>
        <FieldLabel htmlFor="register-password">Password</FieldLabel>
        <PasswordInput
          id="register-password"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          {...form.register("password")}
        />
        <FieldDescription>Minimal {PASSWORD_MIN_LENGTH} karakter.</FieldDescription>
        <FieldError errors={[errors.password]} />
      </Field>

      {mutation.isError && !(mutation.error instanceof ApiError && mutation.error.status === 409) && (
        <FormError error={mutation.error} />
      )}

      <Button type="submit" size="xl" className="w-full" disabled={busy}>
        {busy && <Loader2 className="size-5 animate-spin" />}
        Buat akun
      </Button>
    </form>
  );
}

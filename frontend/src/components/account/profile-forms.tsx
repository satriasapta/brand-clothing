"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { inputClass } from "@/components/shop/address-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSetCustomer } from "@/lib/account";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import {
  PASSWORD_MIN_LENGTH,
  changePasswordSchema,
  normalizePhone,
  profileSchema,
  type ChangePasswordValues,
  type ProfileValues,
} from "@/lib/validators";
import type { Customer } from "@/types/api";
import { PasswordInput } from "./auth-forms";

export function ProfileForm({ customer }: { customer: Customer }) {
  const setCustomer = useSetCustomer();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: customer.name, phone: customer.phone ?? "" },
  });
  const errors = form.formState.errors;

  const mutation = useMutation({
    mutationFn: (values: ProfileValues) =>
      api.patch<{ customer: Customer }>("/account/me", {
        name: values.name,
        phone: values.phone ? normalizePhone(values.phone) : null,
      }),
    onSuccess: ({ customer: updated }) => {
      setCustomer(updated);
      form.reset({ name: updated.name, phone: updated.phone ?? "" });
      toast.success("Profil diperbarui");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-5">
      <Field>
        <FieldLabel htmlFor="profile-email">Email</FieldLabel>
        <Input id="profile-email" value={customer.email} readOnly disabled className={inputClass} />
        <FieldDescription>Email dipakai untuk masuk dan tidak bisa diubah.</FieldDescription>
      </Field>
      <Field data-invalid={!!errors.name}>
        <FieldLabel htmlFor="profile-name">Nama lengkap</FieldLabel>
        <Input
          id="profile-name"
          autoComplete="name"
          className={inputClass}
          aria-invalid={!!errors.name}
          {...form.register("name")}
        />
        <FieldError errors={[errors.name]} />
      </Field>
      <Field data-invalid={!!errors.phone}>
        <FieldLabel htmlFor="profile-phone">Nomor HP (WhatsApp)</FieldLabel>
        <Input
          id="profile-phone"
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
      <Button type="submit" size="lg" disabled={mutation.isPending || !form.formState.isDirty}>
        {mutation.isPending && <Loader2 className="animate-spin" />}
        Simpan perubahan
      </Button>
    </form>
  );
}

export function ChangePasswordForm() {
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const errors = form.formState.errors;

  const mutation = useMutation({
    mutationFn: (values: ChangePasswordValues) =>
      api.patch<null>("/account/password", {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => {
      form.reset();
      toast.success("Password diganti");
    },
    onError: (error) => {
      if (error instanceof ApiError && error.details?.some((detail) => detail.path === "currentPassword")) {
        form.setError("currentPassword", { message: "Password saat ini salah" });
        return;
      }
      toast.error(getErrorMessage(error));
    },
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-5">
      <Field data-invalid={!!errors.currentPassword}>
        <FieldLabel htmlFor="current-password">Password saat ini</FieldLabel>
        <PasswordInput
          id="current-password"
          autoComplete="current-password"
          aria-invalid={!!errors.currentPassword}
          {...form.register("currentPassword")}
        />
        <FieldError errors={[errors.currentPassword]} />
      </Field>
      <Field data-invalid={!!errors.newPassword}>
        <FieldLabel htmlFor="new-password">Password baru</FieldLabel>
        <PasswordInput
          id="new-password"
          autoComplete="new-password"
          aria-invalid={!!errors.newPassword}
          {...form.register("newPassword")}
        />
        <FieldDescription>Minimal {PASSWORD_MIN_LENGTH} karakter.</FieldDescription>
        <FieldError errors={[errors.newPassword]} />
      </Field>
      <Field data-invalid={!!errors.confirmPassword}>
        <FieldLabel htmlFor="confirm-password">Ulangi password baru</FieldLabel>
        <PasswordInput
          id="confirm-password"
          autoComplete="new-password"
          aria-invalid={!!errors.confirmPassword}
          {...form.register("confirmPassword")}
        />
        <FieldError errors={[errors.confirmPassword]} />
      </Field>
      <Button type="submit" size="lg" variant="outline" disabled={mutation.isPending}>
        {mutation.isPending && <Loader2 className="animate-spin" />}
        Ganti password
      </Button>
    </form>
  );
}

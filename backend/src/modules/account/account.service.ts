import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma } from '@prisma/client';
import {
  BCRYPT_COST,
  CUSTOMER_SESSION_DAYS,
  CUSTOMER_TOKEN_AUDIENCE,
  MAX_CUSTOMER_ADDRESSES,
  STATUS_LABELS,
} from '../../config/constants';
import { env } from '../../config/env';
import { HttpError } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { buildPaginationMeta, toSkipTake } from '../../lib/response';
import type { AuthenticatedCustomer } from '../../types/express';
import type {
  AccountOrdersQuery,
  AddressInput,
  ChangePasswordInput,
  RegisterInput,
  UpdateProfileInput,
} from './account.schema';

/** Lihat auth.service.ts: menyamakan waktu respons saat email tidak terdaftar. */
const DUMMY_PASSWORD_HASH = '$2b$12$F9D0AwfgF2ob3eaKTPghJeVpmr8VoqK800hFiEN5I6N1zIPEK4XMi';

const ORDER_PREVIEW_ITEMS = 3;

const publicCustomerSelect = { id: true, email: true, name: true, phone: true } as const;

const addressSelect = {
  id: true,
  label: true,
  recipientName: true,
  phone: true,
  address: true,
  areaId: true,
  areaLabel: true,
  city: true,
  postalCode: true,
  isDefault: true,
} as const;

/** Alamat utama dulu, lalu yang terakhir diubah. */
const addressOrder: Prisma.CustomerAddressOrderByWithRelationInput[] = [
  { isDefault: 'desc' },
  { updatedAt: 'desc' },
];

// ---------------------------------------------------------------
// Token
// ---------------------------------------------------------------

export function signCustomerToken(customerId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: customerId,
    audience: CUSTOMER_TOKEN_AUDIENCE,
    expiresIn: `${CUSTOMER_SESSION_DAYS}d`,
  });
}

/** Mengembalikan id pelanggan jika token valid, selain itu null. */
export function verifyCustomerToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      audience: CUSTOMER_TOKEN_AUDIENCE,
    });
    if (typeof payload === 'string' || typeof payload.sub !== 'string' || !payload.sub) {
      return null;
    }
    return payload.sub;
  } catch {
    return null;
  }
}

export function findCustomerById(id: string): Promise<AuthenticatedCustomer | null> {
  return prisma.customer.findUnique({ where: { id }, select: publicCustomerSelect });
}

// ---------------------------------------------------------------
// Sesi & profil
// ---------------------------------------------------------------

function isEmailTaken(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}

export async function register(
  input: RegisterInput,
): Promise<{ customer: AuthenticatedCustomer; token: string }> {
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

  try {
    const customer = await prisma.customer.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        phone: input.phone ?? null,
        lastLoginAt: new Date(),
      },
      select: publicCustomerSelect,
    });
    return { customer, token: signCustomerToken(customer.id) };
  } catch (err) {
    if (isEmailTaken(err)) {
      throw HttpError.conflict('Email ini sudah terdaftar. Silakan masuk.', [
        { path: 'email', message: 'Email sudah terdaftar' },
      ]);
    }
    throw err;
  }
}

export async function login(
  email: string,
  password: string,
): Promise<{ customer: AuthenticatedCustomer; token: string }> {
  const found = await prisma.customer.findUnique({ where: { email } });
  const passwordValid = await bcrypt.compare(password, found?.passwordHash ?? DUMMY_PASSWORD_HASH);

  if (!found || !passwordValid) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email atau password salah');
  }

  const customer = await prisma.customer.update({
    where: { id: found.id },
    data: { lastLoginAt: new Date() },
    select: publicCustomerSelect,
  });

  return { customer, token: signCustomerToken(customer.id) };
}

export function updateProfile(
  customerId: string,
  input: UpdateProfileInput,
): Promise<AuthenticatedCustomer> {
  return prisma.customer.update({
    where: { id: customerId },
    data: { name: input.name, phone: input.phone ?? null },
    select: publicCustomerSelect,
  });
}

export async function changePassword(customerId: string, input: ChangePasswordInput): Promise<void> {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { passwordHash: true },
  });
  if (!customer || !(await bcrypt.compare(input.currentPassword, customer.passwordHash))) {
    throw HttpError.validation('Password saat ini salah', [
      { path: 'currentPassword', message: 'Password saat ini salah' },
    ]);
  }

  await prisma.customer.update({
    where: { id: customerId },
    data: { passwordHash: await bcrypt.hash(input.newPassword, BCRYPT_COST) },
  });
}

// ---------------------------------------------------------------
// Buku alamat
// ---------------------------------------------------------------

function toAddressData(input: AddressInput) {
  return {
    label: input.label ?? null,
    recipientName: input.recipientName,
    phone: input.phone,
    address: input.address,
    areaId: input.areaId ?? null,
    areaLabel: input.areaLabel,
    city: input.city ?? null,
    postalCode: input.postalCode ?? null,
  };
}

export function listAddresses(customerId: string) {
  return prisma.customerAddress.findMany({
    where: { customerId },
    orderBy: addressOrder,
    select: addressSelect,
  });
}

export async function createAddress(customerId: string, input: AddressInput) {
  const data = toAddressData(input);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.customerAddress.findMany({
      where: { customerId },
      select: addressSelect,
    });

    // Checkout bisa mengirim alamat yang sama berulang kali ("simpan alamat ini") → jangan duplikat.
    const duplicate = existing.find(
      (item) =>
        item.recipientName === data.recipientName &&
        item.phone === data.phone &&
        item.address === data.address &&
        item.areaId === data.areaId &&
        item.areaLabel === data.areaLabel &&
        item.postalCode === data.postalCode,
    );
    if (duplicate) return duplicate;

    if (existing.length >= MAX_CUSTOMER_ADDRESSES) {
      throw HttpError.conflict(
        `Maksimal ${MAX_CUSTOMER_ADDRESSES} alamat. Hapus alamat lama untuk menambah yang baru.`,
      );
    }

    // Alamat pertama otomatis jadi alamat utama.
    const isDefault = existing.length === 0 || input.isDefault === true;
    if (isDefault) {
      await tx.customerAddress.updateMany({
        where: { customerId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.customerAddress.create({
      data: { ...data, customerId, isDefault },
      select: addressSelect,
    });
  });
}

export async function updateAddress(customerId: string, addressId: string, input: AddressInput) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.customerAddress.findFirst({
      where: { id: addressId, customerId },
      select: { id: true, isDefault: true },
    });
    if (!current) throw HttpError.notFound('Alamat tidak ditemukan');

    // Status utama hanya bisa dipindahkan ke alamat lain, tidak bisa dilepas begitu saja.
    const isDefault = current.isDefault || input.isDefault === true;
    if (isDefault && !current.isDefault) {
      await tx.customerAddress.updateMany({
        where: { customerId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.customerAddress.update({
      where: { id: current.id },
      data: { ...toAddressData(input), isDefault },
      select: addressSelect,
    });
  });
}

export async function deleteAddress(customerId: string, addressId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const current = await tx.customerAddress.findFirst({
      where: { id: addressId, customerId },
      select: { id: true, isDefault: true },
    });
    if (!current) throw HttpError.notFound('Alamat tidak ditemukan');

    await tx.customerAddress.delete({ where: { id: current.id } });

    if (current.isDefault) {
      const next = await tx.customerAddress.findFirst({
        where: { customerId },
        orderBy: { updatedAt: 'desc' },
        select: { id: true },
      });
      if (next) {
        await tx.customerAddress.update({ where: { id: next.id }, data: { isDefault: true } });
      }
    }
  });
}

// ---------------------------------------------------------------
// Riwayat pesanan
// ---------------------------------------------------------------

export async function listOrders(customerId: string, query: AccountOrdersQuery) {
  const where: Prisma.OrderWhereInput = { customerId };

  const [total, orders] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...toSkipTake(query.page, query.limit),
      select: {
        orderNumber: true,
        accessToken: true,
        status: true,
        createdAt: true,
        grandTotal: true,
        trackingNumber: true,
        items: {
          orderBy: { id: 'asc' },
          select: {
            productName: true,
            variantSize: true,
            variantColor: true,
            imageUrl: true,
            quantity: true,
          },
        },
      },
    }),
  ]);

  return {
    items: orders.map((order) => ({
      orderNumber: order.orderNumber,
      // Pemilik pesanan boleh membuka halaman status tanpa "Cek Pesanan".
      accessToken: order.accessToken,
      status: order.status,
      statusLabel: STATUS_LABELS[order.status],
      createdAt: order.createdAt,
      grandTotal: order.grandTotal,
      trackingNumber: order.trackingNumber,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      items: order.items.slice(0, ORDER_PREVIEW_ITEMS).map((item) => ({
        productName: item.productName,
        size: item.variantSize,
        color: item.variantColor,
        imageUrl: item.imageUrl,
        quantity: item.quantity,
      })),
      moreItems: Math.max(0, order.items.length - ORDER_PREVIEW_ITEMS),
    })),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

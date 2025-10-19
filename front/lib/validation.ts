import { z } from 'zod';
import { ARC_TYPES, MAX_UNIT_NAME_LENGTH, MAX_DECIMALS, MAX_TOKEN_SUPPLY } from './constants';

export const traitSchema = z.object({
  trait_type: z.string().min(1, 'Trait type is required'),
  value: z.union([z.string(), z.number()]),
});

export const nftDetailsSchema = z.object({
  name: z.string().min(1, 'Name is required').max(32, 'Name must be 32 characters or less'),
  unitName: z
    .string()
    .min(1, 'Unit name is required')
    .max(MAX_UNIT_NAME_LENGTH, `Unit name must be ${MAX_UNIT_NAME_LENGTH} characters or less`)
    .regex(/^[a-zA-Z0-9]+$/, 'Unit name can only contain letters and numbers'),
  description: z.string().min(1, 'Description is required').max(1000, 'Description is too long'),
  arcType: z.enum([ARC_TYPES.ARC3, ARC_TYPES.ARC19]),
  traits: z.array(traitSchema).optional(),
});

export type NFTDetailsFormData = z.infer<typeof nftDetailsSchema>;

export const buildTransactionSchema = z.object({
  name: z.string(),
  unitName: z.string(),
  description: z.string(),
  arcType: z.enum([ARC_TYPES.ARC3, ARC_TYPES.ARC19]),
  ipfsCid: z.string(),
  sha256Bytes: z.string().optional(),
  creator: z.string(),
  traits: z.array(traitSchema).optional(),
});

export type BuildTransactionData = z.infer<typeof buildTransactionSchema>;

// Token validation schemas
const algorandAddressRegex = /^[A-Z2-7]{58}$/;

export const tokenDetailsSchema = z.object({
  name: z.string().min(1, 'Name is required').max(32, 'Name must be 32 characters or less'),
  unitName: z
    .string()
    .min(1, 'Unit name is required')
    .max(MAX_UNIT_NAME_LENGTH, `Unit name must be ${MAX_UNIT_NAME_LENGTH} characters or less`)
    .regex(/^[a-zA-Z0-9]+$/, 'Unit name can only contain letters and numbers'),
  totalSupply: z
    .number()
    .positive('Total supply must be greater than 0')
    .int('Total supply must be a whole number')
    .max(Number.MAX_SAFE_INTEGER, 'Total supply is too large'),
  decimals: z
    .number()
    .min(0, 'Decimals must be at least 0')
    .max(MAX_DECIMALS, `Decimals must be at most ${MAX_DECIMALS}`)
    .int('Decimals must be a whole number'),
  description: z.string().max(1000, 'Description is too long').optional(),
  url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  metadataHash: z.string().optional(),
  // Management addresses (optional)
  managerAddress: z
    .string()
    .regex(algorandAddressRegex, 'Invalid Algorand address')
    .optional()
    .or(z.literal('')),
  reserveAddress: z
    .string()
    .regex(algorandAddressRegex, 'Invalid Algorand address')
    .optional()
    .or(z.literal('')),
  freezeAddress: z
    .string()
    .regex(algorandAddressRegex, 'Invalid Algorand address')
    .optional()
    .or(z.literal('')),
  clawbackAddress: z
    .string()
    .regex(algorandAddressRegex, 'Invalid Algorand address')
    .optional()
    .or(z.literal('')),
  defaultFrozen: z.boolean().default(false),
});

export type TokenDetailsFormData = z.infer<typeof tokenDetailsSchema>;

export const buildTokenTransactionSchema = z.object({
  name: z.string(),
  unitName: z.string(),
  totalSupply: z.number(),
  decimals: z.number(),
  description: z.string().optional(),
  url: z.string().optional(),
  logoIpfsCid: z.string().optional(),
  metadataHash: z.string().optional(),
  creator: z.string(),
  managerAddress: z.string().optional(),
  reserveAddress: z.string().optional(),
  freezeAddress: z.string().optional(),
  clawbackAddress: z.string().optional(),
  defaultFrozen: z.boolean(),
});

export type BuildTokenTransactionData = z.infer<typeof buildTokenTransactionSchema>;

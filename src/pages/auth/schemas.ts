import { z } from 'zod'

export const emailSchema = z.string().trim().toLowerCase().min(1, 'Email is required').max(254).email('Enter a valid email address')
export const passwordSchema = z.string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use 72 characters or fewer')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/\d/, 'Include at least one number')

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, 'Password is required').max(72) })
export const signupSchema = z.object({
  displayName: z.string().trim().min(2, 'Enter at least 2 characters').max(60, 'Keep it under 60 characters'),
  email: emailSchema,
  password: passwordSchema,
  confirm: z.string(),
  terms: z.literal(true, { message: 'Please accept the terms to continue' }),
}).refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Passwords don’t match' })
export const forgotSchema = z.object({ email: emailSchema })
export const resetSchema = z.object({ password: passwordSchema, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Passwords don’t match' })

export type LoginValues = z.infer<typeof loginSchema>
export type SignupValues = z.infer<typeof signupSchema>
export type ForgotValues = z.infer<typeof forgotSchema>
export type ResetValues = z.infer<typeof resetSchema>

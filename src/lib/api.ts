import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    return apiError(err.issues[0]?.message ?? 'Invalid input', 400);
  }
  if (err instanceof Error) {
    if (err.message === 'UNAUTHORIZED') return apiError('Please log in to continue.', 401);
    if (err.message === 'FORBIDDEN') return apiError('You do not have permission to do this.', 403);
    return apiError(err.message, 400);
  }
  console.error(err);
  return apiError('Something went wrong. Please try again.', 500);
}

export function bookingNumber() {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `TIF${Date.now().toString().slice(-6)}${rand}`;
}

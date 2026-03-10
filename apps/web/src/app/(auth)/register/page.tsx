'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { registerSchema, type RegisterInput } from '@accounting/shared';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser } = useAuth();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      tenantName: '',
      tenantSlug: '',
    },
  });

  const organizationName = watch('tenantName');

  useEffect(() => {
    if (organizationName) {
      setValue('tenantSlug', slugify(organizationName));
    }
  }, [organizationName, setValue]);

  const onSubmit = async (data: RegisterInput) => {
    try {
      await registerUser(data);
      router.push('/onboarding');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Registration failed';
      setError('root', { message });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <h2 className="text-xl font-semibold text-slate-900">
        Create your account
      </h2>

      {errors.root && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
          {errors.root.message}
        </div>
      )}

      <div className="space-y-2">
        <label
          htmlFor="name"
          className="block text-sm font-medium text-slate-700"
        >
          Name
        </label>
        <input
          id="name"
          type="text"
          autoComplete="name"
          {...register('name')}
          className={cn(
            'block w-full rounded-md border px-3 py-2 text-slate-900 shadow-sm',
            'placeholder:text-slate-400',
            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
            errors.name
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
              : 'border-slate-300'
          )}
          placeholder="John Doe"
        />
        {errors.name && (
          <p className="text-sm text-red-600">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="email"
          className="block text-sm font-medium text-slate-700"
        >
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          {...register('email')}
          className={cn(
            'block w-full rounded-md border px-3 py-2 text-slate-900 shadow-sm',
            'placeholder:text-slate-400',
            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
            errors.email
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
              : 'border-slate-300'
          )}
          placeholder="you@example.com"
        />
        {errors.email && (
          <p className="text-sm text-red-600">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="password"
          className="block text-sm font-medium text-slate-700"
        >
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          {...register('password')}
          className={cn(
            'block w-full rounded-md border px-3 py-2 text-slate-900 shadow-sm',
            'placeholder:text-slate-400',
            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
            errors.password
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
              : 'border-slate-300'
          )}
          placeholder="••••••••"
        />
        {errors.password && (
          <p className="text-sm text-red-600">{errors.password.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="tenantName"
          className="block text-sm font-medium text-slate-700"
        >
          Organization name
        </label>
        <input
          id="tenantName"
          type="text"
          autoComplete="organization"
          {...register('tenantName')}
          className={cn(
            'block w-full rounded-md border px-3 py-2 text-slate-900 shadow-sm',
            'placeholder:text-slate-400',
            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
            errors.tenantName
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
              : 'border-slate-300'
          )}
          placeholder="Acme Inc"
        />
        {errors.tenantName && (
          <p className="text-sm text-red-600">{errors.tenantName.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="tenantSlug"
          className="block text-sm font-medium text-slate-700"
        >
          Organization slug
        </label>
        <input
          id="tenantSlug"
          type="text"
          {...register('tenantSlug')}
          className={cn(
            'block w-full rounded-md border bg-slate-50 px-3 py-2 text-slate-600 shadow-sm',
            'placeholder:text-slate-400',
            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
            errors.tenantSlug
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
              : 'border-slate-300'
          )}
          placeholder="acme-inc"
          readOnly
        />
        <p className="text-xs text-slate-500">
          Auto-generated from organization name (lowercase with hyphens)
        </p>
        {errors.tenantSlug && (
          <p className="text-sm text-red-600">{errors.tenantSlug.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className={cn(
          'w-full rounded-md bg-blue-600 px-4 py-2.5 font-medium text-white',
          'hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed'
        )}
      >
        {isSubmitting ? 'Creating account...' : 'Create account'}
      </button>

      <p className="text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-medium text-blue-600 hover:text-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/accounting',
  transpilePackages: ['@accounting/shared', '@accounting/ui'],
};

module.exports = nextConfig;

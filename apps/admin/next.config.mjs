/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/admin',
  transpilePackages: ['@learnloop/core'],
  serverExternalPackages: ['@node-rs/argon2'],
  webpack(config, { isServer }) {
    if (isServer) {
      const externalArgon2 = ({ request }, callback) => {
        if (request === '@node-rs/argon2' || request?.startsWith('@node-rs/argon2/')) {
          return callback(null, `commonjs ${request}`);
        }
        callback();
      };
      config.externals = Array.isArray(config.externals)
        ? [...config.externals, externalArgon2]
        : [config.externals, externalArgon2];
    }
    return config;
  },
};

export default nextConfig;
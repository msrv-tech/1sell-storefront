/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', { tsconfig: { jsx: 'react-jsx' } }],
  },
  testMatch: ['**/__tests__/**/*.spec.ts', '**/__tests__/agent_checkout.test.tsx'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'json'],
  moduleNameMapper: {
    '^@sentry/nextjs$': '<rootDir>/__mocks__/@sentry/nextjs.ts',
    '^node-mocks-http$': '<rootDir>/__mocks__/node-mocks-http.ts',
  },
};



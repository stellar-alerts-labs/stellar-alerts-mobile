// ESLint v9 flat config: TypeScript + React Hooks rules.
//
// `npm run lint` runs this over app/ and src/ (`eslint "src/**/*.{ts,tsx}"
// "app/**/*.{ts,tsx}"`), and CI runs it on every PR (see
// .github/workflows/ci.yml). The recommended sets are used as-is so lint
// runs over the current codebase; tighten individual rules in follow-ups.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

export default tseslint.config(
  {
    // Generated and platform folders are never linted.
    ignores: ['node_modules/', 'dist/', 'android/', 'ios/', '.expo/', 'coverage/'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
);

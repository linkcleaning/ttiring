// 없는 변수를 쓰는 실수를 잡는 검사.
//
// 왜 이게 있냐면: 2027-01-02에 `getItem`을 쓰면서 가져오기(import)를
// 빠뜨린 파일이 있었는데, 빌드는 그냥 통과하고 앱에서만 터졌습니다.
// (빌드 도구는 모르는 이름을 '전역 변수겠지' 하고 넘어갑니다.)
// 그래서 빌드 전에 이 검사를 먼저 돌립니다.
import globals from 'globals';
import react from 'eslint-plugin-react';

export default [
  {
    files: ['src/**/*.{js,jsx}', 'worker/**/*.js', 'public/sw.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: {
        ...globals.browser,
        ...globals.serviceworker,
        process: 'readonly',
      },
    },
    plugins: { react },
    settings: { react: { version: 'detect' } },
    rules: {
      // 핵심: 선언하지도, 가져오지도 않은 이름을 쓰면 오류
      'no-undef': 'error',
      // JSX 안에서 쓴 컴포넌트도 '쓴 것'으로 쳐 줘야 아래 규칙이 맞습니다
      'react/jsx-uses-vars': 'error',
      'react/jsx-uses-react': 'off',
      // 가져와 놓고 안 쓰는 것도 알려 줍니다 (지운 자리 흔적 찾기)
      'no-unused-vars': ['warn', { args: 'none', varsIgnorePattern: '^_' }],
    },
  },
];

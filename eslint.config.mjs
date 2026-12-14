import next from 'eslint-config-next'

const config = [...next, { ignores: ['.next/**', 'test-results/**', 'next-env.d.ts'] }]
export default config

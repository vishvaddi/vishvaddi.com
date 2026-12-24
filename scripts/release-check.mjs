import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

export function runSteps(steps, options = {}) {
  for (const [command, ...args] of steps) {
    const result = spawnSync(command, args, { stdio: 'inherit', ...options, shell: false })
    if (result.error || result.signal || result.status !== 0) {
      console.error(`Release check stopped: ${command} ${args.join(' ')} (${result.error?.message ?? result.signal ?? result.status})`)
      return result.status || 1
    }
  }
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const npm = process.env.npm_execpath
  if (!npm) {
    console.error('Run with npm run release:check')
    process.exitCode = 1
  } else {
    process.exitCode = runSteps([
      [process.execPath, '--test', 'scripts/release-check.test.mjs'],
      [process.execPath, '--experimental-strip-types', '--test', 'scripts/auth.test.mjs'],
      [process.execPath, '--experimental-strip-types', '--test', 'scripts/combinator-model.test.mjs'],
      [process.execPath, '--experimental-strip-types', '--test', 'scripts/studio-midi.test.mjs'],
      [process.execPath, '--experimental-strip-types', 'scripts/audio-ear-check.mjs'],
      [process.execPath, '--experimental-strip-types', '--test', 'scripts/pro-api.test.mjs', 'scripts/store-api.test.mjs', 'scripts/training-model.test.mjs', 'scripts/albums-model.test.mjs', 'scripts/voice-text.test.mjs', 'scripts/money-model.test.mjs', 'scripts/kitchen-model.test.mjs', 'scripts/recipe-jsonld.test.mjs', 'scripts/market-proxy.test.mjs', 'scripts/reader-proxy.test.mjs', 'scripts/site-routing.test.mjs', 'scripts/binpack.test.mjs', 'scripts/calc-engine.test.mjs', 'scripts/carpentry.test.mjs', 'scripts/holidays.test.mjs', 'scripts/lattice-model.test.mjs', 'scripts/markup.test.mjs', 'scripts/materials-calc.test.mjs', 'scripts/prepping-model.test.mjs', 'scripts/site-ux.test.mjs', 'scripts/triangle.test.mjs'],
      [process.execPath, npm, 'run', 'check'],
      [process.execPath, npm, 'run', 'build'],
      [process.execPath, '--experimental-strip-types', '--test', 'scripts/offline-manifest.test.mjs'],
      [process.execPath, 'scripts/feature-upgrades-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/life-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/money-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/kitchen-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/pro-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/seo-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/materials-answers-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/site-tools-responsive-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/programme-responsive-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/site-tools-ux-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/prepping-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/offline-e2e.mjs'],
      [process.execPath, 'scripts/audio-tools-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/studio-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/studio-daw-e2e.mjs'],
      [process.execPath, 'scripts/studio-responsive-e2e.mjs', 'dist'],
      [process.execPath, 'scripts/studio-ux-e2e.mjs'],
      [process.execPath, 'scripts/studio-samples-e2e.mjs'],
      [process.execPath, 'scripts/combinator-e2e.mjs'],
    ], { cwd: fileURLToPath(new URL('../', import.meta.url)) })
  }
}

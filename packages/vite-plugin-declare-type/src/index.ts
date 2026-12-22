import type { Plugin, ResolvedConfig } from 'vite';

import path from 'node:path';
import { styleText } from 'node:util';

import {
  API,
  formatDiagnostics,
  JsxEmit,
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
} from 'typescript/sync';

export default function sexyDeclareType(): Plugin {
  let config: ResolvedConfig;
  let entryFiles: string[] = [];

  return {
    name: 'vite-plugin-sexy-declare-type',
    apply: 'build',

    configResolved(resolvedConfig) {
      config = resolvedConfig;
      const libConfig = config.build.lib;

      if (!libConfig) {
        console.warn(
          '[sexy-declare-type] Only works with Vite library mode. Skipping.',
        );
        return;
      }

      const entry = typeof libConfig === 'object' ? libConfig.entry : undefined;

      if (!entry) {
        console.warn(
          '[sexy-declare-type] No entry found in library config. Skipping.',
        );
        return;
      }

      if (typeof entry === 'string') {
        entryFiles = [path.resolve(config.root, entry)];
      } else if (Array.isArray(entry)) {
        entryFiles = entry.map((e) => path.resolve(config.root, e));
      } else {
        entryFiles = Object.values(entry).map((e) =>
          path.resolve(config.root, e),
        );
      }
    },

    closeBundle: async () => {
      if (entryFiles.length === 0) return;

      const startTime = performance.now();

      const api = new API({ cwd: config.root });

      try {
        const program = api.createProgram(entryFiles, {
          declaration: true,
          emitDeclarationOnly: true,
          skipLibCheck: true,
          target: ScriptTarget.ESNext,
          module: ModuleKind.ESNext,
          moduleResolution: ModuleResolutionKind.Bundler,
          outDir: path.resolve(config.root, config.build.outDir),
          esModuleInterop: true,
          jsx: JsxEmit.Preserve,
        });
        const { diagnostics, emittedFiles } = program.emit();

        if (diagnostics.length > 0) {
          console.warn(
            `[sexy-declare-type] Some declarations were not generated.\n${formatDiagnostics(diagnostics, program)}`,
          );
        }

        const duration = ((performance.now() - startTime) / 1000).toFixed(2);

        console.log(
          `${styleText('green', '✓')} Sexy declarations ready in ${styleText('dim', `${duration}s`)} ${styleText('green', `(${emittedFiles.length} files)`)}`,
        );
      } finally {
        api.close();
      }
    },
  };
}

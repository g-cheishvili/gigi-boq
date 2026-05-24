import { config } from 'dotenv';
import { join } from 'path';
import { workspaceRoot } from '@nx/devkit';

const plugin = (additionalDefinitions) => ({
  name: 'setup-environment',
  setup(build) {
    const define = (build.initialOptions.define ??= {});
    const rootEnvFile = join(workspaceRoot, '.env');
    config({
      path: rootEnvFile,
    });
    const filteredEnv = Object.entries(process.env).filter(([key]) =>
      /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key),
    );

    const definitions = Object.fromEntries(
      Object.entries({
        ...Object.fromEntries(filteredEnv),
        ...(additionalDefinitions ? additionalDefinitions(build) : {}),
      }).map(([definition, value]) => [
        `process.env.${definition}`,
        value === undefined ? 'undefined' : JSON.stringify(value),
      ]),
    );

    if (typeof process.env.NX_TASK_TARGET_TARGET === 'undefined') {
      throw new Error(
        'Could not resolve "process.env.NX_TASK_TARGET_TARGET" variable',
      );
    }

    Object.assign(define, definitions);
  },
});
export default plugin;

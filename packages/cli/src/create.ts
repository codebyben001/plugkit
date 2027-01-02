import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { packageName, scaffoldFiles } from "./templates.js";

export async function runCreate(argv: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      core: { type: "string" },
      name: { type: "string" },
    },
  });
  const dirArg = positionals[0];
  if (!dirArg) throw new Error("Usage: create-plugkit <directory> [--name <name>] [--core <path>]");
  const target = path.resolve(dirArg);
  if (target === path.parse(target).root)
    throw new Error("Refusing to scaffold the filesystem root");
  const name = packageName(values.name ?? path.basename(target));
  const localCore = values.core === undefined ? undefined : await localPackagePaths(values.core);
  await mkdir(target, { recursive: true });
  const existing = await readdir(target);
  if (existing.length > 0) throw new Error(`Directory is not empty: ${target}`);
  const coreDependency = localCore ? fileDependency(target, localCore.core) : "^0.1.0";
  const testingDependency = localCore ? fileDependency(target, localCore.testing) : "^0.1.0";
  const files = scaffoldFiles({ name, coreDependency, testingDependency });
  for (const [file, contents] of Object.entries(files)) {
    const full = path.join(target, file);
    if (!full.startsWith(target + path.sep) && full !== target)
      throw new Error("Refusing to write outside the target");
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, contents, { encoding: "utf8", flag: "wx" });
  }
  process.stdout.write(`Created ${name} in ${target}\n`);
}

// Verify the explicitly selected local package references before creating
// the destination. This is not a dependency install or resolution check.
async function localPackagePaths(value: string): Promise<{ core: string; testing: string }> {
  if (!value.trim()) throw new Error("--core must point to the local PlugKit core directory");
  const core = path.resolve(value);
  const testing = path.resolve(core, "../testing");
  for (const [directory, name] of [
    [core, "@plugkit/core"],
    [testing, "@plugkit/testing"],
  ] as const) {
    let manifest: unknown;
    try {
      manifest = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
    } catch {
      throw new Error(
        `Invalid --core: cannot read a valid package.json for ${name}. Use a local PlugKit checkout with both packages.`,
      );
    }
    if (
      !manifest ||
      typeof manifest !== "object" ||
      !("name" in manifest) ||
      manifest.name !== name
    ) {
      throw new Error(
        `Invalid --core: expected package name ${name}. Use a local PlugKit checkout with both packages.`,
      );
    }
  }
  return { core, testing };
}

function fileDependency(fromDir: string, dependencyPath: string): string {
  const relative = path.relative(fromDir, path.resolve(dependencyPath)).split(path.sep).join("/");
  return `file:${relative.startsWith(".") ? relative : `./${relative}`}`;
}

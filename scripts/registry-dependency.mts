/** Registry metadata may contain a package name or an already-versioned spec. */
export type RegistryLock = {
  packages?: Record<string, { version?: string } | undefined>;
};

export function pinRegistryDependency(spec: string, lock: RegistryLock): string {
  const match = /^(@[^/]+\/[^@]+|[^@]+)(?:@([^\s]+))?$/.exec(spec);
  const name = match?.[1];
  const version = name && lock.packages?.[`node_modules/${name}`]?.version;
  if (!version) throw new Error(`Missing locked registry dependency: ${spec}`);
  return `${name}@${version}`;
}

/** Both registry emitters use the same structural-token dependency rule. */
export function registryTokenDependencies(item: {
  name: string;
  type?: string;
  files?: { path?: string }[];
  registryDependencies?: string[];
}): string[] | undefined {
  const needsTokens = item.name !== 'ghost-tokens' && item.type !== 'registry:lib'
    && item.files?.some(file => file.path?.startsWith('src/components/ui/'));
  return needsTokens
    ? [...new Set([...(item.registryDependencies ?? []), 'ghost-tokens'])]
    : item.registryDependencies;
}

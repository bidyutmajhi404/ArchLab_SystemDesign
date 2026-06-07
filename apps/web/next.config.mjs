import path from "node:path";
import { fileURLToPath } from "node:url";

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: workspaceRoot
  },
  transpilePackages: [
    "@archlab/schemas",
    "@archlab/component-specs",
    "@archlab/topology",
    "@archlab/policy"
  ]
};

export default nextConfig;

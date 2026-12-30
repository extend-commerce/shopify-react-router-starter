import fs from 'fs';

import { ApiType, shopifyApiProject } from '@shopify/api-codegen-preset';
import { type IGraphQLConfig } from 'graphql-config';

import { apiVersion } from './app/lib/shopify-api-version';

function getConfig() {
  const config: IGraphQLConfig = {
    projects: {
      default: shopifyApiProject({
        apiType: ApiType.Admin,
        apiVersion,
        documents: [
          './app/**/*.{js,ts,jsx,tsx}',
          './app/.server/**/*.{js,ts,jsx,tsx}',
          '!./app/lib/partner-api.server.ts',
        ],
        outputDir: './app/types',
      }),
    },
  };

  let extensions: string[] = [];
  try {
    extensions = fs.readdirSync('./extensions');
  } catch {
    // ignore if no extensions
  }

  for (const entry of extensions) {
    const extensionPath = `./extensions/${entry}`;
    const schema = `${extensionPath}/schema.graphql`;
    if (!fs.existsSync(schema)) {
      continue;
    }
    config.projects[entry] = {
      schema,
      documents: [`${extensionPath}/**/*.graphql`],
    };
  }

  return config;
}

export default getConfig();

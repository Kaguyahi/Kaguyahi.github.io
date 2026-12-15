import { buildHome } from './home.js';
import { buildArchive } from './archive.js';
import { buildAbout } from './about.js';
import { buildLinks } from './links.js';
import { buildProjects } from './projects.js';
import { buildArticles } from './articles.js';

const BUILDERS = {
  home: buildHome,
  archive: buildArchive,
  about: buildAbout,
  links: buildLinks,
  tags: buildProjects,
  articles: buildArticles,
};

export function buildBuilding(mod, M, tex, ctx) {
  const fn = BUILDERS[mod.id];
  if (!fn) throw new Error('Unknown building: ' + mod.id);
  return fn(M, tex, mod, ctx);
}

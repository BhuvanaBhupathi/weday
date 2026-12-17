import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ConfigService } from '@nestjs/config';
import { Octokit } from '@octokit/rest';
import { createAppAuth } from '@octokit/auth-app';
import { PrismaService } from '../../database/prisma.service';
import type { ConnectRepositoryDto } from './dto/connect-repository.dto';
import { decryptToken } from '../../common/utils/token-crypto';

const execFileAsync = promisify(execFile);

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

/**
 * GithubService — All GitHub API calls centralized here.
 * Uses GitHub App installation tokens (not personal tokens) for repository access.
 * Personal GitHub OAuth token is used only for user-identity operations.
 */
@Injectable()
export class GithubService {
  private readonly logger = new Logger(GithubService.name);
  private readonly appOctokit: Octokit | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    const appId = config.get<string>('GITHUB_APP_ID');
    const privateKey = config.get<string>('GITHUB_PRIVATE_KEY');
    const clientId = config.get<string>('GITHUB_CLIENT_ID');
    const clientSecret = config.get<string>('GITHUB_CLIENT_SECRET');

    if (appId && privateKey) {
      this.appOctokit = new Octokit({
        authStrategy: createAppAuth,
        auth: {
          appId,
          privateKey: privateKey.replace(/\\n/g, '\n'), // Handle escaped newlines in env
          clientId,
          clientSecret,
        },
      });
      this.logger.log('GitHub App initialized');
    } else {
      this.logger.warn('GitHub App credentials not configured — GitHub features will be limited');
    }
  }

  /**
   * Get an installation-scoped Octokit instance for a repository.
   * Uses cached tokens from Redis where possible.
   */
  private async getInstallationOctokit(installationId: number): Promise<Octokit> {
    if (!this.appOctokit) {
      throw new BadRequestException('GitHub App not configured');
    }

    return new Octokit({
      authStrategy: createAppAuth,
      auth: {
        appId: this.config.get<string>('GITHUB_APP_ID'),
        privateKey: this.config.get<string>('GITHUB_PRIVATE_KEY', '').replace(/\\n/g, '\n'),
        installationId,
      },
    });
  }

  private resolveToken(token?: string | null): string | null {
    const plain = decryptToken(token);
    if (!plain) return null;
    const trimmed = plain.trim();
    if (
      trimmed.length === 0 ||
      trimmed === 'dev-token-local' ||
      trimmed === 'direct-github-access' ||
      trimmed === 'local-google-session'
    ) {
      return null;
    }
    return trimmed;
  }

  private isRealGithubToken(token?: string | null): token is string {
    return Boolean(this.resolveToken(token));
  }

  private async getRepoOctokit(repo: any, userToken?: string): Promise<Octokit> {
    if (repo.installationId && this.appOctokit) {
      try {
        return await this.getInstallationOctokit(repo.installationId);
      } catch (e: any) {
        this.logger.warn(`Failed to create installation Octokit: ${e.message}`);
      }
    }
    const resolvedUser = this.resolveToken(userToken);
    if (resolvedUser) {
      return new Octokit({ auth: resolvedUser });
    }
    const envToken = this.resolveToken(this.config.get<string>('GITHUB_TOKEN'));
    if (envToken) {
      return new Octokit({ auth: envToken });
    }
    return new Octokit();
  }

  /**
   * List repositories for a GitHub user (or the authenticated user if a real PAT is present).
   * Falls back to GitHub public repositories page when REST API rate limits are reached.
   */
  async getUserRepositories(username: string, userToken?: string) {
    const cleanUsername = (username || 'BhuvanaBhupathi').trim();
    try {
      let reposData: any[] = [];

      if (this.isRealGithubToken(userToken)) {
        try {
          const octokit = this.getUserOctokit(this.resolveToken(userToken)!);
          const response = await octokit.repos.listForAuthenticatedUser({
            sort: 'updated',
            per_page: 100,
            affiliation: 'owner,collaborator,organization_member',
          });
          reposData = response.data;
        } catch (err: any) {
          this.logger.warn(`Authenticated repo list failed for ${cleanUsername}, falling back: ${err.message}`);
        }
      }

      if (reposData.length === 0) {
        try {
          const octokit = new Octokit();
          const response = await octokit.repos.listForUser({
            username: cleanUsername,
            sort: 'updated',
            per_page: 100,
            type: 'all',
          });
          reposData = response.data;
        } catch (restErr: any) {
          this.logger.warn(
            `GitHub REST listForUser failed for ${cleanUsername} (${restErr.message}), using public web fallback`,
          );
          return await this.fetchPublicReposFromWeb(cleanUsername);
        }
      }

      return reposData.map((r) => ({
        id: r.id,
        name: r.name,
        fullName: r.full_name,
        owner: r.owner?.login || cleanUsername,
        description: r.description || '',
        isPrivate: Boolean(r.private),
        defaultBranch: r.default_branch || 'main',
        htmlUrl: r.html_url,
        language: r.language || null,
        stargazersCount: r.stargazers_count || 0,
        forksCount: r.forks_count || 0,
        updatedAt: r.updated_at || r.pushed_at,
      }));
    } catch (err: any) {
      throw new BadRequestException(
        `Could not load repositories for GitHub user "${cleanUsername}": ${err.message}`,
      );
    }
  }

  private async fetchPublicReposFromWeb(username: string) {
    const res = await fetch(`https://github.com/${encodeURIComponent(username)}?tab=repositories`, {
      headers: { 'User-Agent': 'WEday-Collaborative-Workspace' },
    });
    if (res.status === 404) {
      throw new NotFoundException(`GitHub user "${username}" not found`);
    }
    if (!res.ok) {
      throw new Error(`GitHub returned HTTP ${res.status}`);
    }

    const html = await res.text();
    const blocks = html.split(/<li[^>]*itemprop="owns"[^>]*>/i).slice(1);
    const results: any[] = [];

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      const nameMatch = block.match(/itemprop="name codeRepository"[^>]*>\s*([^<\s]+)/i);
      if (!nameMatch) continue;
      const name = decodeHtmlEntities(nameMatch[1]);
      const descMatch = block.match(/itemprop="description"[^>]*>([\s\S]*?)<\/p>/i);
      const langMatch = block.match(/itemprop="programmingLanguage"[^>]*>([^<]+)<\/span>/i);
      const timeMatch = block.match(/<relative-time[^>]*datetime="([^"]+)"/i);

      results.push({
        id: Math.abs(
          Array.from(`${username}/${name}`).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7),
        ),
        name,
        fullName: `${username}/${name}`,
        owner: username,
        description: descMatch ? decodeHtmlEntities(descMatch[1].replace(/<[^>]+>/g, '')) : '',
        isPrivate: false,
        defaultBranch: 'main',
        htmlUrl: `https://github.com/${username}/${name}`,
        language: langMatch ? decodeHtmlEntities(langMatch[1]) : null,
        stargazersCount: 0,
        forksCount: 0,
        updatedAt: timeMatch ? timeMatch[1] : new Date().toISOString(),
      });
    }

    return results;
  }

  /**
   * Get an Octokit instance using the user's personal GitHub token.
   * Used for user-identity operations (not repository operations).
   */
  getUserOctokit(githubToken: string): Octokit {
    return new Octokit({ auth: githubToken });
  }

  /**
   * Connect a GitHub repository to a Band.
   * Works directly via GitHub REST API or git/public fallback without requiring external GitHub Apps.
   */
  async connectRepository(bandId: string, dto: ConnectRepositoryDto) {
    // Auto-detect installationId using GitHub App if configured
    let installationId = dto.installationId;
    if (!installationId && this.appOctokit) {
      try {
        const installRes = await this.appOctokit.apps.getRepoInstallation({
          owner: dto.owner,
          repo: dto.repo,
        });
        installationId = installRes.data.id;
      } catch (e: any) {
        this.logger.warn(`Could not auto-detect installation for ${dto.owner}/${dto.repo}: ${e.message}`);
      }
    }

    // Verify the repository exists BEFORE modifying existing DB record
    let repoData: {
      id: number;
      owner: { login: string };
      name: string;
      full_name: string;
      default_branch: string;
      private: boolean;
      html_url: string;
    };
    try {
      if (this.isRealGithubToken(dto.githubToken)) {
        try {
          const userOctokit = this.getUserOctokit(this.resolveToken(dto.githubToken)!);
          const response = await userOctokit.repos.get({
            owner: dto.owner,
            repo: dto.repo,
          });
          repoData = response.data;
        } catch (tokenErr: any) {
          this.logger.warn(
            `Token-authenticated repo lookup failed for ${dto.owner}/${dto.repo}, retrying public check: ${tokenErr.message}`,
          );
          repoData = await this.verifyPublicRepoWithFallback(dto.owner, dto.repo);
        }
      } else if (installationId && this.appOctokit) {
        const instOctokit = await this.getInstallationOctokit(installationId);
        const response = await instOctokit.repos.get({
          owner: dto.owner,
          repo: dto.repo,
        });
        repoData = response.data;
      } else {
        repoData = await this.verifyPublicRepoWithFallback(dto.owner, dto.repo);
      }
    } catch (err: any) {
      throw new NotFoundException(
        `GitHub repository ${dto.owner}/${dto.repo} not found or inaccessible: ${err.message}`,
      );
    }

    // Store / replace repository in WEday's DB only after verification succeeded
    const repository = await this.prisma.gitRepository.upsert({
      where: { bandId },
      create: {
        bandId,
        githubRepoId: repoData.id,
        owner: repoData.owner.login,
        name: repoData.name,
        fullName: repoData.full_name,
        defaultBranch: repoData.default_branch,
        isPrivate: repoData.private,
        htmlUrl: repoData.html_url,
        installationId: installationId || dto.installationId || null,
        syncedAt: new Date(),
      },
      update: {
        githubRepoId: repoData.id,
        owner: repoData.owner.login,
        name: repoData.name,
        fullName: repoData.full_name,
        defaultBranch: repoData.default_branch,
        isPrivate: repoData.private,
        htmlUrl: repoData.html_url,
        installationId: installationId || dto.installationId || null,
        syncedAt: new Date(),
      },
    });

    this.logger.log(`Repository ${repoData.full_name} connected to Band ${bandId}`);

    // Trigger initial sync of branches, commits, and PRs
    this.getBranches(bandId, dto.githubToken).catch((err) =>
      this.logger.warn(`Initial branch sync failed: ${err.message}`),
    );
    this.getCommits(bandId, undefined, 30, dto.githubToken).catch((err) =>
      this.logger.warn(`Initial commit sync failed: ${err.message}`),
    );
    this.getPullRequests(bandId, 'open', dto.githubToken).catch((err) =>
      this.logger.warn(`Initial PR sync failed: ${err.message}`),
    );

    return repository;
  }

  private async verifyPublicRepoWithFallback(owner: string, repo: string) {
    try {
      const anonOctokit = new Octokit();
      const response = await anonOctokit.repos.get({ owner, repo });
      return response.data;
    } catch (apiErr: any) {
      if (apiErr?.status === 404) {
        throw apiErr;
      }
      this.logger.warn(`Public Octokit repos.get rate-limited/failed for ${owner}/${repo}, verifying via git ls-remote`);
      const { stdout } = await execFileAsync(
        'git',
        ['ls-remote', '--symref', `https://github.com/${owner}/${repo}.git`, 'HEAD'],
        { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 10000 },
      );
      const symrefMatch = stdout.match(/ref:\s+refs\/heads\/([^\s]+)/);
      const defaultBranch = symrefMatch ? symrefMatch[1] : 'main';
      return {
        id: Math.abs(Array.from(`${owner}/${repo}`).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 17)),
        owner: { login: owner },
        name: repo,
        full_name: `${owner}/${repo}`,
        default_branch: defaultBranch,
        private: false,
        html_url: `https://github.com/${owner}/${repo}`,
      };
    }
  }

  /**
   * Disconnect a GitHub repository from a Band.
   */
  async disconnectRepository(bandId: string) {
    const existing = await this.prisma.gitRepository.findUnique({
      where: { bandId },
    });
    if (!existing) {
      throw new NotFoundException('No GitHub repository connected to this Band');
    }

    await this.prisma.gitRepository.delete({
      where: { bandId },
    });
    this.logger.log(`Disconnected repository ${existing.fullName} from Band ${bandId}`);
    return { success: true, message: `Disconnected ${existing.fullName}` };
  }

  /**
   * List files/directories at a path in the repository.
   */
  async getRepositoryContents(
    bandId: string,
    path: string = '',
    ref?: string,
    userToken?: string,
  ) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    try {
      const response = await octokit.repos.getContent({
        owner: repo.owner,
        repo: repo.name,
        path,
        ref: ref || repo.defaultBranch,
      });
      return response.data;
    } catch (err: any) {
      this.logger.warn(`Octokit getContent failed for ${repo.fullName}/${path}, deriving from tree: ${err.message}`);
      const tree = await this.getRepositoryTree(bandId, ref, userToken);
      const prefix = path ? `${path.replace(/^\/+|\/+$/g, '')}/` : '';
      const seen = new Set<string>();
      const entries: any[] = [];
      for (const item of tree) {
        if (!item.path || !item.path.startsWith(prefix)) continue;
        const rest = item.path.slice(prefix.length);
        const topName = rest.split('/')[0];
        if (!topName || seen.has(topName)) continue;
        seen.add(topName);
        const fullPath = prefix + topName;
        const isDir = rest.includes('/') || item.type === 'tree';
        entries.push({
          name: topName,
          path: fullPath,
          type: isDir ? 'dir' : 'file',
        });
      }
      return entries;
    }
  }

  /**
   * Get recursive file tree of the connected repository.
   */
  async getRepositoryTree(bandId: string, ref?: string, userToken?: string) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    const treeSha = ref || repo.defaultBranch || 'main';
    try {
      const response = await octokit.git.getTree({
        owner: repo.owner,
        repo: repo.name,
        tree_sha: treeSha,
        recursive: 'true',
      });
      return response.data.tree || [];
    } catch (err: any) {
      this.logger.warn(`Octokit getTree failed for ${repo.fullName}: ${err.message}, trying public tree-list fallback`);
      try {
        let resolvedSha = treeSha;
        if (!/^[0-9a-f]{40}$/i.test(treeSha)) {
          const { stdout } = await execFileAsync(
            'git',
            ['ls-remote', `https://github.com/${repo.owner}/${repo.name}.git`, `refs/heads/${treeSha}`],
            { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 10000 },
          );
          const firstSha = stdout.trim().split(/\s+/)[0];
          if (firstSha && /^[0-9a-f]{40}$/i.test(firstSha)) {
            resolvedSha = firstSha;
          }
        }

        const res = await fetch(
          `https://github.com/${repo.owner}/${repo.name}/tree-list/${encodeURIComponent(resolvedSha)}`,
          { headers: { Accept: 'application/json', 'User-Agent': 'WEday-Collaborative-Workspace' } },
        );
        if (res.ok) {
          const data: any = await res.json();
          const paths: string[] = Array.isArray(data.paths) ? data.paths : [];
          const treeNodes: Array<{ path: string; type: 'blob' | 'tree' }> = [];
          const dirs = new Set<string>();

          for (const filePath of paths) {
            const parts = filePath.split('/');
            for (let i = 1; i < parts.length; i++) {
              const dirPath = parts.slice(0, i).join('/');
              if (!dirs.has(dirPath)) {
                dirs.add(dirPath);
                treeNodes.push({ path: dirPath, type: 'tree' });
              }
            }
            treeNodes.push({ path: filePath, type: 'blob' });
          }
          return treeNodes;
        }
      } catch (fallbackErr: any) {
        this.logger.warn(`Public tree-list fallback failed for ${repo.fullName}: ${fallbackErr.message}`);
      }
      return [];
    }
  }

  /**
   * Get file content (raw).
   */
  async getFileContent(bandId: string, filePath: string, ref?: string, userToken?: string): Promise<string> {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    const cleanPath = filePath.replace(/^\/+/, '');
    const branchRef = ref || repo.defaultBranch || 'main';
    try {
      const response = await octokit.repos.getContent({
        owner: repo.owner,
        repo: repo.name,
        path: cleanPath,
        ref: branchRef,
      });

      const data = response.data as { type: string; content?: string; encoding?: string };
      if (data.type !== 'file' || !data.content) {
        throw new BadRequestException('Not a file');
      }

      return Buffer.from(data.content, (data.encoding as BufferEncoding) || 'base64').toString('utf-8');
    } catch (err: any) {
      if (err instanceof BadRequestException) throw err;
      const rawUrl = `https://raw.githubusercontent.com/${repo.owner}/${repo.name}/${encodeURIComponent(branchRef)}/${cleanPath}`;
      const rawRes = await fetch(rawUrl, { headers: { 'User-Agent': 'WEday-Collaborative-Workspace' } });
      if (!rawRes.ok) {
        throw new NotFoundException(`Could not load file ${cleanPath}: ${err.message}`);
      }
      return rawRes.text();
    }
  }

  /**
   * List branches for the connected repository.
   */
  async getBranches(bandId: string, userToken?: string) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    let branches: Array<{ name: string; commit: { sha: string } }> = [];

    try {
      const response = await octokit.repos.listBranches({
        owner: repo.owner,
        repo: repo.name,
        per_page: 100,
      });
      branches = response.data;
    } catch (err: any) {
      this.logger.warn(`Octokit listBranches failed for ${repo.fullName}, using git ls-remote fallback: ${err.message}`);
      const { stdout } = await execFileAsync(
        'git',
        ['ls-remote', '--heads', `https://github.com/${repo.owner}/${repo.name}.git`],
        { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 10000 },
      );
      branches = stdout
        .trim()
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          const [sha, fullRef] = line.split(/\s+/);
          return {
            name: (fullRef || '').replace('refs/heads/', ''),
            commit: { sha },
          };
        })
        .filter((b) => b.name && b.commit.sha);
    }

    // Sync to our DB
    await this.prisma.$transaction(
      branches.map((branch) =>
        this.prisma.gitBranch.upsert({
          where: { repoId_name: { repoId: repo.id, name: branch.name } },
          create: {
            repoId: repo.id,
            name: branch.name,
            sha: branch.commit.sha,
            isDefault: branch.name === repo.defaultBranch,
          },
          update: {
            sha: branch.commit.sha,
          },
        }),
      ),
    );

    return branches;
  }

  /**
   * List commits for a branch.
   */
  async getCommits(bandId: string, branch?: string, limit = 30, userToken?: string) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    const targetBranch = branch || repo.defaultBranch || 'main';

    try {
      const response = await octokit.repos.listCommits({
        owner: repo.owner,
        repo: repo.name,
        sha: targetBranch,
        per_page: limit,
      });

      return response.data.map((commit) => ({
        sha: commit.sha,
        message: commit.commit.message,
        authorName: commit.commit.author?.name || 'Unknown',
        authorEmail: commit.commit.author?.email || '',
        committedAt: commit.commit.author?.date || new Date().toISOString(),
        htmlUrl: commit.html_url,
      }));
    } catch (err: any) {
      this.logger.warn(`Octokit listCommits failed for ${repo.fullName}, using Atom feed fallback: ${err.message}`);
      const atomUrl = `https://github.com/${repo.owner}/${repo.name}/commits/${encodeURIComponent(targetBranch)}.atom`;
      const res = await fetch(atomUrl, { headers: { 'User-Agent': 'WEday-Collaborative-Workspace' } });
      if (!res.ok) return [];
      const xml = await res.text();
      const entries = xml.split('<entry>').slice(1, limit + 1);
      return entries.map((entry) => {
        const shaMatch = entry.match(/Commit\/([0-9a-f]{7,40})/i);
        const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/i);
        const authorMatch = entry.match(/<name>([\s\S]*?)<\/name>/i);
        const dateMatch = entry.match(/<updated>([\s\S]*?)<\/updated>/i);
        const linkMatch = entry.match(/<link[^>]*href="([^"]+)"/i);
        const sha = shaMatch ? shaMatch[1] : '';
        return {
          sha,
          message: titleMatch ? decodeHtmlEntities(titleMatch[1]) : 'Commit',
          authorName: authorMatch ? decodeHtmlEntities(authorMatch[1]) : 'GitHub User',
          authorEmail: '',
          committedAt: dateMatch ? dateMatch[1].trim() : new Date().toISOString(),
          htmlUrl: linkMatch ? linkMatch[1] : `https://github.com/${repo.fullName}/commit/${sha}`,
        };
      });
    }
  }

  /**
   * Get single commit details with file diffs.
   */
  async getCommitDetail(bandId: string, sha: string, userToken?: string) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    try {
      const response = await octokit.repos.getCommit({
        owner: repo.owner,
        repo: repo.name,
        ref: sha,
      });

      return {
        sha: response.data.sha,
        message: response.data.commit.message,
        authorName: response.data.commit.author?.name || 'Unknown',
        authorEmail: response.data.commit.author?.email || '',
        committedAt: response.data.commit.author?.date || new Date().toISOString(),
        stats: response.data.stats,
        files: (response.data.files || []).map((f) => ({
          filename: f.filename,
          status: f.status,
          additions: f.additions,
          deletions: f.deletions,
          patch: f.patch,
        })),
        htmlUrl: response.data.html_url,
      };
    } catch (err: any) {
      this.logger.warn(`Octokit getCommit failed for ${sha}, fetching public patch fallback: ${err.message}`);
      const patchRes = await fetch(`https://github.com/${repo.fullName}/commit/${sha}.patch`, {
        headers: { 'User-Agent': 'WEday-Collaborative-Workspace' },
      });
      if (!patchRes.ok) {
        throw new NotFoundException(`Commit ${sha} details unavailable: ${err.message}`);
      }
      const patchText = await patchRes.text();
      const fromMatch = patchText.match(/^From:\s*(.+)$/m);
      const dateMatch = patchText.match(/^Date:\s*(.+)$/m);
      const subjectMatch = patchText.match(/^Subject:\s*(?:\[PATCH\]\s*)?(.+)$/m);

      const fileSections = patchText.split(/^diff --git /m).slice(1);
      const files = fileSections.map((sec) => {
        const lines = sec.split(/\r?\n/);
        const headerMatch = lines[0]?.match(/a\/(.+?)\s+b\/(.+)/);
        const filename = headerMatch ? headerMatch[2] : 'unknown';
        const hunkIdx = lines.findIndex((l) => l.startsWith('@@'));
        const patch = hunkIdx >= 0 ? lines.slice(hunkIdx).join('\n') : '';
        const additions = patch.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).length;
        const deletions = patch.split('\n').filter((l) => l.startsWith('-') && !l.startsWith('---')).length;
        return {
          filename,
          status: sec.includes('new file mode') ? 'added' : sec.includes('deleted file mode') ? 'removed' : 'modified',
          additions,
          deletions,
          patch,
        };
      });

      return {
        sha,
        message: subjectMatch ? subjectMatch[1].trim() : `Commit ${sha.slice(0, 7)}`,
        authorName: fromMatch ? fromMatch[1].replace(/<[^>]+>/, '').trim() : 'Developer',
        authorEmail: '',
        committedAt: dateMatch ? new Date(dateMatch[1].trim()).toISOString() : new Date().toISOString(),
        stats: {
          additions: files.reduce((s, f) => s + f.additions, 0),
          deletions: files.reduce((s, f) => s + f.deletions, 0),
          total: files.reduce((s, f) => s + f.additions + f.deletions, 0),
        },
        files,
        htmlUrl: `https://github.com/${repo.fullName}/commit/${sha}`,
      };
    }
  }

  /**
   * List open Pull Requests.
   */
  async getPullRequests(bandId: string, state: 'open' | 'closed' | 'all' = 'open', userToken?: string) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    try {
      const response = await octokit.pulls.list({
        owner: repo.owner,
        repo: repo.name,
        state,
        per_page: 50,
      });

      return response.data;
    } catch (err: any) {
      this.logger.warn(`Octokit pulls.list failed for ${repo.fullName}: ${err.message}`);
      return [];
    }
  }

  /**
   * Get single pull request details with file diffs.
   */
  async getPullRequestDetail(bandId: string, prNumber: number, userToken?: string) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    const [prRes, filesRes] = await Promise.all([
      octokit.pulls.get({
        owner: repo.owner,
        repo: repo.name,
        pull_number: prNumber,
      }),
      octokit.pulls
        .listFiles({
          owner: repo.owner,
          repo: repo.name,
          pull_number: prNumber,
        })
        .catch(() => ({ data: [] })),
    ]);

    return {
      id: prRes.data.id,
      number: prRes.data.number,
      title: prRes.data.title,
      body: prRes.data.body || '',
      state: prRes.data.state,
      merged: (prRes.data as any).merged || false,
      user: prRes.data.user?.login || 'Anonymous',
      head: prRes.data.head?.ref,
      base: prRes.data.base?.ref,
      createdAt: prRes.data.created_at,
      updatedAt: prRes.data.updated_at,
      additions: (prRes.data as any).additions || 0,
      deletions: (prRes.data as any).deletions || 0,
      changedFilesCount: (prRes.data as any).changed_files || filesRes.data.length,
      files: (filesRes.data || []).map((f) => ({
        filename: f.filename,
        status: f.status,
        additions: f.additions,
        deletions: f.deletions,
        patch: f.patch,
      })),
      htmlUrl: prRes.data.html_url,
    };
  }

  /**
   * Create a new Pull Request.
   */
  async createPullRequest(
    bandId: string,
    title: string,
    body: string,
    head: string,
    base: string,
    userToken?: string,
  ) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    const response = await octokit.pulls.create({
      owner: repo.owner,
      repo: repo.name,
      title,
      body,
      head,
      base,
    });

    // Store PR in our DB
    await this.prisma.pullRequest.upsert({
      where: { repoId_githubPrId: { repoId: repo.id, githubPrId: response.data.id } },
      create: {
        repoId: repo.id,
        githubPrId: response.data.id,
        githubPrNumber: response.data.number,
        title: response.data.title,
        body: response.data.body || '',
        state: 'OPEN',
        headBranch: response.data.head.ref,
        baseBranch: response.data.base.ref,
        headSha: response.data.head.sha,
        isDraft: response.data.draft || false,
        htmlUrl: response.data.html_url,
        githubCreatedAt: new Date(response.data.created_at),
      },
      update: {},
    });

    return response.data;
  }

  /**
   * List repository issues (excluding PRs) and sync to PostgreSQL.
   */
  async getIssues(bandId: string, state: 'open' | 'closed' | 'all' = 'open', userToken?: string) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);

    try {
      const response = await octokit.issues.listForRepo({
        owner: repo.owner,
        repo: repo.name,
        state,
        per_page: 50,
      });

      const issuesOnly = response.data.filter((item: any) => !item.pull_request);
      for (const issue of issuesOnly) {
        await this.prisma.gitIssue.upsert({
          where: { repoId_number: { repoId: repo.id, number: issue.number } },
          create: {
            bandId,
            repoId: repo.id,
            githubIssueId: issue.id,
            number: issue.number,
            title: issue.title,
            body: issue.body || '',
            state: issue.state,
            labels: (issue.labels || []).map((l: any) => (typeof l === 'string' ? l : l.name || '')).filter(Boolean),
            authorLogin: issue.user?.login || null,
            assigneeLogin: issue.assignee?.login || null,
            htmlUrl: issue.html_url,
          },
          update: {
            title: issue.title,
            body: issue.body || '',
            state: issue.state,
            labels: (issue.labels || []).map((l: any) => (typeof l === 'string' ? l : l.name || '')).filter(Boolean),
            assigneeLogin: issue.assignee?.login || null,
          },
        });
      }

      return issuesOnly.map((i: any) => ({
        id: i.id,
        number: i.number,
        title: i.title,
        body: i.body || '',
        state: i.state,
        labels: (i.labels || []).map((l: any) => (typeof l === 'string' ? l : l.name || '')).filter(Boolean),
        author: i.user?.login || 'unknown',
        assignee: i.assignee?.login || null,
        htmlUrl: i.html_url,
        createdAt: i.created_at,
        updatedAt: i.updated_at,
      }));
    } catch (err: any) {
      this.logger.warn(`Octokit issues.listForRepo failed for ${repo.fullName}, checking synced DB / public fallback: ${err.message}`);
      const stored = await this.prisma.gitIssue.findMany({
        where: { repoId: repo.id, ...(state === 'all' ? {} : { state }) },
        orderBy: { number: 'desc' },
      });
      return stored.map((i) => ({
        id: i.githubIssueId,
        number: i.number,
        title: i.title,
        body: i.body || '',
        state: i.state,
        labels: i.labels,
        author: i.authorLogin || 'unknown',
        assignee: i.assigneeLogin,
        htmlUrl: i.htmlUrl,
        createdAt: i.createdAt,
        updatedAt: i.updatedAt,
      }));
    }
  }

  /**
   * List GitHub Actions workflow runs for CI/test monitoring.
   */
  async getWorkflowRuns(bandId: string, userToken?: string) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    try {
      const response = await octokit.actions.listWorkflowRunsForRepo({
        owner: repo.owner,
        repo: repo.name,
        per_page: 25,
      });
      return (response.data.workflow_runs || []).map((run) => ({
        id: run.id,
        name: run.name || 'CI Workflow',
        branch: run.head_branch || repo.defaultBranch,
        commitSha: run.head_sha,
        status: run.status,
        conclusion: run.conclusion,
        htmlUrl: run.html_url,
        createdAt: run.created_at,
        updatedAt: run.updated_at,
      }));
    } catch (err: any) {
      this.logger.warn(`Octokit listWorkflowRunsForRepo unavailable for ${repo.fullName}: ${err.message}`);
      return [];
    }
  }

  /**
   * Track contributors and commit activity for the connected repository.
   */
  async getContributors(bandId: string, userToken?: string) {
    const repo = await this.getRepoBand(bandId);
    const octokit = await this.getRepoOctokit(repo, userToken);
    try {
      const response = await octokit.repos.listContributors({
        owner: repo.owner,
        repo: repo.name,
        per_page: 30,
      });
      return (response.data || []).map((c: any) => ({
        login: c.login || 'contributor',
        avatarUrl: c.avatar_url || null,
        contributions: c.contributions || 0,
        htmlUrl: c.html_url || null,
      }));
    } catch (err: any) {
      this.logger.warn(`Octokit listContributors unavailable for ${repo.fullName}, deriving from commits: ${err.message}`);
      const commits = await this.getCommits(bandId, repo.defaultBranch, 30, userToken).catch(() => []);
      const counts = new Map<string, number>();
      for (const c of commits) {
        const name = c.authorName || 'Developer';
        counts.set(name, (counts.get(name) || 0) + 1);
      }
      return Array.from(counts.entries()).map(([login, contributions]) => ({
        login,
        avatarUrl: null,
        contributions,
        htmlUrl: null,
      }));
    }
  }

  /**
   * Get the connected repository for a Band.
   */
  async getRepoBand(bandId: string) {
    const repo = await this.prisma.gitRepository.findUnique({ where: { bandId } });
    if (!repo) {
      throw new NotFoundException('No GitHub repository connected to this Band');
    }
    return repo;
  }
}

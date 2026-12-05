export type GitHubRefType = 'branch' | 'tag'

export function parseGitHubUrl(githubUrl: string): { owner: string; repo: string } {
	const cleanUrl = githubUrl.replace(/\/$/, '').replace(/\.git$/, '')
	const parts = cleanUrl.split('/')

	if (parts.length < 5 || parts[2] !== 'github.com') {
		throw new Error('Invalid GitHub URL format. Expected: https://github.com/owner/repo')
	}

	return { owner: parts[3] as string, repo: parts[4] as string }
}

export function createDownloadableGitHubUrl(
	githubUrl: string,
	ref: string = 'main',
	refType: GitHubRefType = 'branch',
): string {
	const { owner, repo } = parseGitHubUrl(githubUrl)
	const refPath = refType === 'branch' ? 'heads' : 'tags'
	return `https://github.com/${owner}/${repo}/archive/refs/${refPath}/${ref}.zip`
}

export function getVersionUrl(options: { githubUrl: string; path: string; ref?: string }): string {
	const { githubUrl, path, ref = 'main' } = options
	const { owner, repo } = parseGitHubUrl(githubUrl)
	return `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${path}`
}

export function githubOTA({
	githubUrl,
	otaVersionPath = 'ota.version',
	ref = 'main',
}: {
	githubUrl: string
	otaVersionPath?: string
	ref?: string
}): { downloadUrl: string; versionUrl: string } {
	return {
		downloadUrl: createDownloadableGitHubUrl(githubUrl, ref, 'branch'),
		versionUrl: getVersionUrl({ githubUrl, path: otaVersionPath, ref }),
	}
}

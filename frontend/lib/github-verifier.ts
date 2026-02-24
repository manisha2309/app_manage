/**
 * GitHub Repository Authenticity Verifier
 * 
 * Checks GitHub repositories mentioned in resumes for authenticity signals:
 * - Forked repositories (red flag)
 * - Low commit count (< 10 commits = likely tutorial)
 * - Recent creation vs resume dates
 * - Contributor analysis
 */

interface GitHubRepo {
  owner: string;
  repo: string;
  url: string;
}

interface GitHubRepoData {
  name: string;
  full_name: string;
  description: string | null;
  fork: boolean;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  size: number;
  stargazers_count: number;
  watchers_count: number;
  language: string | null;
  forks_count: number;
  open_issues_count: number;
  default_branch: string;
}

interface GitHubCommitData {
  sha: string;
  commit: {
    author: {
      name: string;
      email: string;
      date: string;
    };
    message: string;
  };
  author: {
    login: string;
    id: number;
  } | null;
}

interface VerificationResult {
  url: string;
  repoName: string;
  owner: string;
  isForked: boolean;
  commitCount: number;
  createdDate: string;
  lastUpdated: string;
  language: string;
  stars: number;
  authenticityScore: number; // 0-100 (lower = more suspicious)
  redFlags: string[];
  greenFlags: string[];
  verdict: 'AUTHENTIC' | 'SUSPICIOUS' | 'LIKELY_TUTORIAL' | 'FORKED' | 'ERROR';
}

/**
 * Extract GitHub URLs and usernames from resume text
 */
export function extractGitHubUrls(resumeText: string): GitHubRepo[] {
  const repos: GitHubRepo[] = [];
  
  console.log('🔍 Starting GitHub URL extraction...');
  console.log('📄 Resume text length:', resumeText.length, 'characters');
  console.log('📄 First 500 chars:', resumeText.substring(0, 500));
  
  // Regex patterns for GitHub URLs
  const patterns = [
    /github\.com\/([a-zA-Z0-9-]+)\/([a-zA-Z0-9._-]+)/gi,
    /github\.com\/([a-zA-Z0-9-]+)\/([a-zA-Z0-9._-]+)\.git/gi,
  ];
  
  // Also try to extract GitHub username from common resume header formats
  // Examples: "§ username", "GitHub: username", "@username", "github.com/username"
  const usernamePatterns = [
    /§\s*([a-zA-Z0-9-]+)/g,  // § username format
    /@\s*([a-zA-Z0-9-]+)/g,  // @ username format  
    /github\s*[:\/]\s*([a-zA-Z0-9-]+)(?:\s|$|,|\|)/gi,  // GitHub: username or GitHub/username
    /\bgithub\.com\/([a-zA-Z0-9-]+)(?:\s|$|,|\||§)/gi,  // github.com/username (not followed by /)
  ];
  
  console.log('🔍 Searching for GitHub username in resume...');
  
  let detectedUsername: string | null = null;
  for (const pattern of usernamePatterns) {
    const matches = resumeText.matchAll(pattern);
    for (const match of matches) {
      if (match && match[1] && match[1].length > 2) {
        // Skip common false positives
        const username = match[1];
        if (!['com', 'github', 'http', 'https', 'www'].includes(username.toLowerCase())) {
          detectedUsername = username;
          console.log('✅ Detected GitHub username:', detectedUsername, 'using pattern:', pattern.source);
          break;
        }
      }
    }
    if (detectedUsername) break;
  }

  patterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(resumeText)) !== null) {
      const owner = match[1];
      const repo = match[2].replace('.git', '');
      
      // Skip common non-repo paths
      if (['gist', 'topics', 'explore', 'marketplace', 'sponsors'].includes(owner.toLowerCase())) {
        continue;
      }

      const url = `https://github.com/${owner}/${repo}`;
      
      // Avoid duplicates
      if (!repos.some(r => r.url === url)) {
        repos.push({ owner, repo, url });
      }
    }
  });

  console.log('📦 Explicit GitHub URLs found:', repos.length);
  if (repos.length > 0) {
    console.log('   URLs:', repos.map(r => r.url));
  }

  // If we detected a username but no explicit URLs, try to infer repo names from project names in resume
  if (detectedUsername && repos.length === 0) {
    console.log(`💡 No explicit GitHub URLs found, attempting to infer repos for user: ${detectedUsername}`);
    
    // Find PROJECTS section (handle PDF extraction quirks with spaces: "P ROJECTS", "PROJECTS", "P R O J E C T S")
    const projectsSectionMatch = resumeText.match(/P\s*R\s*O\s*J\s*E\s*C\s*T\s*S\s*\n([\s\S]*?)(?=\n(?:A\s*C\s*H\s*I\s*E\s*V\s*E\s*M\s*E\s*N\s*T\s*S|C\s*E\s*R\s*T\s*I\s*F\s*I\s*C\s*A\s*T\s*I\s*O\s*N\s*S|E\s*D\s*U\s*C\s*A\s*T\s*I\s*O\s*N|E\s*X\s*P\s*E\s*R\s*I\s*E\s*N\s*C\s*E|S\s*K\s*I\s*L\s*L\s*S|A\s*W\s*A\s*R\s*D\s*S|$))/i);
    
    if (!projectsSectionMatch) {
      console.log('❌ Could not find PROJECTS section in resume (tried with/without spaces)');
      console.log('📄 Resume sections found:', resumeText.match(/[A-Z\s]{8,20}\n/g)?.slice(0, 10));
      return repos;
    }
    
    const projectsSection = projectsSectionMatch[1];
    console.log('📋 Found PROJECTS section');
    console.log('📄 Section preview:', projectsSection.substring(0, 300));
    
    // Split section by double newlines to get individual projects
    const projectBlocks = projectsSection.split(/\n\s*\n/);
    
    const potentialProjectNames: string[] = [];
    
    for (const block of projectBlocks) {
      // Look for lines starting with bullet or project title pattern
      const lines = block.split('\n');
      
      for (const line of lines) {
        // Match bullet points: • ProjectName or • ProjectName: Description
        const bulletMatch = line.match(/^\s*[•\-*]\s*([^:\n]{3,60})(?:\s*:|$)/);
        if (bulletMatch) {
          const projectName = bulletMatch[1].trim();
          // Filter out lines that look like descriptions (start with lowercase, contain "Tools:", etc.)
          if (projectName && 
              projectName[0] === projectName[0].toUpperCase() && 
              !projectName.toLowerCase().startsWith('tools') &&
              !potentialProjectNames.includes(projectName)) {
            console.log('   Found project:', projectName);
            potentialProjectNames.push(projectName);
          }
        }
      }
    }
    
    console.log(`📝 Extracted ${potentialProjectNames.length} project names`);
    
    // Convert project names to likely repo names
    const repoNames: string[] = [];
    potentialProjectNames.forEach(projectName => {
      // Convert project name to likely repo name (lowercase, hyphens)
      const repoName = projectName
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')  // Remove special chars except spaces and hyphens
        .replace(/\s+/g, '-')          // Spaces to hyphens
        .replace(/-+/g, '-')           // Multiple hyphens to single
        .replace(/^-|-$/g, '')         // Trim hyphens
        .substring(0, 100);            // Max 100 chars for repo name
      
      if (repoName && repoName.length > 2 && !repoNames.includes(repoName)) {
        repoNames.push(repoName);
        console.log(`   "${projectName}" → "${repoName}"`);
      }
    });
    
    // Add up to 5 inferred repos
    repoNames.slice(0, 5).forEach(repoName => {
      const url = `https://github.com/${detectedUsername}/${repoName}`;
      repos.push({ 
        owner: detectedUsername, 
        repo: repoName, 
        url,
      });
    });
    
    if (repos.length > 0) {
      console.log(`✨ Inferred ${repos.length} potential repos from project names`);
      console.log('   Will attempt to verify:', repos.map(r => r.url));
    } else {
      console.log('❌ Could not infer any repo names from projects');
    }
  } else if (!detectedUsername) {
    console.log('❌ No GitHub username detected in resume');
  }

  console.log(`🎯 Total repos to verify: ${repos.length}`);
  return repos;
}

/**
 * Fetch repository data from GitHub API
 * Note: GitHub API has rate limits (60/hour unauthenticated, 5000/hour authenticated)
 */
async function fetchRepoData(owner: string, repo: string, token?: string): Promise<GitHubRepoData | null> {
  try {
    const headers: HeadersInit = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'Applicant-System-Verifier',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers,
    });

    if (!response.ok) {
      console.error(`GitHub API error for ${owner}/${repo}: ${response.status}`);
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error(`Failed to fetch repo data for ${owner}/${repo}:`, error);
    return null;
  }
}

/**
 * Fetch commit count for repository
 */
async function fetchCommitCount(owner: string, repo: string, token?: string): Promise<number> {
  try {
    const headers: HeadersInit = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'Applicant-System-Verifier',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Get commits from the default branch, limited to 100 (if more, we know it's substantial)
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/commits?per_page=100`,
      { headers }
    );

    if (!response.ok) {
      return 0;
    }

    const commits: GitHubCommitData[] = await response.json();
    
    // Check Link header for pagination to see if there are more commits
    const linkHeader = response.headers.get('Link');
    if (linkHeader && linkHeader.includes('rel="next"')) {
      // More than 100 commits exist - this is good!
      return 100; // Return 100+ as indicator of substantial work
    }

    return commits.length;
  } catch (error) {
    console.error(`Failed to fetch commits for ${owner}/${repo}:`, error);
    return 0;
  }
}

/**
 * Analyze repository authenticity
 */
function analyzeAuthenticity(
  repoData: GitHubRepoData,
  commitCount: number,
  resumeDate?: Date
): {
  authenticityScore: number;
  redFlags: string[];
  greenFlags: string[];
  verdict: 'AUTHENTIC' | 'SUSPICIOUS' | 'LIKELY_TUTORIAL' | 'FORKED';
} {
  let authenticityScore = 100;
  const redFlags: string[] = [];
  const greenFlags: string[] = [];

  // 1. Check if forked
  if (repoData.fork) {
    authenticityScore -= 40;
    redFlags.push('🔴 Repository is forked (not original work)');
  } else {
    authenticityScore += 0; // neutral
    greenFlags.push('✅ Original repository (not forked)');
  }

  // 2. Check commit count
  if (commitCount === 0) {
    authenticityScore -= 30;
    redFlags.push('🔴 Zero commits detected');
  } else if (commitCount < 5) {
    authenticityScore -= 25;
    redFlags.push(`🔴 Very low commit count (${commitCount}) - likely tutorial copy`);
  } else if (commitCount < 10) {
    authenticityScore -= 15;
    redFlags.push(`🟡 Low commit count (${commitCount}) - minimal development`);
  } else if (commitCount >= 50) {
    authenticityScore += 10;
    greenFlags.push(`✅ Substantial commit history (${commitCount}+ commits)`);
  } else if (commitCount >= 20) {
    greenFlags.push(`✅ Good commit count (${commitCount} commits)`);
  }

  // 3. Check creation date vs resume date
  const createdAt = new Date(repoData.created_at);
  if (resumeDate && createdAt > resumeDate) {
    authenticityScore -= 20;
    redFlags.push('🔴 Repository created AFTER resume date (suspicious)');
  }

  // 4. Check last update (stale projects)
  const lastUpdated = new Date(repoData.pushed_at);
  const daysSinceUpdate = (Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24);
  
  if (daysSinceUpdate > 730) { // 2 years
    authenticityScore -= 10;
    redFlags.push(`🟡 Not maintained (last update: ${Math.floor(daysSinceUpdate / 365)} years ago)`);
  } else if (daysSinceUpdate < 30) {
    greenFlags.push('✅ Recently active');
  }

  // 5. Check repository size
  if (repoData.size < 100) { // < 100KB
    authenticityScore -= 15;
    redFlags.push('🟡 Very small repository size (minimal code)');
  }

  // 6. Check stars/watchers (engagement indicators)
  if (repoData.stargazers_count === 0 && repoData.watchers_count === 0) {
    authenticityScore -= 5;
    redFlags.push('🟡 No stars or watchers (no community engagement)');
  } else if (repoData.stargazers_count >= 10) {
    authenticityScore += 5;
    greenFlags.push(`✅ ${repoData.stargazers_count} stars (community validation)`);
  }

  // 7. Check language
  if (repoData.language) {
    greenFlags.push(`✅ Primary language: ${repoData.language}`);
  }

  // Determine verdict
  let verdict: 'AUTHENTIC' | 'SUSPICIOUS' | 'LIKELY_TUTORIAL' | 'FORKED';
  
  if (repoData.fork) {
    verdict = 'FORKED';
  } else if (authenticityScore >= 70) {
    verdict = 'AUTHENTIC';
  } else if (authenticityScore >= 50 || commitCount < 10) {
    verdict = 'LIKELY_TUTORIAL';
  } else {
    verdict = 'SUSPICIOUS';
  }

  return { authenticityScore, redFlags, greenFlags, verdict };
}

/**
 * Verify a single GitHub repository
 */
export async function verifyGitHubRepo(
  owner: string,
  repo: string,
  resumeDate?: Date,
  githubToken?: string
): Promise<VerificationResult> {
  console.log(`🔍 Verifying GitHub repo: ${owner}/${repo}`);

  // Fetch repository data
  const repoData = await fetchRepoData(owner, repo, githubToken);
  
  if (!repoData) {
    return {
      url: `https://github.com/${owner}/${repo}`,
      repoName: repo,
      owner,
      isForked: false,
      commitCount: 0,
      createdDate: '',
      lastUpdated: '',
      language: '',
      stars: 0,
      authenticityScore: 0,
      redFlags: ['❌ Failed to fetch repository data (repo may not exist or is private)'],
      greenFlags: [],
      verdict: 'ERROR',
    };
  }

  // Fetch commit count
  const commitCount = await fetchCommitCount(owner, repo, githubToken);

  // Analyze authenticity
  const analysis = analyzeAuthenticity(repoData, commitCount, resumeDate);

  return {
    url: `https://github.com/${owner}/${repo}`,
    repoName: repoData.name,
    owner,
    isForked: repoData.fork,
    commitCount,
    createdDate: new Date(repoData.created_at).toLocaleDateString(),
    lastUpdated: new Date(repoData.pushed_at).toLocaleDateString(),
    language: repoData.language || 'Unknown',
    stars: repoData.stargazers_count,
    authenticityScore: analysis.authenticityScore,
    redFlags: analysis.redFlags,
    greenFlags: analysis.greenFlags,
    verdict: analysis.verdict,
  };
}

/**
 * Verify all GitHub repos in a resume
 */
export async function verifyResumeGitHubRepos(
  resumeText: string,
  githubToken?: string
): Promise<VerificationResult[]> {
  console.log('🔍 ═══════════════════════════════════════════════════');
  console.log('🔍 GITHUB VERIFICATION STARTING');
  console.log('🔍 ═══════════════════════════════════════════════════');
  
  const repos = extractGitHubUrls(resumeText);
  
  if (repos.length === 0) {
    console.log('📭 No GitHub URLs or usernames found in resume');
    console.log('🔍 ═══════════════════════════════════════════════════');
    return [];
  }

  console.log(`\n📦 Found ${repos.length} GitHub repositories to verify:`);
  repos.forEach((r, i) => console.log(`   ${i + 1}. ${r.url}`));
  console.log(`\n🔑 Using GitHub token: ${githubToken ? 'YES (5000 req/hr)' : 'NO (60 req/hr)'}`);
  console.log('');

  // Verify each repo (with rate limiting consideration)
  const results: VerificationResult[] = [];
  
  for (let i = 0; i < repos.length; i++) {
    const repo = repos[i];
    console.log(`\n[${i + 1}/${repos.length}] Checking: ${repo.owner}/${repo.repo}...`);
    
    const result = await verifyGitHubRepo(repo.owner, repo.repo, undefined, githubToken);
    
    // Only include non-ERROR results (actual repos that exist)
    if (result.verdict !== 'ERROR') {
      results.push(result);
      console.log(`   ✅ Found! Verdict: ${result.verdict}, Score: ${result.authenticityScore}/100`);
    } else {
      console.log(`   ❌ Repository not found or inaccessible (404 or API error)`);
    }
    
    // Add delay to respect rate limits (if not using token)
    if (!githubToken && i < repos.length - 1) {
      console.log('   ⏳ Waiting 1s for rate limit...');
      await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second delay
    }
  }

  console.log('\n🔍 ═══════════════════════════════════════════════════');
  console.log(`🔍 GITHUB VERIFICATION COMPLETE`);
  console.log(`🔍 Results: ${results.length} valid repos found`);
  if (results.length > 0) {
    const authentic = results.filter(r => r.verdict === 'AUTHENTIC').length;
    const suspicious = results.filter(r => r.verdict !== 'AUTHENTIC').length;
    console.log(`   ✅ Authentic: ${authentic}`);
    console.log(`   ⚠️ Flagged: ${suspicious}`);
  }
  console.log('🔍 ═══════════════════════════════════════════════════\n');

  return results;
}

/**
 * Build GitHub verification context for RAG system
 */
export function buildGitHubContext(results: VerificationResult[]): string {
  if (results.length === 0) {
    return '';
  }

  const suspiciousRepos = results.filter(r => 
    r.verdict === 'FORKED' || r.verdict === 'LIKELY_TUTORIAL' || r.verdict === 'SUSPICIOUS'
  );

  let context = '\n\n**🔍 GITHUB REPOSITORY VERIFICATION RESULTS:**\n\n';
  
  if (suspiciousRepos.length > 0) {
    context += `⚠️ **${suspiciousRepos.length} of ${results.length} repositories flagged as suspicious**\n\n`;
  } else {
    context += `✅ All ${results.length} repositories appear authentic\n\n`;
  }

  results.forEach((result, index) => {
    context += `**Repository ${index + 1}: ${result.repoName}**\n`;
    context += `- URL: ${result.url}\n`;
    context += `- Verdict: **${result.verdict}** (Authenticity Score: ${result.authenticityScore}/100)\n`;
    context += `- Commits: ${result.commitCount}\n`;
    context += `- Language: ${result.language}\n`;
    context += `- Created: ${result.createdDate}\n`;
    
    if (result.redFlags.length > 0) {
      context += `- **Red Flags:**\n${result.redFlags.map(f => `  ${f}`).join('\n')}\n`;
    }
    
    if (result.greenFlags.length > 0) {
      context += `- **Green Flags:**\n${result.greenFlags.map(f => `  ${f}`).join('\n')}\n`;
    }
    
    context += '\n';
  });

  return context;
}

/**
 * Calculate overall GitHub risk score (0-100, higher = more risk)
 */
export function calculateGitHubRiskScore(results: VerificationResult[]): number {
  if (results.length === 0) return 0;

  let totalRisk = 0;
  const weights = {
    FORKED: 40,
    LIKELY_TUTORIAL: 30,
    SUSPICIOUS: 25,
    AUTHENTIC: 0,
    ERROR: 10,
  };

  results.forEach(result => {
    totalRisk += weights[result.verdict] || 0;
    
    // Additional risk for very low commits
    if (result.commitCount < 5 && result.commitCount > 0) {
      totalRisk += 10;
    }
  });

  // Average risk across all repos
  const averageRisk = totalRisk / results.length;
  
  // Cap at 100
  return Math.min(100, Math.round(averageRisk));
}

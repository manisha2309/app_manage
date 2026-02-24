# GitHub Repository Verification System

## 🎯 Overview

The GitHub verification system automatically extracts GitHub repository URLs from resumes and verifies their authenticity to detect:
- **Forked repositories** (candidate didn't build it)
- **Low commit counts** (< 10 commits = likely tutorial copy)
- **Suspicious timelines** (repo created after resume date)
- **Minimal development** (small repo size, no community engagement)

## ✅ Features

### Automatic Detection
- Extracts all `github.com/owner/repo` URLs from resume text
- Handles various formats: `https://`, `www.`, `.git` extensions
- Filters out non-repo paths (gist, topics, explore, etc.)

### Repository Analysis
For each GitHub repo, the system checks:
- ✅ **Fork Status**: Is it original work or copied from someone else?
- ✅ **Commit Count**: How many commits? (0-5 = red flag, 20+ = good)
- ✅ **Creation Date**: When was it created? (after resume date = suspicious)
- ✅ **Last Update**: Is it maintained? (2+ years stale = concern)
- ✅ **Repository Size**: < 100KB = minimal code
- ✅ **Stars/Watchers**: Community engagement indicators
- ✅ **Primary Language**: Verify tech stack matches resume claims

### Authenticity Scoring
Each repository gets an authenticity score (0-100):
- **70-100**: AUTHENTIC (original work, good commit history)
- **50-69**: SUSPICIOUS (some red flags)
- **0-49**: LIKELY_TUTORIAL or FORKED (major concerns)

### Red Flags Detected
- 🔴 Repository is forked (not original work)
- 🔴 Zero or very low commit count
- 🔴 Repository created AFTER resume date
- 🟡 Not maintained (2+ years since update)
- 🟡 Very small repository size
- 🟡 No community engagement

## 🚀 How It Works

### 1. Automatic Integration
The system runs automatically when analyzing a candidate's resume:

```typescript
// In candidates/page.tsx (already integrated)
const githubResults = await verifyResumeGitHubRepos(resumeText);
const githubRiskScore = calculateGitHubRiskScore(githubResults);
const githubContext = buildGitHubContext(githubResults);

// Results are appended to RAG context and sent to LLM
ragContext += githubContext;
```

### 2. LLM Analysis
The LLM receives formatted GitHub verification results:

```
🔍 GITHUB REPOSITORY VERIFICATION RESULTS:

⚠️ 2 of 3 repositories flagged as suspicious

**Repository 1: weather-app**
- URL: https://github.com/johndoe/weather-app
- Verdict: **FORKED** (Authenticity Score: 30/100)
- Commits: 3
- Language: JavaScript
- Created: 01/15/2026
- **Red Flags:**
  🔴 Repository is forked (not original work)
  🔴 Very low commit count (3) - likely tutorial copy
  🟡 Very small repository size (minimal code)
```

### 3. Scoring Impact
- GitHub results boost the overall RAG risk score
- LLM is instructed to factor GitHub authenticity into candidate score
- Forked repos and low commits = strong evidence of tutorial copying

## ⚙️ Configuration

### GitHub API Rate Limits

**Without Authentication:**
- 60 requests per hour
- Sufficient for small-scale use (1-2 candidates/hour)

**With Personal Access Token:**
- 5,000 requests per hour
- Recommended for production use

### Adding a GitHub Token (Optional)

To increase rate limits, add a GitHub Personal Access Token:

1. **Generate token at**: https://github.com/settings/tokens
   - Select: `public_repo` scope (read-only access to public repos)
   - No write permissions needed

2. **Add to environment variables**:
   ```bash
   # .env.local
   NEXT_PUBLIC_GITHUB_TOKEN=ghp_your_token_here
   ```

3. **Update the code** (in `candidates/page.tsx`):
   ```typescript
   const githubToken = process.env.NEXT_PUBLIC_GITHUB_TOKEN;
   const githubResults = await verifyResumeGitHubRepos(resumeText, githubToken);
   ```

### Rate Limit Handling

The system automatically:
- Adds 1-second delays between requests (without token)
- Logs warnings if rate limit is hit
- Gracefully continues if GitHub API fails

## 📊 Example Output

### Case 1: Authentic Project
```
**Repository: full-stack-ecommerce**
- Verdict: **AUTHENTIC** (Authenticity Score: 85/100)
- Commits: 47
- Language: TypeScript
- **Green Flags:**
  ✅ Original repository (not forked)
  ✅ Substantial commit history (47 commits)
  ✅ 12 stars (community validation)
  ✅ Primary language: TypeScript
```

### Case 2: Forked Tutorial
```
**Repository: todo-app-react**
- Verdict: **FORKED** (Authenticity Score: 20/100)
- Commits: 2
- Language: JavaScript
- **Red Flags:**
  🔴 Repository is forked (not original work)
  🔴 Very low commit count (2) - likely tutorial copy
  🟡 No stars or watchers (no community engagement)
```

### Case 3: Suspicious Timeline
```
**Repository: my-portfolio**
- Verdict: **SUSPICIOUS** (Authenticity Score: 45/100)
- Commits: 8
- Created: 02/10/2026
- **Red Flags:**
  🔴 Repository created AFTER resume date (suspicious)
  🟡 Low commit count (8) - minimal development
```

## 🧪 Testing

### Test with a Sample Resume

1. Create a test resume with GitHub URLs:
   ```
   Projects:
   1. Weather App - https://github.com/testuser/weather-app
   2. E-commerce Site - https://github.com/testuser/shop-online
   ```

2. Submit through the application form

3. Check console logs:
   ```
   🔍 Running GitHub repository verification...
   🔍 Verifying GitHub repo: testuser/weather-app
   🔍 Verifying GitHub repo: testuser/shop-online
   ✅ GitHub Verification Complete: {
     reposChecked: 2,
     githubRiskScore: 45,
     suspicious: 1
   }
   ```

4. Review AI analysis output for GitHub-specific critique

## 🔧 Troubleshooting

### "Failed to fetch repository data"
- **Cause**: Repository doesn't exist, is private, or rate limit hit
- **Solution**: Check URL format, verify repo is public, or add GitHub token

### "Rate limit exceeded"
- **Cause**: Made 60+ requests in 1 hour (without token)
- **Solution**: Wait 1 hour or add GitHub Personal Access Token

### "No GitHub URLs found"
- **Cause**: Resume doesn't contain GitHub links
- **Solution**: Normal behavior - system continues without GitHub verification

## 📈 Impact on Scoring

GitHub verification influences the candidate score through:

1. **RAG Risk Score Boost**: GitHub risk score (0-100) updates overall risk
2. **LLM Instructions**: Explicit guidelines to penalize forked/low-commit repos
3. **Portfolio Quality Rating**: GitHub authenticity factored into project ratings
4. **Interview Questions**: Generates targeted questions about suspicious repos

### Scoring Impact Examples

| Scenario | Impact |
|----------|--------|
| All repos AUTHENTIC (20+ commits) | +10 to score (evidence of real work) |
| 1-2 FORKED repos | -10 to score (some copied work) |
| All repos FORKED or < 5 commits | -20 to score (no original work) |
| Mix of AUTHENTIC + SUSPICIOUS | Neutral (depends on work experience) |

## 🎛️ Advanced Configuration

### Custom Thresholds

Edit `github-verifier.ts` to adjust scoring:

```typescript
// Current thresholds (modify as needed)
if (commitCount < 5) {
  authenticityScore -= 25; // Low commit penalty
}

if (repoData.fork) {
  authenticityScore -= 40; // Fork penalty
}

if (repoData.stargazers_count >= 10) {
  authenticityScore += 5; // Community bonus
}
```

### Disable GitHub Verification

To temporarily disable, comment out in `candidates/page.tsx`:

```typescript
// GITHUB VERIFICATION (DISABLED)
// try {
//   const githubResults = await verifyResumeGitHubRepos(resumeText);
//   ...
// } catch (error) { ... }
```

## 🔮 Future Enhancements

Potential improvements:
- [ ] Analyze commit messages for quality
- [ ] Check contributor count (solo vs team project)
- [ ] Verify deployment/demo links
- [ ] Cross-reference commit dates with resume employment dates
- [ ] Analyze code ownership percentage
- [ ] Check for copied code (via GitHub search API)

## 📝 Summary

The GitHub verification system provides **objective, automated evidence** of project authenticity:
- ✅ Detects forked repositories
- ✅ Identifies minimal-effort tutorial copies
- ✅ Flags suspicious timelines
- ✅ Validates genuine development work

Combined with RAG tutorial detection, it creates a comprehensive authenticity verification system that significantly reduces false positives and helps identify truly skilled candidates.

// Run this in browser console to clear ALL cached analyses and force fresh analysis

// Option 1: Clear ALL analyses for all candidates
function clearAllAnalyses() {
  const apps = JSON.parse(localStorage.getItem('applications') || '[]');
  const cleaned = apps.map(app => {
    const { aiAnalysis, aiScore, aiAnalyzedDate, ...rest } = app;
    return rest;
  });
  localStorage.setItem('applications', JSON.stringify(cleaned));
  console.log(`✅ Cleared analyses for ${apps.length} candidates`);
  console.log('🔄 Refresh the page to re-analyze');
}

// Option 2: Clear analysis for a specific candidate by name
function clearAnalysisForCandidate(candidateName) {
  const apps = JSON.parse(localStorage.getItem('applications') || '[]');
  const cleaned = apps.map(app => {
    if (app.applicantName && app.applicantName.toLowerCase().includes(candidateName.toLowerCase())) {
      const { aiAnalysis, aiScore, aiAnalyzedDate, ...rest } = app;
      console.log(`✅ Cleared analysis for: ${app.applicantName}`);
      return rest;
    }
    return app;
  });
  localStorage.setItem('applications', JSON.stringify(cleaned));
  console.log('🔄 Refresh the page to re-analyze');
}

// Option 3: View all cached analyses
function viewAllAnalyses() {
  const apps = JSON.parse(localStorage.getItem('applications') || '[]');
  console.log(`📊 Found ${apps.length} candidates:`);
  apps.forEach((app, i) => {
    console.log(`\n${i + 1}. ${app.applicantName}:`);
    console.log(`   - Has analysis: ${!!app.aiAnalysis}`);
    console.log(`   - Score: ${app.aiScore || 'N/A'}`);
    if (app.aiAnalyzedDate) {
      const age = Math.floor((Date.now() - new Date(app.aiAnalyzedDate).getTime()) / 1000 / 60);
      console.log(`   - Analyzed: ${age} minutes ago`);
    }
  });
}

console.log(`
═══════════════════════════════════════════════════════════
📋 CACHE MANAGEMENT FUNCTIONS
═══════════════════════════════════════════════════════════

Available commands:

1. clearAllAnalyses()
   - Removes all cached analyses for all candidates
   - Forces fresh analysis on next view

2. clearAnalysisForCandidate("name")
   - Example: clearAnalysisForCandidate("aditya")
   - Clears analysis for specific candidate

3. viewAllAnalyses()
   - Shows all candidates and their cached analysis status

Example usage:
> clearAnalysisForCandidate("aditya")
> // Refresh page
> // Click on Aditya's profile - will analyze fresh

═══════════════════════════════════════════════════════════
`);

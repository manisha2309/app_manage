import knowledgeBase from '@/data/generic-projects-kb.json';

const OLLAMA_ENDPOINT = process.env.NEXT_PUBLIC_OLLAMA_ENDPOINT || 'http://10.10.10.7:12434';
const EMBEDDING_MODEL = 'nomic-embed-text'; // Company Ollama embedding model

interface EmbeddingVector {
  id: string;
  text: string;
  embedding: number[];
  metadata: any;
}

// In-memory vector store (for production, consider using a proper vector DB like Chroma/Pinecone)
let vectorStore: EmbeddingVector[] | null = null;

/**
 * Generate embedding for a given text using company Ollama
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const response = await fetch(`${OLLAMA_ENDPOINT}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: EMBEDDING_MODEL,
        prompt: text,
      }),
    });

    if (!response.ok) {
      throw new Error(`Embedding API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.embedding;
  } catch (error) {
    console.error('❌ Error generating embedding:', error);
    throw error;
  }
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error('Vectors must have same length');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Initialize the vector store with knowledge base embeddings
 */
export async function initializeVectorStore(onProgress?: (current: number, total: number) => void): Promise<void> {
  if (vectorStore) {
    console.log('✅ Vector store already initialized');
    return;
  }

  console.log('🔧 Initializing vector store...');
  vectorStore = [];

  const items: { id: string; text: string; metadata: any }[] = [];

  // Add tutorial projects with rich semantic context
  knowledgeBase.tutorials.forEach((tutorial) => {
    // Build rich semantic text including variations and common phrases
    const variations = tutorial.commonVariations ? tutorial.commonVariations.join(', ') : '';
    const sources = tutorial.sources ? tutorial.sources.join(', ') : '';
    const semanticIndicators = (tutorial as any).semanticIndicators 
      ? (tutorial as any).semanticIndicators.join('. ') 
      : '';
    
    // Create semantically rich text for better embedding matching
    const text = `
      Project: ${tutorial.name} and variations like ${variations}.
      Description: ${tutorial.description}
      Common tutorial sources: ${sources}.
      Semantic patterns and phrases: ${semanticIndicators}.
      Typical features and patterns: ${tutorial.redFlags.join('. ')}.
      Skill level: ${tutorial.skillLevel}.
      Completion time: ${tutorial.estimatedCompletionTime}.
    `.trim();
    
    items.push({
      id: tutorial.id,
      text,
      metadata: { type: 'tutorial', ...tutorial },
    });
  });

  // Add AI writing patterns with examples
  knowledgeBase.aiWritingPatterns.forEach((pattern) => {
    const text = `
      Writing pattern: ${pattern.category}.
      Common phrases: ${pattern.patterns.join('. ')}.
      Red flags: ${pattern.redFlags}
    `.trim();
    
    items.push({
      id: pattern.id,
      text,
      metadata: { type: 'aiPattern', ...pattern },
    });
  });

  console.log(`📊 Generating embeddings for ${items.length} knowledge base items...`);

  // Generate embeddings for all items
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    try {
      const embedding = await generateEmbedding(item.text);
      vectorStore.push({
        id: item.id,
        text: item.text,
        embedding,
        metadata: item.metadata,
      });
      
      if (onProgress) {
        onProgress(i + 1, items.length);
      }
    } catch (error) {
      console.error(`❌ Failed to generate embedding for ${item.id}:`, error);
    }
  }

  console.log(`✅ Vector store initialized with ${vectorStore.length} embeddings`);
}

/**
 * Search for similar items in the vector store
 */
export async function searchSimilar(
  queryText: string,
  topK: number = 5
): Promise<Array<{ id: string; text: string; similarity: number; metadata: any }>> {
  if (!vectorStore || vectorStore.length === 0) {
    await initializeVectorStore();
  }

  if (!vectorStore) {
    throw new Error('Failed to initialize vector store');
  }

  // Generate embedding for query
  const queryEmbedding = await generateEmbedding(queryText);

  // Calculate similarities
  const results = vectorStore.map((item) => ({
    id: item.id,
    text: item.text,
    metadata: item.metadata,
    similarity: cosineSimilarity(queryEmbedding, item.embedding),
  }));

  // Sort by similarity and return top K
  return results.sort((a, b) => b.similarity - a.similarity).slice(0, topK);
}

/**
 * Analyze resume projects against knowledge base
 */
export async function analyzeResumeProjects(resumeText: string): Promise<{
  genericProjects: Array<{ match: string; similarity: number; tutorial: any }>;
  aiPatterns: Array<{ pattern: string; similarity: number; details: any }>;
  overallRiskScore: number;
}> {
  console.log('🔍 Starting RAG-based resume analysis...');

  // Search for similar tutorial projects (increased from 10 to 15 for better coverage)
  const projectMatches = await searchSimilar(resumeText, 20); // Increased to 20 for more matches
  
  console.log(`📊 RAG Search Results (Top 10):`, projectMatches.slice(0, 10).map(m => ({
    name: m.metadata.name || m.metadata.category,
    similarity: Math.round(m.similarity * 100) + '%',
    type: m.metadata.type
  })));
  
  // Raised threshold to 0.65 for tutorial detection to reduce false positives on specialized projects
  const genericProjects = projectMatches
    .filter((match) => match.metadata.type === 'tutorial' && match.similarity > 0.65)
    .map((match) => ({
      match: match.metadata.name,
      similarity: match.similarity,
      tutorial: match.metadata,
    }));

  // Raised threshold to 0.55 for AI pattern detection to reduce false positives
  const aiPatterns = projectMatches
    .filter((match) => match.metadata.type === 'aiPattern' && match.similarity > 0.55)
    .map((match) => ({
      pattern: match.metadata.category,
      similarity: match.similarity,
      details: match.metadata,
    }));

  // Calculate overall risk score (0-100) with aggressive penalties
  // Base score: 20 points per generic project (was 15)
  let genericScore = Math.min(genericProjects.length * 20, 60);
  
  // Bonus penalty for high-similarity matches (>80% = likely exact tutorial copy)
  const highSimilarityProjects = genericProjects.filter(p => p.similarity > 0.8);
  if (highSimilarityProjects.length > 0) {
    genericScore += highSimilarityProjects.length * 10; // +10 for each exact match
  }
  
  // Severe penalty if ALL projects detected are generic (likely tutorial-only portfolio)
  if (genericProjects.length >= 3) {
    genericScore += 20; // Massive penalty for 3+ tutorial projects
  }
  
  // AI pattern score: 15 points per pattern (was 20, but more patterns added)
  const aiScore = Math.min(aiPatterns.length * 15, 50);
  
  // Bonus penalty for multiple high-confidence AI patterns
  const highConfidencePatterns = aiPatterns.filter(p => p.similarity > 0.7);
  if (highConfidencePatterns.length >= 2) {
    genericScore += 10; // Strong AI-written indicator
  }
  
  const overallRiskScore = Math.min(genericScore + aiScore, 100);

  return {
    genericProjects,
    aiPatterns,
    overallRiskScore,
  };
}

/**
 * Get targeted interview questions based on detected patterns
 */
export function getInterviewQuestions(
  genericProjects: Array<{ match: string; tutorial: any }>,
  aiPatterns: Array<{ pattern: string; details: any }>
): string[] {
  const questions: string[] = [];

  // Add generic project probes (limit to 3)
  if (genericProjects.length > 0) {
    questions.push(...knowledgeBase.interviewProbes.genericProject.slice(0, 3));
  }

  // Check if misleading metrics pattern detected
  const hasMisleadingMetrics = aiPatterns.some(
    p => p.pattern === 'Misleading Metrics' || p.pattern === 'Percentage Claims Without Context'
  );

  // Add metrics verification questions if suspicious metrics found
  if (hasMisleadingMetrics) {
    questions.push(...knowledgeBase.interviewProbes.metricsVerification.slice(0, 2));
  }

  // Add AI writing probes (limit to 2)
  if (aiPatterns.length > 0) {
    questions.push(...knowledgeBase.interviewProbes.aiWritten.slice(0, 2));
  }

  // Always add technical depth questions (limit to 3)
  questions.push(...knowledgeBase.interviewProbes.technicalDepth.slice(0, 3));

  return questions.slice(0, 10); // Return max 10 questions (increased from 8)
}

/**
 * Build context for LLM prompt from RAG results
 */
export function buildRAGContext(
  genericProjects: Array<{ match: string; similarity: number; tutorial: any }>,
  aiPatterns: Array<{ pattern: string; similarity: number; details: any }>
): string {
  let context = '\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
  context += '## 🔍 RAG PATTERN ANALYSIS (Semantic Similarity Detection)\n';
  context += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n';
  context += '⚠️ **CRITICAL: These are PATTERN MATCHES detected via AI semantic analysis.**\n';
  context += '**These are NOT the candidate\'s actual project names or titles.**\n';
  context += '**These indicate the resume contains projects with features/patterns similar to common tutorials.**\n\n';
  context += '**YOUR JOB:** Read the actual resume and assess if the candidate\'s REAL projects match these patterns.\n\n';

  if (genericProjects.length > 0) {
    context += '### ⚠️ Tutorial Pattern Matches Detected:\n\n';
    genericProjects.forEach((project, idx) => {
      const similarityPercent = Math.round(project.similarity * 100);
      const confidenceLevel = similarityPercent > 80 ? '🔴 VERY HIGH' : similarityPercent > 70 ? '🟠 HIGH' : '🟡 MODERATE';
      
      context += `**Pattern ${idx + 1}: "${project.match}" Pattern** - ${similarityPercent}% similarity (${confidenceLevel})\n`;
      context += `   → This means the resume likely contains a project with features similar to: ${project.match}\n`;
      context += `   → Typical Tutorial Time: ${project.tutorial.estimatedCompletionTime}\n`;
      context += `   → Common Sources: ${project.tutorial.sources.slice(0, 2).join(', ')}\n`;
      context += `   → Tutorial Red Flags: ${project.tutorial.redFlags.slice(0, 3).join('; ')}\n\n`;
    });
    
    context += `\n**ANALYSIS INSTRUCTION:** The candidate's resume shows ${genericProjects.length} project(s) with patterns matching common tutorials. Be critical when assessing these projects' originality.\n\n`;
  }

  if (aiPatterns.length > 0) {
    context += '### AI Writing Patterns Detected (Semantic Analysis):\n';
    aiPatterns.forEach((pattern, idx) => {
      const confidencePercent = Math.round(pattern.similarity * 100);
      context += `${idx + 1}. **${pattern.pattern}** - ${confidencePercent}% confidence\n`;
      context += `   - Indicators Found: ${pattern.details.redFlags}\n`;
      context += `   - Example Patterns: ${pattern.details.patterns.slice(0, 3).join(', ')}\n\n`;
    });
  }

  if (genericProjects.length === 0 && aiPatterns.length === 0) {
    context += '✅ No significant semantic matches found in generic projects/AI patterns database.\n';
    context += '   This suggests original project work and authentic writing.\n\n';
  }

  return context;
}

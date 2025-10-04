const fs = require('fs');
const path = require('path');
const axios = require('axios');
const pdfParse = require('pdf-parse');
const { ChromaClient } = require('chromadb');
const { pipeline } = require('@xenova/transformers');
const OpenAI = require('openai');
const { Octokit } = require('@octokit/rest');

class CopilotInsuranceRAG {
    constructor(config = {}) {
        this.config = {
            chromaDbPath: process.env.CHROMA_DB_PATH || './embeddings',
            embeddingModel: process.env.EMBEDDING_MODEL || 'Xenova/all-MiniLM-L6-v2',
            openaiApiKey: process.env.OPENAI_API_KEY,
            githubToken: process.env.GITHUB_TOKEN,
            ...config
        };
        
        // Initialize clients
        this.chromaClient = null;
        this.docCollection = null;
        this.productCollection = null;
        this.embeddingPipeline = null;
        this.openai = null;
        this.octokit = null;
        this.agents = {};
        this.conversationHistory = new Map();
        
        this.isInitialized = false;
    }
    
    async initialize() {
        if (this.isInitialized) return;
        
        console.log('🤖 Initializing Copilot-Enhanced Insurance RAG...');
        
        try {
            // Initialize ChromaDB
            this.chromaClient = new ChromaClient({ path: this.config.chromaDbPath });
            
            // Create collections
            this.docCollection = await this.getOrCreateCollection('insurance_docs');
            this.productCollection = await this.getOrCreateCollection('insurance_products');
            
            // Initialize embedding model
            console.log('🧠 Loading embedding model...');
            this.embeddingPipeline = await pipeline('feature-extraction', this.config.embeddingModel);
            
            // Initialize Copilot integration
            if (this.config.openaiApiKey) {
                this.openai = new OpenAI({ apiKey: this.config.openaiApiKey });
                console.log('✅ OpenAI API connected for Copilot integration');
            }
            
            if (this.config.githubToken) {
                this.octokit = new Octokit({ auth: this.config.githubToken });
                console.log('✅ GitHub API connected for Copilot features');
            }
            
            // Initialize agent personas
            await this.initializeAgents();
            
            this.isInitialized = true;
            console.log('✅ Copilot-Enhanced Insurance RAG initialized successfully');
            
        } catch (error) {
            console.error('❌ Failed to initialize system:', error);
            throw error;
        }
    }
    
    async getOrCreateCollection(name) {
        try {
            return await this.chromaClient.getCollection({ name });
        } catch (error) {
            return await this.chromaClient.createCollection({
                name,
                metadata: { "hnsw:space": "cosine" }
            });
        }
    }
    
    async initializeAgents() {
        this.agents = {
            insuranceExpert: new InsuranceExpertAgent(),
            claimsSpecialist: new ClaimsSpecialistAgent(),
            pricingAnalyst: new PricingAnalystAgent(),
            policyAdvisor: new PolicyAdvisorAgent(),
            documentSearch: new DocumentSearchAgent()
        };
        
        console.log('🎭 Initialized agent personas:', Object.keys(this.agents).join(', '));
    }
    
    // Process documents with Copilot assistance
    async processDocumentsWithCopilot(documentsPath, productsPath) {
        console.log('📄 Processing documents with Copilot assistance...');
        
        // Process PDFs
        if (fs.existsSync(documentsPath)) {
            const pdfFiles = fs.readdirSync(documentsPath).filter(f => f.endsWith('.pdf'));
            console.log(`📁 Found ${pdfFiles.length} PDF files`);
            
            for (const file of pdfFiles) {
                const filePath = path.join(documentsPath, file);
                await this.processPDFWithCopilot(filePath);
            }
        }
        
        // Process JSONs
        if (fs.existsSync(productsPath)) {
            const jsonFiles = fs.readdirSync(productsPath).filter(f => f.endsWith('.json'));
            console.log(`📋 Found ${jsonFiles.length} JSON files`);
            
            for (const file of jsonFiles) {
                const filePath = path.join(productsPath, file);
                await this.processJSONWithCopilot(filePath);
            }
        }
    }
    
    async processPDFWithCopilot(pdfPath) {
        console.log(`📄 Processing PDF with Copilot: ${path.basename(pdfPath)}`);
        
        try {
            // Extract text
            const buffer = fs.readFileSync(pdfPath);
            const pdfData = await pdfParse(buffer);
            const text = pdfData.text;
            
            // Use Copilot to analyze document type and extract metadata
            const analysis = await this.getCopilotDocumentAnalysis(text, path.basename(pdfPath));
            
            // Smart chunking with Copilot assistance
            const chunks = await this.createSmartChunksWithCopilot(text, analysis);
            
            // Generate embeddings and store
            for (let i = 0; i < chunks.length; i++) {
                const chunk = chunks[i];
                const embedding = await this.generateEmbedding(chunk.content);
                
                await this.docCollection.add({
                    ids: [`${analysis.documentId}_chunk_${i}`],
                    embeddings: [embedding],
                    documents: [chunk.content],
                    metadatas: [{
                        source: pdfPath,
                        documentType: analysis.documentType,
                        chunkType: chunk.type,
                        summary: chunk.summary,
                        tags: chunk.tags,
                        insuranceTerms: chunk.insuranceTerms,
                        processedAt: new Date().toISOString()
                    }]
                });
            }
            
            console.log(`✅ Processed ${chunks.length} chunks from ${path.basename(pdfPath)}`);
            
        } catch (error) {
            console.error(`❌ Error processing PDF ${pdfPath}:`, error);
        }
    }
    
    async processJSONWithCopilot(jsonPath) {
        console.log(`📋 Processing JSON with Copilot: ${path.basename(jsonPath)}`);
        
        try {
            const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
            
            // Use Copilot to analyze product structure
            const analysis = await this.getCopilotProductAnalysis(jsonData, path.basename(jsonPath));
            
            // Create product chunks with Copilot enhancement
            const chunks = await this.createProductChunksWithCopilot(jsonData, analysis);
            
            // Store in product collection
            for (let i = 0; i < chunks.length; i++) {
                const chunk = chunks[i];
                const embedding = await this.generateEmbedding(chunk.content);
                
                await this.productCollection.add({
                    ids: [`${analysis.productId}_chunk_${i}`],
                    embeddings: [embedding],
                    documents: [chunk.content],
                    metadatas: [{
                        source: jsonPath,
                        productType: analysis.productType,
                        chunkType: chunk.type,
                        category: chunk.category,
                        summary: chunk.summary,
                        tags: chunk.tags,
                        processedAt: new Date().toISOString()
                    }]
                });
            }
            
            console.log(`✅ Processed ${chunks.length} product chunks from ${path.basename(jsonPath)}`);
            
        } catch (error) {
            console.error(`❌ Error processing JSON ${jsonPath}:`, error);
        }
    }
    
    async getCopilotDocumentAnalysis(text, filename) {
        if (!this.openai) {
            // Fallback analysis without Copilot
            return this.fallbackDocumentAnalysis(text, filename);
        }
        
        const prompt = `
You are an expert insurance document analyzer. Analyze this document and provide structured metadata.

Document: ${filename}
Content Preview: ${text.substring(0, 2000)}...

Provide analysis in JSON format:
{
    "documentId": "unique-id-for-document",
    "documentType": "policy|claims_guide|underwriting_manual|product_guide|technical_manual",
    "title": "document title",
    "summary": "brief summary",
    "keyTopics": ["topic1", "topic2"],
    "insuranceTerms": ["term1", "term2"],
    "sections": ["section1", "section2"],
    "complexity": "low|medium|high",
    "targetAudience": "customers|agents|underwriters|claims_adjusters"
}
`;
        
        try {
            const response = await this.openai.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [{ role: "user", content: prompt }],
                temperature: 0.1
            });
            
            return JSON.parse(response.choices[0].message.content);
        } catch (error) {
            console.warn('Copilot analysis failed, using fallback:', error.message);
            return this.fallbackDocumentAnalysis(text, filename);
        }
    }
    
    async getCopilotProductAnalysis(productData, filename) {
        if (!this.openai) {
            return this.fallbackProductAnalysis(productData, filename);
        }
        
        const prompt = `
You are an expert insurance product analyzer. Analyze this product data and provide structured metadata.

Product File: ${filename}
Product Data: ${JSON.stringify(productData, null, 2)}

Provide analysis in JSON format:
{
    "productId": "unique-product-id",
    "productType": "auto|home|life|health|business|travel",
    "productName": "product name",
    "summary": "brief product summary",
    "keyFeatures": ["feature1", "feature2"],
    "coverageTypes": ["coverage1", "coverage2"],
    "targetMarket": "individual|family|business|senior",
    "priceRange": "low|medium|high|premium",
    "complexity": "simple|moderate|complex"
}
`;
        
        try {
            const response = await this.openai.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [{ role: "user", content: prompt }],
                temperature: 0.1
            });
            
            return JSON.parse(response.choices[0].message.content);
        } catch (error) {
            console.warn('Copilot product analysis failed, using fallback:', error.message);
            return this.fallbackProductAnalysis(productData, filename);
        }
    }
    
    async createSmartChunksWithCopilot(text, analysis) {
        const chunks = [];
        const sections = this.splitIntoSections(text);
        
        for (const section of sections) {
            if (section.length < 100) continue;
            
            // Use Copilot to enhance chunk metadata
            const chunkMetadata = await this.getCopilotChunkAnalysis(section, analysis);
            
            chunks.push({
                content: section,
                type: chunkMetadata.type || 'general',
                summary: chunkMetadata.summary || '',
                tags: chunkMetadata.tags || [],
                insuranceTerms: chunkMetadata.insuranceTerms || []
            });
        }
        
        return chunks;
    }
    
    async createProductChunksWithCopilot(productData, analysis) {
        const chunks = [];
        
        // Overview chunk
        chunks.push({
            content: `Product Overview: ${analysis.productName}\n${analysis.summary}\nKey Features: ${analysis.keyFeatures.join(', ')}`,
            type: 'overview',
            category: 'general',
            summary: analysis.summary,
            tags: ['overview', 'product-info']
        });
        
        // Coverage chunk
        if (productData.coverage) {
            chunks.push({
                content: `Coverage Details: ${JSON.stringify(productData.coverage, null, 2)}`,
                type: 'coverage',
                category: 'benefits',
                summary: 'Product coverage information',
                tags: ['coverage', 'benefits']
            });
        }
        
        // Pricing chunk
        if (productData.pricing || productData.premium) {
            chunks.push({
                content: `Pricing Information: ${JSON.stringify(productData.pricing || productData.premium, null, 2)}`,
                type: 'pricing',
                category: 'cost',
                summary: 'Product pricing details',
                tags: ['pricing', 'cost', 'premium']
            });
        }
        
        return chunks;
    }
    
    // Agent Mode Query Processing
    async processAgentQuery(query, sessionId = 'default', preferredAgent = null) {
        console.log(`🤖 Processing agent query: "${query}"`);
        
        // Determine best agent for query
        const selectedAgent = preferredAgent || await this.selectBestAgent(query);
        const agent = this.agents[selectedAgent];
        
        if (!agent) {
            throw new Error(`Agent ${selectedAgent} not found`);
        }
        
        // Get conversation context
        const conversationContext = this.getConversationContext(sessionId);
        
        // Search relevant documents
        const searchResults = await this.searchDocuments(query, 5);
        
        // Generate agent response
        const response = await agent.generateResponse({
            query,
            searchResults,
            conversationContext,
            copilotAPI: this.openai
        });
        
        // Update conversation history
        this.updateConversationHistory(sessionId, query, response);
        
        return {
            agent: selectedAgent,
            response: response.answer,
            sources: response.sources,
            followUpQuestions: response.followUpQuestions,
            confidence: response.confidence,
            conversationId: sessionId
        };
    }
    
    async selectBestAgent(query) {
        const queryLower = query.toLowerCase();
        
        // Rule-based agent selection
        if (queryLower.includes('claim') || queryLower.includes('file') || queryLower.includes('accident')) {
            return 'claimsSpecialist';
        }
        if (queryLower.includes('price') || queryLower.includes('cost') || queryLower.includes('premium')) {
            return 'pricingAnalyst';
        }
        if (queryLower.includes('policy') || queryLower.includes('coverage') || queryLower.includes('benefit')) {
            return 'policyAdvisor';
        }
        if (queryLower.includes('find') || queryLower.includes('search') || queryLower.includes('document')) {
            return 'documentSearch';
        }
        
        return 'insuranceExpert'; // Default
    }
    
    async searchDocuments(query, maxResults = 5) {
        const queryEmbedding = await this.generateEmbedding(query);
        
        // Search both collections
        const [docResults, productResults] = await Promise.all([
            this.docCollection.query({
                queryEmbeddings: [queryEmbedding],
                nResults: Math.ceil(maxResults / 2),
                include: ['documents', 'metadatas', 'distances']
            }),
            this.productCollection.query({
                queryEmbeddings: [queryEmbedding],
                nResults: Math.ceil(maxResults / 2),
                include: ['documents', 'metadatas', 'distances']
            })
        ]);
        
        // Combine and rank results
        const allResults = [
            ...docResults.documents[0].map((doc, i) => ({
                content: doc,
                metadata: docResults.metadatas[0][i],
                similarity: 1 - docResults.distances[0][i],
                type: 'documentation'
            })),
            ...productResults.documents[0].map((doc, i) => ({
                content: doc,
                metadata: productResults.metadatas[0][i],
                similarity: 1 - productResults.distances[0][i],
                type: 'product'
            }))
        ];
        
        return allResults.sort((a, b) => b.similarity - a.similarity).slice(0, maxResults);
    }
    
    async generateEmbedding(text) {
        const output = await this.embeddingPipeline(text, {
            pooling: 'mean',
            normalize: true
        });
        return Array.from(output.data);
    }
    
    getConversationContext(sessionId) {
        return this.conversationHistory.get(sessionId) || [];
    }
    
    updateConversationHistory(sessionId, query, response) {
        const history = this.getConversationContext(sessionId);
        history.push({
            timestamp: new Date().toISOString(),
            query,
            response: response.answer,
            agent: response.agent || 'unknown'
        });
        
        // Keep last 10 interactions
        if (history.length > 10) {
            history.splice(0, history.length - 10);
        }
        
        this.conversationHistory.set(sessionId, history);
    }
    
    // Fallback methods when Copilot is not available
    fallbackDocumentAnalysis(text, filename) {
        const lowerText = text.toLowerCase();
        const lowerFilename = filename.toLowerCase();
        
        let documentType = 'technical_manual';
        if (lowerText.includes('policy') || lowerFilename.includes('policy')) {
            documentType = 'policy';
        } else if (lowerText.includes('claim') || lowerFilename.includes('claim')) {
            documentType = 'claims_guide';
        } else if (lowerText.includes('underwriting') || lowerFilename.includes('underwriting')) {
            documentType = 'underwriting_manual';
        }
        
        return {
            documentId: filename.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9]/g, '-'),
            documentType,
            title: filename,
            summary: `Insurance document: ${filename}`,
            keyTopics: this.extractKeyTopics(text),
            insuranceTerms: this.extractInsuranceTerms(text),
            sections: ['General Information'],
            complexity: 'medium',
            targetAudience: 'general'
        };
    }
    
    fallbackProductAnalysis(productData, filename) {
        const productString = JSON.stringify(productData).toLowerCase();
        
        let productType = 'general';
        if (productString.includes('auto') || productString.includes('car')) {
            productType = 'auto';
        } else if (productString.includes('home') || productString.includes('property')) {
            productType = 'home';
        } else if (productString.includes('life') || productString.includes('death')) {
            productType = 'life';
        } else if (productString.includes('health') || productString.includes('medical')) {
            productType = 'health';
        }
        
        return {
            productId: filename.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9]/g, '-'),
            productType,
            productName: productData.name || productData.productName || filename,
            summary: `Insurance product: ${filename}`,
            keyFeatures: Object.keys(productData).slice(0, 5),
            coverageTypes: ['standard coverage'],
            targetMarket: 'general',
            priceRange: 'medium',
            complexity: 'moderate'
        };
    }
    
    extractKeyTopics(text) {
        const topics = [];
        const topicKeywords = {
            'coverage': ['coverage', 'covered', 'protection', 'benefit'],
            'claims': ['claim', 'filing', 'process', 'settlement'],
            'premium': ['premium', 'cost', 'price', 'payment'],
            'deductible': ['deductible', 'out-of-pocket'],
            'eligibility': ['eligible', 'qualify', 'requirement']
        };
        
        const lowerText = text.toLowerCase();
        for (const [topic, keywords] of Object.entries(topicKeywords)) {
            if (keywords.some(keyword => lowerText.includes(keyword))) {
                topics.push(topic);
            }
        }
        
        return topics;
    }
    
    extractInsuranceTerms(text) {
        const terms = [];
        const insuranceTerms = [
            'premium', 'deductible', 'coverage', 'policy', 'claim', 'underwriting',
            'liability', 'beneficiary', 'policyholder', 'insured', 'copay', 'coinsurance'
        ];
        
        const lowerText = text.toLowerCase();
        for (const term of insuranceTerms) {
            if (lowerText.includes(term)) {
                terms.push(term);
            }
        }
        
        return terms;
    }
    
    splitIntoSections(text) {
        // Simple section splitting - can be enhanced
        const sections = text.split(/\n\s*\n/).filter(section => section.trim().length > 0);
        const chunks = [];
        
        for (const section of sections) {
            if (section.length > 1500) {
                // Split large sections into smaller chunks
                const sentences = section.split(/[.!?]+/).filter(s => s.trim().length > 0);
                let currentChunk = '';
                
                for (const sentence of sentences) {
                    if (currentChunk.length + sentence.length > 1500 && currentChunk.length > 0) {
                        chunks.push(currentChunk.trim());
                        currentChunk = sentence;
                    } else {
                        currentChunk += sentence + '. ';
                    }
                }
                
                if (currentChunk.trim().length > 0) {
                    chunks.push(currentChunk.trim());
                }
            } else {
                chunks.push(section);
            }
        }
        
        return chunks;
    }
}

// Agent Classes
class InsuranceExpertAgent {
    constructor() {
        this.name = 'Insurance Expert';
        this.expertise = ['general insurance', 'policy interpretation', 'coverage analysis'];
        this.personality = 'professional, knowledgeable, helpful';
    }
    
    async generateResponse({ query, searchResults, conversationContext, copilotAPI }) {
        const context = searchResults.map(r => r.content).join('\n\n');
        
        const systemPrompt = `You are an experienced insurance expert with deep knowledge of insurance products, policies, and regulations. 
        
Your personality: Professional, knowledgeable, and helpful. You explain complex insurance concepts in clear, understandable terms.
        
Guidelines:
- Provide accurate, comprehensive information
- Reference specific policy terms when relevant  
- Explain technical terms clearly
- Always mention important limitations or exclusions
- Suggest follow-up questions when appropriate`;
        
        if (copilotAPI) {
            const response = await copilotAPI.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Context: ${context}\n\nQuestion: ${query}` }
                ],
                temperature: 0.3
            });
            
            return {
                answer: response.choices[0].message.content,
                sources: searchResults.map(r => ({ name: path.basename(r.metadata.source), similarity: r.similarity })),
                followUpQuestions: this.generateFollowUpQuestions(query),
                confidence: 0.9,
                agent: this.name
            };
        }
        
        // Fallback response
        return {
            answer: `Based on the available insurance documentation, I can help you with your question about: ${query}. Here's what I found: ${context.substring(0, 500)}...`,
            sources: searchResults.map(r => ({ name: path.basename(r.metadata.source), similarity: r.similarity })),
            followUpQuestions: this.generateFollowUpQuestions(query),
            confidence: 0.7,
            agent: this.name
        };
    }
    
    generateFollowUpQuestions(query) {
        return [
            "Would you like more details about specific coverage options?",
            "Do you have questions about policy terms or conditions?",
            "Would you like to compare this with other insurance products?"
        ];
    }
}

class ClaimsSpecialistAgent {
    constructor() {
        this.name = 'Claims Specialist';
        this.expertise = ['claims processing', 'filing procedures', 'documentation requirements'];
        this.personality = 'empathetic, detail-oriented, efficient';
    }
    
    async generateResponse({ query, searchResults, conversationContext, copilotAPI }) {
        const context = searchResults.map(r => r.content).join('\n\n');
        
        const systemPrompt = `You are a skilled insurance claims specialist who helps customers navigate the claims process with empathy and efficiency.

Your personality: Empathetic, detail-oriented, and efficient. You understand that filing a claim can be stressful.

Guidelines:
- Provide step-by-step guidance for claims processes
- List all required documentation clearly
- Explain timelines and what to expect
- Offer reassurance while being realistic
- Provide contact information when relevant`;
        
        if (copilotAPI) {
            const response = await copilotAPI.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Context: ${context}\n\nQuestion: ${query}` }
                ],
                temperature: 0.2
            });
            
            return {
                answer: response.choices[0].message.content,
                sources: searchResults.map(r => ({ name: path.basename(r.metadata.source), similarity: r.similarity })),
                followUpQuestions: [
                    "Do you need help gathering specific documentation?",
                    "Would you like to know about claim status tracking?",
                    "Do you have questions about the settlement process?"
                ],
                confidence: 0.9,
                agent: this.name
            };
        }
        
        return {
            answer: `I'll help you with your claims question. Based on our procedures: ${context.substring(0, 500)}... Let me walk you through the process step by step.`,
            sources: searchResults.map(r => ({ name: path.basename(r.metadata.source), similarity: r.similarity })),
            followUpQuestions: [
                "Do you need help gathering specific documentation?",
                "Would you like to know about claim status tracking?",
                "Do you have questions about the settlement process?"
            ],
            confidence: 0.7,
            agent: this.name
        };
    }
}

class PricingAnalystAgent {
    constructor() {
        this.name = 'Pricing Analyst';
        this.expertise = ['premium calculation', 'cost factors', 'pricing comparisons'];
        this.personality = 'analytical, data-driven, transparent';
    }
    
    async generateResponse({ query, searchResults, conversationContext, copilotAPI }) {
        const context = searchResults.map(r => r.content).join('\n\n');
        
        const systemPrompt = `You are an insurance pricing analyst who helps customers understand premium calculations and cost factors.

Your personality: Analytical, data-driven, and transparent. You explain pricing in clear, factual terms.

Guidelines:
- Break down pricing factors clearly
- Explain how different factors affect premiums
- Provide examples when helpful
- Be transparent about cost ranges
- Suggest ways to potentially reduce costs`;
        
        if (copilotAPI) {
            const response = await copilotAPI.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Context: ${context}\n\nQuestion: ${query}` }
                ],
                temperature: 0.1
            });
            
            return {
                answer: response.choices[0].message.content,
                sources: searchResults.map(r => ({ name: path.basename(r.metadata.source), similarity: r.similarity })),
                followUpQuestions: [
                    "Would you like to see how different factors affect your premium?",
                    "Are you interested in ways to potentially reduce costs?",
                    "Do you want to compare pricing across different coverage levels?"
                ],
                confidence: 0.9,
                agent: this.name
            };
        }
        
        return {
            answer: `Let me analyze the pricing information for you. From our data: ${context.substring(0, 500)}... Here are the key factors that affect your premium.`,
            sources: searchResults.map(r => ({ name: path.basename(r.metadata.source), similarity: r.similarity })),
            followUpQuestions: [
                "Would you like to see how different factors affect your premium?",
                "Are you interested in ways to potentially reduce costs?",
                "Do you want to compare pricing across different coverage levels?"
            ],
            confidence: 0.7,
            agent: this.name
        };
    }
}

class PolicyAdvisorAgent {
    constructor() {
        this.name = 'Policy Advisor';
        this.expertise = ['policy features', 'coverage options', 'benefit explanations'];
        this.personality = 'consultative, thorough, customer-focused';
    }
    
    async generateResponse({ query, searchResults, conversationContext, copilotAPI }) {
        const context = searchResults.map(r => r.content).join('\n\n');
        
        const systemPrompt = `You are a trusted policy advisor who helps customers understand their coverage options and make informed decisions.

Your personality: Consultative, thorough, and customer-focused. You take time to understand customer needs.

Guidelines:
- Explain policy features in detail
- Compare different coverage options
- Highlight important benefits and limitations
- Ask clarifying questions about customer needs
- Provide personalized recommendations when appropriate`;
        
        if (copilotAPI) {
            const response = await copilotAPI.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Context: ${context}\n\nQuestion: ${query}` }
                ],
                temperature: 0.4
            });
            
            return {
                answer: response.choices[0].message.content,
                sources: searchResults.map(r => ({ name: path.basename(r.metadata.source), similarity: r.similarity })),
                followUpQuestions: [
                    "What specific coverage aspects are most important to you?",
                    "Would you like me to explain any policy terms in more detail?",
                    "Are you interested in comparing this with other policy options?"
                ],
                confidence: 0.9,
                agent: this.name
            };
        }
        
        return {
            answer: `I'll help you understand your policy options. Based on our available policies: ${context.substring(0, 500)}... Let me explain the key features and benefits.`,
            sources: searchResults.map(r => ({ name: path.basename(r.metadata.source), similarity: r.similarity })),
            followUpQuestions: [
                "What specific coverage aspects are most important to you?",
                "Would you like me to explain any policy terms in more detail?",
                "Are you interested in comparing this with other policy options?"
            ],
            confidence: 0.7,
            agent: this.name
        };
    }
}

class DocumentSearchAgent {
    constructor() {
        this.name = 'Document Search Agent';
        this.expertise = ['document retrieval', 'information location', 'content navigation'];
        this.personality = 'precise, efficient, organized';
    }
    
    async generateResponse({ query, searchResults, conversationContext, copilotAPI }) {
        const sources = searchResults.map(r => ({
            name: path.basename(r.metadata.source),
            type: r.metadata.documentType || r.metadata.productType,
            summary: r.metadata.summary || 'Document content',
            similarity: r.similarity,
            tags: r.metadata.tags || []
        }));
        
        const answer = `I found ${searchResults.length} relevant documents for your search:

${sources.map((source, i) => 
`${i + 1}. **${source.name}** (${source.type})
   - Relevance: ${(source.similarity * 100).toFixed(1)}%
   - Summary: ${source.summary}
   - Tags: ${source.tags.join(', ')}
`).join('\n')}

Would you like me to search for more specific information or have another agent analyze these results?`;
        
        return {
            answer,
            sources: sources.map(s => ({ name: s.name, similarity: s.similarity })),
            followUpQuestions: [
                "Would you like me to search for more specific information?",
                "Should I have a specialist agent analyze these documents?",
                "Do you need help finding documents on a different topic?"
            ],
            confidence: 0.95,
            agent: this.name
        };
    }
}

module.exports = CopilotInsuranceRAG;
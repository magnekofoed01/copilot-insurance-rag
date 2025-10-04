const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const OpenAI = require('openai');

class CopilotInsuranceRAG {
    constructor(config = {}) {
        this.config = {
            dataPath: process.env.DATA_PATH || './data',
            openaiApiKey: process.env.OPENAI_API_KEY,
            ...config
        };
        
        // Initialize clients
        this.openai = null;
        this.agents = {};
        this.conversationHistory = new Map();
        this.documents = [];
        this.products = [];
        
        this.isInitialized = false;
    }
    
    async initialize() {
        if (this.isInitialized) return;
        
        console.log('🤖 Initializing Copilot-Enhanced Insurance RAG...');
        
        try {
            // Create data directory
            if (!fs.existsSync(this.config.dataPath)) {
                fs.mkdirSync(this.config.dataPath, { recursive: true });
            }
            
            // Initialize Copilot integration
            if (this.config.openaiApiKey) {
                this.openai = new OpenAI({ apiKey: this.config.openaiApiKey });
                console.log('✅ OpenAI API connected for Copilot integration');
            } else {
                console.log('⚠️ OpenAI API key not provided - running in demo mode');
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
        
        console.log(`✅ Processed ${this.documents.length} documents and ${this.products.length} products`);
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
            
            // Store document
            this.documents.push({
                source: pdfPath,
                content: text,
                analysis: analysis,
                processedAt: new Date().toISOString()
            });
            
            console.log(`✅ Processed ${path.basename(pdfPath)}`);
            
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
            
            // Store product
            this.products.push({
                source: jsonPath,
                content: jsonData,
                analysis: analysis,
                processedAt: new Date().toISOString()
            });
            
            console.log(`✅ Processed ${path.basename(jsonPath)}`);
            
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
        
        // Search relevant documents (simple text search for demo)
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
        const queryLower = query.toLowerCase();
        const results = [];
        
        // Simple text search in documents
        this.documents.forEach(doc => {
            if (doc.content.toLowerCase().includes(queryLower)) {
                results.push({
                    content: doc.content.substring(0, 500) + '...',
                    metadata: {
                        source: doc.source,
                        ...doc.analysis
                    },
                    similarity: 0.8, // Mock similarity
                    type: 'documentation'
                });
            }
        });
        
        // Simple search in products
        this.products.forEach(product => {
            const productText = JSON.stringify(product.content).toLowerCase();
            if (productText.includes(queryLower)) {
                results.push({
                    content: JSON.stringify(product.content, null, 2).substring(0, 500) + '...',
                    metadata: {
                        source: product.source,
                        ...product.analysis
                    },
                    similarity: 0.7, // Mock similarity
                    type: 'product'
                });
            }
        });
        
        return results.slice(0, maxResults);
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
            try {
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
                    sources: searchResults.map(r => ({ name: path.basename(r.metadata.source || 'unknown'), similarity: r.similarity })),
                    followUpQuestions: this.generateFollowUpQuestions(query),
                    confidence: 0.9,
                    agent: this.name
                };
            } catch (error) {
                console.warn('OpenAI API error, using fallback:', error.message);
            }
        }
        
        // Fallback response
        return {
            answer: `Based on the available insurance documentation, I can help you with your question about: ${query}. ${context ? `Here's what I found: ${context.substring(0, 500)}...` : 'However, I don\'t have specific documents loaded yet. Please process some insurance documents first.'}`,
            sources: searchResults.map(r => ({ name: path.basename(r.metadata.source || 'unknown'), similarity: r.similarity })),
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
        
        if (copilotAPI) {
            try {
                const response = await copilotAPI.chat.completions.create({
                    model: "gpt-3.5-turbo",
                    messages: [
                        { role: "system", content: "You are a skilled insurance claims specialist who helps customers navigate the claims process with empathy and efficiency." },
                        { role: "user", content: `Context: ${context}\n\nQuestion: ${query}` }
                    ],
                    temperature: 0.2
                });
                
                return {
                    answer: response.choices[0].message.content,
                    sources: searchResults.map(r => ({ name: path.basename(r.metadata.source || 'unknown'), similarity: r.similarity })),
                    followUpQuestions: [
                        "Do you need help gathering specific documentation?",
                        "Would you like to know about claim status tracking?",
                        "Do you have questions about the settlement process?"
                    ],
                    confidence: 0.9,
                    agent: this.name
                };
            } catch (error) {
                console.warn('OpenAI API error, using fallback:', error.message);
            }
        }
        
        return {
            answer: `I'll help you with your claims question. ${context ? `Based on our procedures: ${context.substring(0, 500)}... Let me walk you through the process step by step.` : 'To file a claim, you typically need to contact us as soon as possible after an incident occurs.'}`,
            sources: searchResults.map(r => ({ name: path.basename(r.metadata.source || 'unknown'), similarity: r.similarity })),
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
        
        if (copilotAPI) {
            try {
                const response = await copilotAPI.chat.completions.create({
                    model: "gpt-3.5-turbo",
                    messages: [
                        { role: "system", content: "You are an insurance pricing analyst who helps customers understand premium calculations and cost factors." },
                        { role: "user", content: `Context: ${context}\n\nQuestion: ${query}` }
                    ],
                    temperature: 0.1
                });
                
                return {
                    answer: response.choices[0].message.content,
                    sources: searchResults.map(r => ({ name: path.basename(r.metadata.source || 'unknown'), similarity: r.similarity })),
                    followUpQuestions: [
                        "Would you like to see how different factors affect your premium?",
                        "Are you interested in ways to potentially reduce costs?",
                        "Do you want to compare pricing across different coverage levels?"
                    ],
                    confidence: 0.9,
                    agent: this.name
                };
            } catch (error) {
                console.warn('OpenAI API error, using fallback:', error.message);
            }
        }
        
        return {
            answer: `Let me analyze the pricing information for you. ${context ? `From our data: ${context.substring(0, 500)}... Here are the key factors that affect your premium.` : 'Insurance premiums are typically based on risk factors like age, location, coverage level, and claims history.'}`,
            sources: searchResults.map(r => ({ name: path.basename(r.metadata.source || 'unknown'), similarity: r.similarity })),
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
        
        if (copilotAPI) {
            try {
                const response = await copilotAPI.chat.completions.create({
                    model: "gpt-3.5-turbo",
                    messages: [
                        { role: "system", content: "You are a trusted policy advisor who helps customers understand their coverage options and make informed decisions." },
                        { role: "user", content: `Context: ${context}\n\nQuestion: ${query}` }
                    ],
                    temperature: 0.4
                });
                
                return {
                    answer: response.choices[0].message.content,
                    sources: searchResults.map(r => ({ name: path.basename(r.metadata.source || 'unknown'), similarity: r.similarity })),
                    followUpQuestions: [
                        "What specific coverage aspects are most important to you?",
                        "Would you like me to explain any policy terms in more detail?",
                        "Are you interested in comparing this with other policy options?"
                    ],
                    confidence: 0.9,
                    agent: this.name
                };
            } catch (error) {
                console.warn('OpenAI API error, using fallback:', error.message);
            }
        }
        
        return {
            answer: `I'll help you understand your policy options. ${context ? `Based on our available policies: ${context.substring(0, 500)}... Let me explain the key features and benefits.` : 'Insurance policies typically include different types of coverage, deductibles, and limits. I can help explain these terms.'}`,
            sources: searchResults.map(r => ({ name: path.basename(r.metadata.source || 'unknown'), similarity: r.similarity })),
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
            name: path.basename(r.metadata.source || 'unknown'),
            type: r.metadata.documentType || r.metadata.productType || 'document',
            summary: r.metadata.summary || 'Document content',
            similarity: r.similarity,
            tags: r.metadata.tags || []
        }));
        
        const answer = `I found ${searchResults.length} relevant documents for your search:

${sources.length > 0 ? sources.map((source, i) => 
`${i + 1}. **${source.name}** (${source.type})
   - Relevance: ${(source.similarity * 100).toFixed(1)}%
   - Summary: ${source.summary}
   - Tags: ${source.tags.join(', ')}
`).join('\n') : 'No documents found. Please make sure you have processed some insurance documents first.'}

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
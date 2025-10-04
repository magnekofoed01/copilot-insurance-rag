const CopilotInsuranceRAG = require('../src/copilot-insurance-rag');
const path = require('path');

describe('CopilotInsuranceRAG', () => {
    let rag;
    
    beforeAll(async () => {
        rag = new CopilotInsuranceRAG({
            chromaDbPath: './test-embeddings',
            embeddingModel: 'Xenova/all-MiniLM-L6-v2'
        });
        
        await rag.initialize();
    });
    
    afterAll(async () => {
        // Cleanup test database
        if (rag.chromaClient) {
            await rag.chromaClient.reset();
        }
    });
    
    describe('Initialization', () => {
        test('should initialize successfully', () => {
            expect(rag.isInitialized).toBe(true);
            expect(rag.embeddingPipeline).toBeDefined();
            expect(rag.agents).toBeDefined();
        });
        
        test('should have all required agents', () => {
            const expectedAgents = [
                'insuranceExpert',
                'claimsSpecialist', 
                'pricingAnalyst',
                'policyAdvisor',
                'documentSearch'
            ];
            
            expectedAgents.forEach(agent => {
                expect(rag.agents[agent]).toBeDefined();
            });
        });
    });
    
    describe('Document Processing', () => {
        test('should generate embeddings', async () => {
            const text = "This is a test insurance document about auto coverage.";
            const embedding = await rag.generateEmbedding(text);
            
            expect(Array.isArray(embedding)).toBe(true);
            expect(embedding.length).toBeGreaterThan(0);
            expect(typeof embedding[0]).toBe('number');
        });
        
        test('should extract insurance terms', () => {
            const text = "The policy includes premium, deductible, and coverage options.";
            const terms = rag.extractInsuranceTerms(text);
            
            expect(terms).toContain('premium');
            expect(terms).toContain('deductible');
            expect(terms).toContain('coverage');
        });
        
        test('should extract key topics', () => {
            const text = "This document covers claims processing and premium calculations.";
            const topics = rag.extractKeyTopics(text);
            
            expect(topics.length).toBeGreaterThan(0);
        });
    });
    
    describe('Agent Selection', () => {
        test('should select claims specialist for claims queries', async () => {
            const agent = await rag.selectBestAgent("How do I file a claim?");
            expect(agent).toBe('claimsSpecialist');
        });
        
        test('should select pricing analyst for pricing queries', async () => {
            const agent = await rag.selectBestAgent("What affects my premium cost?");
            expect(agent).toBe('pricingAnalyst');
        });
        
        test('should select policy advisor for coverage queries', async () => {
            const agent = await rag.selectBestAgent("What does my policy cover?");
            expect(agent).toBe('policyAdvisor');
        });
        
        test('should default to insurance expert for general queries', async () => {
            const agent = await rag.selectBestAgent("Tell me about insurance");
            expect(agent).toBe('insuranceExpert');
        });
    });
    
    describe('Fallback Analysis', () => {
        test('should provide fallback document analysis', () => {
            const text = "This is a policy document about auto insurance coverage.";
            const analysis = rag.fallbackDocumentAnalysis(text, 'auto-policy.pdf');
            
            expect(analysis.documentId).toBeDefined();
            expect(analysis.documentType).toBe('policy');
            expect(analysis.summary).toContain('auto-policy.pdf');
        });
        
        test('should provide fallback product analysis', () => {
            const productData = {
                name: "Auto Insurance Premium",
                type: "auto",
                coverage: ["liability", "collision"]
            };
            
            const analysis = rag.fallbackProductAnalysis(productData, 'auto-product.json');
            
            expect(analysis.productId).toBeDefined();
            expect(analysis.productType).toBe('auto');
            expect(analysis.productName).toBe('Auto Insurance Premium');
        });
    });
    
    describe('Text Processing', () => {
        test('should split text into reasonable chunks', () => {
            const longText = "This is a sentence. ".repeat(200);
            const chunks = rag.splitIntoSections(longText);
            
            expect(chunks.length).toBeGreaterThan(1);
            chunks.forEach(chunk => {
                expect(chunk.length).toBeLessThanOrEqual(1500);
            });
        });
    });
    
    describe('Conversation Management', () => {
        test('should manage conversation context', () => {
            const sessionId = 'test-session';
            const query = "What is covered?";
            const response = { answer: "Coverage includes...", agent: 'policyAdvisor' };
            
            rag.updateConversationHistory(sessionId, query, response);
            const context = rag.getConversationContext(sessionId);
            
            expect(context.length).toBe(1);
            expect(context[0].query).toBe(query);
            expect(context[0].response).toBe(response.answer);
        });
        
        test('should limit conversation history', () => {
            const sessionId = 'test-session-limit';
            
            // Add 15 interactions (more than the limit of 10)
            for (let i = 0; i < 15; i++) {
                rag.updateConversationHistory(
                    sessionId, 
                    `Query ${i}`, 
                    { answer: `Answer ${i}`, agent: 'insuranceExpert' }
                );
            }
            
            const context = rag.getConversationContext(sessionId);
            expect(context.length).toBe(10);
            expect(context[0].query).toBe('Query 5'); // Should start from query 5
        });
    });
});
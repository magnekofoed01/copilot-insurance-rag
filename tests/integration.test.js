const CopilotInsuranceRAG = require('../src/copilot-insurance-rag');
const fs = require('fs');
const path = require('path');

describe('Integration Tests', () => {
    let rag;
    const testDocsPath = path.join(__dirname, 'fixtures', 'documents');
    const testProductsPath = path.join(__dirname, 'fixtures', 'products');
    
    beforeAll(async () => {
        // Create test directories
        fs.mkdirSync(testDocsPath, { recursive: true });
        fs.mkdirSync(testProductsPath, { recursive: true });
        
        // Create sample PDF content (as text file for testing)
        const sampleDoc = `
        INSURANCE POLICY DOCUMENT
        
        Coverage Details:
        This auto insurance policy provides comprehensive coverage including:
        - Liability coverage up to $100,000
        - Collision coverage with $500 deductible  
        - Comprehensive coverage with $250 deductible
        
        Claims Process:
        To file a claim, contact our 24/7 claims hotline at 1-800-CLAIMS.
        You will need your policy number and incident details.
        Claims are typically processed within 5-7 business days.
        
        Premium Information:
        Your monthly premium is calculated based on:
        - Vehicle type and age
        - Driving history
        - Coverage levels selected
        - Geographic location
        `;
        
        fs.writeFileSync(path.join(testDocsPath, 'sample-policy.txt'), sampleDoc);
        
        // Create sample product JSON
        const sampleProduct = {
            productName: "Premium Auto Insurance",
            productType: "auto",
            coverage: {
                liability: "$100,000",
                collision: "$500 deductible",
                comprehensive: "$250 deductible"
            },
            pricing: {
                baseRate: "$150/month",
                factors: ["vehicle type", "driving history", "location"]
            },
            features: [
                "24/7 claims support",
                "Nationwide coverage", 
                "Online policy management"
            ]
        };
        
        fs.writeFileSync(
            path.join(testProductsPath, 'auto-insurance.json'), 
            JSON.stringify(sampleProduct, null, 2)
        );
        
        // Initialize RAG system
        rag = new CopilotInsuranceRAG({
            chromaDbPath: './test-integration-embeddings'
        });
        
        await rag.initialize();
    });
    
    afterAll(async () => {
        // Cleanup
        if (rag.chromaClient) {
            await rag.chromaClient.reset();
        }
        
        // Remove test files
        fs.rmSync(path.join(__dirname, 'fixtures'), { recursive: true, force: true });
    });
    
    describe('End-to-End Document Processing', () => {
        test('should process documents and enable queries', async () => {
            // Process the test documents
            await rag.processDocumentsWithCopilot(testDocsPath, testProductsPath);
            
            // Check that documents were stored
            const docCount = await rag.docCollection.count();
            const productCount = await rag.productCollection.count();
            
            expect(docCount).toBeGreaterThan(0);
            expect(productCount).toBeGreaterThan(0);
        }, 30000);
        
        test('should answer claims questions', async () => {
            const response = await rag.processAgentQuery(
                "How do I file a claim?",
                'integration-test-session'
            );
            
            expect(response.agent).toBe('claimsSpecialist');
            expect(response.response).toBeDefined();
            expect(response.sources).toBeDefined();
            expect(response.confidence).toBeGreaterThan(0);
        }, 15000);
        
        test('should answer pricing questions', async () => {
            const response = await rag.processAgentQuery(
                "What affects my premium cost?",
                'integration-test-session'
            );
            
            expect(response.agent).toBe('pricingAnalyst');
            expect(response.response).toBeDefined();
            expect(response.followUpQuestions).toBeDefined();
        }, 15000);
        
        test('should answer coverage questions', async () => {
            const response = await rag.processAgentQuery(
                "What does comprehensive coverage include?",
                'integration-test-session'
            );
            
            expect(response.response).toBeDefined();
            expect(response.sources.length).toBeGreaterThan(0);
        }, 15000);
        
        test('should maintain conversation context', async () => {
            const sessionId = 'context-test-session';
            
            // First query
            await rag.processAgentQuery(
                "What is my deductible?",
                sessionId
            );
            
            // Second query that might reference the first
            const response = await rag.processAgentQuery(
                "How does that compare to collision coverage?",
                sessionId
            );
            
            expect(response.response).toBeDefined();
            
            // Check conversation history
            const context = rag.getConversationContext(sessionId);
            expect(context.length).toBe(2);
        }, 20000);
    });
    
    describe('Search Functionality', () => {
        test('should find relevant documents', async () => {
            const results = await rag.searchDocuments("auto insurance coverage", 3);
            
            expect(results.length).toBeGreaterThan(0);
            results.forEach(result => {
                expect(result.content).toBeDefined();
                expect(result.metadata).toBeDefined();
                expect(result.similarity).toBeGreaterThan(0);
            });
        });
        
        test('should rank results by relevance', async () => {
            const results = await rag.searchDocuments("claims process", 5);
            
            // Results should be sorted by similarity (descending)
            for (let i = 0; i < results.length - 1; i++) {
                expect(results[i].similarity).toBeGreaterThanOrEqual(results[i + 1].similarity);
            }
        });
    });
    
    describe('Agent Interaction', () => {
        test('should select appropriate agents automatically', async () => {
            const testCases = [
                { query: "How to file a claim", expectedAgent: 'claimsSpecialist' },
                { query: "What is my premium", expectedAgent: 'pricingAnalyst' },
                { query: "What coverage do I have", expectedAgent: 'policyAdvisor' },
                { query: "Find information about deductibles", expectedAgent: 'documentSearch' }
            ];
            
            for (const testCase of testCases) {
                const response = await rag.processAgentQuery(testCase.query, 'agent-test');
                expect(response.agent).toBe(testCase.expectedAgent);
            }
        }, 30000);
        
        test('should provide follow-up questions', async () => {
            const response = await rag.processAgentQuery(
                "Tell me about auto insurance",
                'followup-test'
            );
            
            expect(response.followUpQuestions).toBeDefined();
            expect(response.followUpQuestions.length).toBeGreaterThan(0);
        });
    });
    
    describe('Error Handling', () => {
        test('should handle queries with no matching documents', async () => {
            const response = await rag.processAgentQuery(
                "What is the price of moon insurance?",
                'error-test'
            );
            
            expect(response.response).toBeDefined();
            expect(response.confidence).toBeDefined();
            // Should still provide a response even with no perfect matches
        });
        
        test('should handle empty queries gracefully', async () => {
            const response = await rag.processAgentQuery(
                "",
                'empty-test'
            );
            
            expect(response.response).toBeDefined();
        });
    });
    
    describe('Performance', () => {
        test('should respond within reasonable time', async () => {
            const startTime = Date.now();
            
            const response = await rag.processAgentQuery(
                "What is covered under my policy?",
                'performance-test'
            );
            
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            
            expect(response.response).toBeDefined();
            expect(responseTime).toBeLessThan(10000); // Should respond within 10 seconds
        });
        
        test('should handle multiple concurrent queries', async () => {
            const queries = [
                "What is my deductible?",
                "How to file a claim?",
                "What affects premium cost?",
                "What coverage do I have?"
            ];
            
            const promises = queries.map((query, index) => 
                rag.processAgentQuery(query, `concurrent-test-${index}`)
            );
            
            const responses = await Promise.all(promises);
            
            responses.forEach(response => {
                expect(response.response).toBeDefined();
                expect(response.agent).toBeDefined();
            });
        }, 30000);
    });
});
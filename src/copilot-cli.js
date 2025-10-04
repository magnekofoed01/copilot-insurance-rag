#!/usr/bin/env node

const readline = require('readline');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const CopilotInsuranceRAG = require('./copilot-insurance-rag');

class CopilotCLI {
    constructor() {
        this.rag = new CopilotInsuranceRAG();
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
        this.currentSession = `session-${Date.now()}`;
        this.availableAgents = {
            'expert': 'Insurance Expert - General insurance knowledge',
            'claims': 'Claims Specialist - Claims processing and procedures',
            'pricing': 'Pricing Analyst - Premium calculations and costs',
            'policy': 'Policy Advisor - Coverage options and benefits',
            'search': 'Document Search - Find specific information'
        };
    }
    
    async start() {
        console.log('🤖 Copilot-Enhanced Insurance RAG System');
        console.log('==========================================');
        console.log('AI-Powered Insurance Assistant with Agent Mode');
        
        try {
            await this.rag.initialize();
            await this.showMainMenu();
        } catch (error) {
            console.error('❌ Failed to start system:', error.message);
            process.exit(1);
        }
    }
    
    async showMainMenu() {
        console.log('\n📋 Main Menu:');
        console.log('1. Process documents (PDF + JSON)');
        console.log('2. Chat with Insurance Agent');
        console.log('3. Switch Agent Persona');
        console.log('4. View Agent Capabilities');
        console.log('5. System Statistics');
        console.log('6. Copilot Integration Status');
        console.log('7. Exit');
        
        this.rl.question('\nSelect option (1-7): ', async (choice) => {
            switch (choice.trim()) {
                case '1':
                    await this.processDocuments();
                    break;
                case '2':
                    await this.chatWithAgent();
                    break;
                case '3':
                    await this.switchAgent();
                    break;
                case '4':
                    await this.showAgentCapabilities();
                    break;
                case '5':
                    await this.showStats();
                    break;
                case '6':
                    await this.showCopilotStatus();
                    break;
                case '7':
                    console.log('👋 Thank you for using Copilot Insurance RAG!');
                    process.exit(0);
                    break;
                default:
                    console.log('❌ Invalid option');
                    await this.showMainMenu();
            }
        });
    }
    
    async processDocuments() {
        console.log('\n📄 Document Processing with Copilot');
        console.log('=====================================');
        
        const documentsPath = process.env.DOCUMENTS_PATH || './documents';
        const productsPath = process.env.PRODUCTS_PATH || './products';
        
        if (!fs.existsSync(documentsPath) || !fs.existsSync(productsPath)) {
            console.log('❌ Document directories not found');
            console.log(`Expected: ${documentsPath} and ${productsPath}`);
            console.log('Creating directories...');
            
            fs.mkdirSync(documentsPath, { recursive: true });
            fs.mkdirSync(productsPath, { recursive: true });
            
            console.log('✅ Directories created. Please add your PDF and JSON files.');
            return await this.showMainMenu();
        }
        
        console.log('🔄 Processing documents with Copilot assistance...');
        
        try {
            await this.rag.processDocumentsWithCopilot(documentsPath, productsPath);
            console.log('✅ Document processing completed!');
        } catch (error) {
            console.error('❌ Error processing documents:', error.message);
        }
        
        await this.showMainMenu();
    }
    
    async chatWithAgent() {
        console.log('\n🤖 Insurance Agent Chat Mode');
        console.log('==============================');
        console.log('Type your questions and I\'ll connect you with the right specialist.');
        console.log('Type "menu" to return to main menu, "switch" to change agent, "help" for commands.');
        console.log(`Current session: ${this.currentSession}`);
        
        const chatLoop = () => {
            this.rl.question('\n💬 You: ', async (input) => {
                const query = input.trim();
                
                if (query.toLowerCase() === 'menu') {
                    return await this.showMainMenu();
                }
                
                if (query.toLowerCase() === 'switch') {
                    return await this.switchAgent();
                }
                
                if (query.toLowerCase() === 'help') {
                    console.log('\n📚 Available Commands:');
                    console.log('• menu - Return to main menu');
                    console.log('• switch - Change agent persona');
                    console.log('• help - Show this help');
                    console.log('• session - Show current session info');
                    return chatLoop();
                }
                
                if (query.toLowerCase() === 'session') {
                    console.log(`📋 Session ID: ${this.currentSession}`);
                    const history = this.rag.getConversationContext(this.currentSession);
                    console.log(`📈 Conversation history: ${history.length} interactions`);
                    return chatLoop();
                }
                
                if (!query) {
                    return chatLoop();
                }
                
                try {
                    console.log('🤔 Analyzing your question and selecting best agent...');
                    
                    const result = await this.rag.processAgentQuery(query, this.currentSession);
                    
                    console.log(`\n🤖 ${result.agent} says:`);
                    console.log('═'.repeat(60));
                    console.log(result.response);
                    console.log('═'.repeat(60));
                    
                    if (result.sources && result.sources.length > 0) {
                        console.log('\n📚 Sources:');
                        result.sources.forEach((source, i) => {
                            console.log(`  ${i + 1}. ${source.name} (${(source.similarity * 100).toFixed(1)}% relevant)`);
                        });
                    }
                    
                    if (result.followUpQuestions && result.followUpQuestions.length > 0) {
                        console.log('\n❓ Follow-up questions you might ask:');
                        result.followUpQuestions.forEach((question, i) => {
                            console.log(`  ${i + 1}. ${question}`);
                        });
                    }
                    
                    console.log(`\n🎯 Confidence: ${(result.confidence * 100).toFixed(1)}%`);
                    
                } catch (error) {
                    console.error('❌ Error processing your question:', error.message);
                    console.log('Please try rephrasing your question or check if documents are loaded.');
                }
                
                chatLoop();
            });
        };
        
        chatLoop();
    }
    
    async switchAgent() {
        console.log('\n🎭 Available Agent Personas:');
        console.log('=============================');
        
        Object.entries(this.availableAgents).forEach(([key, description]) => {
            console.log(`${key.padEnd(8)} - ${description}`);
        });
        
        this.rl.question('\nSelect agent (or press Enter for auto-selection): ', async (choice) => {
            const selectedAgent = choice.trim();
            
            if (selectedAgent && this.availableAgents[selectedAgent]) {
                console.log(`✅ Switched to: ${this.availableAgents[selectedAgent]}`);
                // You can store preferred agent in session context
            } else if (selectedAgent) {
                console.log('❌ Invalid agent selection');
            } else {
                console.log('✅ Using automatic agent selection based on your questions');
            }
            
            await this.chatWithAgent();
        });
    }
    
    async showAgentCapabilities() {
        console.log('\n🎭 Agent Capabilities');
        console.log('=====================');
        
        const agents = this.rag.agents;
        
        Object.values(agents).forEach(agent => {
            console.log(`\n🤖 ${agent.name}`);
            console.log(`   Expertise: ${agent.expertise.join(', ')}`);
            console.log(`   Personality: ${agent.personality}`);
        });
        
        console.log('\n💡 The system automatically selects the best agent based on your question,');
        console.log('   or you can manually switch agents during conversation.');
        
        await this.showMainMenu();
    }
    
    async showStats() {
        try {
            const docCount = await this.rag.docCollection.count();
            const productCount = await this.rag.productCollection.count();
            
            console.log('\n📊 System Statistics');
            console.log('====================');
            console.log(`📄 Document chunks: ${docCount}`);
            console.log(`🛡️ Product chunks: ${productCount}`);
            console.log(`💬 Active sessions: ${this.rag.conversationHistory.size}`);
            console.log(`🤖 Available agents: ${Object.keys(this.rag.agents).length}`);
            
        } catch (error) {
            console.error('❌ Error getting stats:', error.message);
        }
        
        await this.showMainMenu();
    }
    
    async showCopilotStatus() {
        console.log('\n🤖 Copilot Integration Status');
        console.log('=============================');
        
        console.log(`OpenAI API: ${this.rag.openai ? '✅ Connected' : '❌ Not configured'}`);
        console.log(`GitHub API: ${this.rag.octokit ? '✅ Connected' : '❌ Not configured'}`);
        console.log(`Embedding Model: ${this.rag.embeddingPipeline ? '✅ Loaded' : '❌ Not loaded'}`);
        console.log(`ChromaDB: ${this.rag.chromaClient ? '✅ Connected' : '❌ Not connected'}`);
        
        if (!this.rag.openai) {
            console.log('\n💡 To enable full Copilot features:');
            console.log('   1. Set OPENAI_API_KEY in your .env file');
            console.log('   2. Set GITHUB_TOKEN in your .env file (optional)');
            console.log('   3. Restart the application');
        }
        
        await this.showMainMenu();
    }
}

// Start CLI
if (require.main === module) {
    const cli = new CopilotCLI();
    cli.start().catch(console.error);
}

module.exports = CopilotCLI;
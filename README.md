# 🤖 Copilot-Enhanced Insurance RAG System

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg)](https://nodejs.org/)
[![GitHub Issues](https://img.shields.io/github/issues/yourusername/copilot-insurance-rag.svg)](https://github.com/yourusername/copilot-insurance-rag/issues)
[![GitHub Stars](https://img.shields.io/github/stars/yourusername/copilot-insurance-rag.svg)](https://github.com/yourusername/copilot-insurance-rag/stargazers)

> An advanced RAG (Retrieval-Augmented Generation) system for insurance documentation that integrates with GitHub Copilot and uses intelligent agent mode prompting for enhanced user interactions.

## 🌟 Features

- **🤖 GitHub Copilot Integration**: AI-powered document analysis and response generation
- **🎭 Intelligent Agent Mode**: Specialized AI personas for different insurance domains
- **📄 Multi-Format Processing**: Support for PDF documents and JSON product files
- **🧠 Semantic Search**: Vector-based document retrieval with ChromaDB
- **💬 Conversational AI**: Context-aware multi-turn conversations
- **🔍 Automatic Agent Selection**: Routes queries to the most appropriate specialist
- **🚀 Easy Setup**: Simple installation and configuration process

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                    🤖 Copilot-Enhanced Insurance RAG System                         │
├─────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                     │
│  💻 Development Interface                     🧠 Agent Mode Prompting               │
│  ┌─────────────────────────────────┐        ┌─────────────────────────────────────┐ │
│  │        VS Code + Copilot        │        │         Agent Personas              │ │
│  │                                 │        │                                     │ │
│  │ • Copilot Chat integration      │◄──────►│ 🏢 Insurance Expert Agent          │ │
│  │ • Code suggestions              │        │ 📋 Claims Specialist Agent         │ │
│  │ • RAG query assistance          │        │ 💰 Pricing Analyst Agent           │ │
│  │ • Documentation generation      │        │ 📖 Policy Advisor Agent            │ │
│  │ • Auto-completion for queries   │        │ 🔍 Document Search Agent           │ │
│  └─────────────────────────────────┘        └─────────────────────────────────────┘ │
│                                                                                     │
│                           📄 Enhanced Document Processing                          │
│  ┌─────────────────────────────────────────────────────────────────────────────────┐ │
│  │                        Vector Database (ChromaDB)                               │ │
│  │  ┌─────────────────────────────────┐  ┌─────────────────────────────────────┐   │ │
│  │  │   insurance_documentation       │  │      insurance_products             │   │ │
│  │  │                                 │  │                                     │   │ │
│  │  │ + PDF text with metadata        │  │ + JSON product data                 │   │ │
│  │  │ + Copilot-generated summaries   │  │ + Pricing information               │   │ │
│  │  │ + Semantic embeddings           │  │ + Coverage details                  │   │ │
│  │  │ + Insurance terminology         │  │ + Product comparisons               │   │ │
│  │  └─────────────────────────────────┘  └─────────────────────────────────────┘   │ │
│  └─────────────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** 16.0.0 or higher
- **npm** or **yarn**
- **OpenAI API Key** (for Copilot integration)
- **GitHub Token** (optional, for enhanced features)

### Installation

1. **Clone the repository:**
```bash
git clone https://github.com/yourusername/copilot-insurance-rag.git
cd copilot-insurance-rag
```

2. **Install dependencies:**
```bash
npm install
```

3. **Setup environment variables:**
```bash
cp .env.example .env
# Edit .env with your API keys
```

4. **Create document directories:**
```bash
mkdir -p documents products
```

5. **Add your files:**
```bash
# Copy your PDF documents to documents/
# Copy your JSON product files to products/
```

6. **Start the system:**
```bash
npm start
```

## 📁 Project Structure

```
copilot-insurance-rag/
├── src/
│   ├── agents/                 # AI agent implementations
│   ├── processors/             # Document processors
│   ├── copilot/               # Copilot integration
│   ├── utils/                 # Utility functions
│   ├── copilot-insurance-rag.js  # Main RAG system
│   └── copilot-cli.js         # CLI interface
├── documents/                 # PDF insurance documents
├── products/                  # JSON product files
├── embeddings/               # Vector database storage
├── tests/                    # Test files
├── docs/                     # Documentation
├── .env.example             # Environment template
├── package.json
└── README.md
```

## 🎭 Agent Personas

The system includes specialized AI agents for different insurance domains:

| Agent | Expertise | Personality |
|-------|-----------|-------------|
| 🏢 **Insurance Expert** | General insurance knowledge, policy interpretation | Professional, knowledgeable, helpful |
| 📋 **Claims Specialist** | Claims processing, filing procedures | Empathetic, detail-oriented, efficient |
| 💰 **Pricing Analyst** | Premium calculations, cost factors | Analytical, data-driven, transparent |
| 📖 **Policy Advisor** | Coverage options, benefit explanations | Consultative, thorough, customer-focused |
| 🔍 **Document Search** | Information retrieval, content navigation | Precise, efficient, organized |

## 💻 Usage Examples

### CLI Interface

```bash
# Start interactive mode
npm start

# Process documents directly
npm run process

# Run with development mode
npm run dev
```

### Programmatic Usage

```javascript
const CopilotInsuranceRAG = require('./src/copilot-insurance-rag');

const rag = new CopilotInsuranceRAG({
    openaiApiKey: process.env.OPENAI_API_KEY,
    githubToken: process.env.GITHUB_TOKEN
});

await rag.initialize();
await rag.processDocumentsWithCopilot('./documents', './products');

const response = await rag.processAgentQuery(
    "What's covered under auto insurance?",
    'session-123'
);

console.log(response.answer);
```

## 🔧 Configuration

### Environment Variables

```env
# Copilot Integration
OPENAI_API_KEY=your-openai-api-key-here
GITHUB_TOKEN=your-github-token-here

# Document Paths
DOCUMENTS_PATH=./documents
PRODUCTS_PATH=./products

# RAG Configuration
CHROMA_DB_PATH=./embeddings
EMBEDDING_MODEL=Xenova/all-MiniLM-L6-v2

# Application
PORT=3000
NODE_ENV=development
```

### Customization Options

- **Custom Agents**: Add your own specialized agents
- **Document Processors**: Extend support for additional file formats
- **Embedding Models**: Configure different embedding models
- **Response Templates**: Customize agent response formats

## 🧪 Testing

```bash
# Run all tests
npm test

# Run specific test suite
npm run test:agents
npm run test:processors
npm run test:integration

# Test with sample data
npm run test:sample
```

## 📚 API Reference

### CopilotInsuranceRAG

Main class for the RAG system.

#### Methods

- `initialize()` - Initialize the system
- `processDocumentsWithCopilot(docsPath, productsPath)` - Process documents
- `processAgentQuery(query, sessionId, preferredAgent)` - Query with agents
- `searchDocuments(query, maxResults)` - Semantic search

### Agent Classes

- `InsuranceExpertAgent` - General insurance expertise
- `ClaimsSpecialistAgent` - Claims processing specialist
- `PricingAnalystAgent` - Pricing and cost analysis
- `PolicyAdvisorAgent` - Policy guidance and advice
- `DocumentSearchAgent` - Document retrieval specialist

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Workflow

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes
4. Add tests for new functionality
5. Run tests: `npm test`
6. Commit changes: `git commit -m 'Add amazing feature'`
7. Push to branch: `git push origin feature/amazing-feature`
8. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OpenAI** for the GPT models and API
- **Hugging Face** for the Transformers library
- **ChromaDB** for vector database capabilities
- **GitHub Copilot** for AI-powered development assistance

## 📞 Support

- 📧 **Email**: support@yourcompany.com
- 💬 **Issues**: [GitHub Issues](https://github.com/yourusername/copilot-insurance-rag/issues)
- 📖 **Documentation**: [Full Documentation](https://yourusername.github.io/copilot-insurance-rag)
- 💡 **Discussions**: [GitHub Discussions](https://github.com/yourusername/copilot-insurance-rag/discussions)

## 🔮 Roadmap

- [ ] Web interface with React frontend
- [ ] VS Code extension integration
- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] Enterprise authentication
- [ ] Cloud deployment guides
- [ ] Mobile app companion

---

**Made with ❤️ by the Insurance Technology Team**

*Empowering insurance professionals with AI-driven document intelligence.*
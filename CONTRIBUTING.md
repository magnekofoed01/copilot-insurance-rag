# Contributing to Copilot-Enhanced Insurance RAG System

First off, thank you for considering contributing to our project! 🎉 

It's people like you that make the Insurance RAG System such a great tool for the insurance technology community.

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [How Can I Contribute?](#how-can-i-contribute)
- [Development Workflow](#development-workflow)
- [Style Guidelines](#style-guidelines)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Issue Guidelines](#issue-guidelines)

## 🤝 Code of Conduct

This project and everyone participating in it is governed by our [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## 🚀 Getting Started

### Prerequisites

- Node.js 16.0.0 or higher
- npm 8.0.0 or higher
- Git
- OpenAI API key (for development)

### Setup Development Environment

1. **Fork the repository**
   ```bash
   # Click the Fork button on GitHub, then clone your fork
   git clone https://github.com/yourusername/copilot-insurance-rag.git
   cd copilot-insurance-rag
   ```

2. **Add upstream remote**
   ```bash
   git remote add upstream https://github.com/original-owner/copilot-insurance-rag.git
   ```

3. **Install dependencies**
   ```bash
   npm install
   ```

4. **Setup environment**
   ```bash
   cp .env.example .env
   # Edit .env with your API keys and settings
   ```

5. **Create test directories**
   ```bash
   mkdir -p documents products tests/fixtures
   ```

6. **Run tests to verify setup**
   ```bash
   npm test
   ```

## 🛠️ How Can I Contribute?

### 🐛 Reporting Bugs

Before creating bug reports, please check the existing issues to avoid duplicates. When you create a bug report, include as many details as possible:

- **Use a clear and descriptive title**
- **Describe the exact steps to reproduce the problem**
- **Provide specific examples and sample data**
- **Describe the behavior you observed and what you expected**
- **Include screenshots if applicable**
- **Specify your environment** (OS, Node.js version, etc.)

### 💡 Suggesting Enhancements

Enhancement suggestions are welcome! Please provide:

- **Use a clear and descriptive title**
- **Provide a detailed description of the suggested enhancement**
- **Explain why this enhancement would be useful**
- **List some examples of how it would be used**

### 🎭 Adding New Agents

We welcome new specialized agents! To add a new agent:

1. Create a new agent class in `src/agents/`
2. Follow the existing agent patterns
3. Include comprehensive tests
4. Update documentation
5. Add the agent to the main system

Example agent structure:
```javascript
class YourNewAgent {
    constructor() {
        this.name = 'Your Agent Name';
        this.expertise = ['area1', 'area2'];
        this.personality = 'helpful, knowledgeable';
    }
    
    async generateResponse({ query, searchResults, conversationContext, copilotAPI }) {
        // Implementation
    }
}
```

### 📄 Processing New File Types

To add support for new document types:

1. Create a processor in `src/processors/`
2. Implement the standard processor interface
3. Add comprehensive tests with sample files
4. Update the main processing pipeline

### 🧪 Contributing Tests

- Add tests for any new functionality
- Ensure existing tests still pass
- Aim for high test coverage
- Include both unit and integration tests

## 🔄 Development Workflow

### 1. Create a Feature Branch

```bash
git checkout -b feature/your-feature-name
```

### 2. Make Your Changes

- Write clean, readable code
- Follow the existing code style
- Add tests for new functionality
- Update documentation as needed

### 3. Test Your Changes

```bash
# Run all tests
npm test

# Run specific test suites
npm run test:agents
npm run test:processors
npm run test:integration

# Check test coverage
npm run test:coverage

# Run linting
npm run lint

# Format code
npm run format
```

### 4. Commit Your Changes

```bash
git add .
git commit -m "feat: add new insurance agent for commercial policies"
```

### 5. Keep Your Branch Updated

```bash
git fetch upstream
git rebase upstream/main
```

### 6. Push and Create Pull Request

```bash
git push origin feature/your-feature-name
```

Then create a Pull Request on GitHub.

## 📏 Style Guidelines

### JavaScript Style

We use ESLint and Prettier for code formatting:

- Use meaningful variable and function names
- Add JSDoc comments for public APIs
- Follow async/await patterns
- Use const/let instead of var
- Maximum line length: 100 characters

### File Organization

```
src/
├── agents/          # Agent implementations
│   ├── base-agent.js
│   ├── insurance-expert.js
│   └── claims-specialist.js
├── processors/      # Document processors
│   ├── pdf-processor.js
│   └── json-processor.js
├── copilot/        # Copilot integration
├── utils/          # Utility functions
└── tests/          # Test files
```

### Documentation

- Update README.md for new features
- Add JSDoc comments for all public methods
- Include usage examples
- Update API documentation

## 📝 Commit Guidelines

We follow the [Conventional Commits](https://conventionalcommits.org/) specification:

### Commit Message Format

```
<type>(<scope>): <description>

[optional body]

[optional footer(s)]
```

### Types

- **feat**: A new feature
- **fix**: A bug fix
- **docs**: Documentation only changes
- **style**: Changes that don't affect code meaning
- **refactor**: Code change that neither fixes a bug nor adds a feature
- **perf**: Performance improvements
- **test**: Adding missing or correcting existing tests
- **chore**: Changes to build process or auxiliary tools

### Examples

```bash
feat(agents): add commercial insurance specialist agent
fix(processors): handle malformed PDF files gracefully
docs(readme): update installation instructions
test(agents): add unit tests for claims specialist
```

## 🔍 Pull Request Process

### Before Submitting

- [ ] Tests pass locally
- [ ] Code follows style guidelines
- [ ] Documentation is updated
- [ ] Commit messages follow conventions
- [ ] No merge conflicts with main branch

### PR Checklist

- [ ] **Clear title and description**
- [ ] **Link to related issues**
- [ ] **Screenshots for UI changes**
- [ ] **Test coverage for new code**
- [ ] **Documentation updates**
- [ ] **Breaking changes noted**

### Review Process

1. **Automated checks** must pass
2. **Code review** by maintainers
3. **Testing** in development environment
4. **Approval** from project maintainers
5. **Merge** into main branch

## 🐛 Issue Guidelines

### Bug Reports

Use the bug report template:

```markdown
**Describe the bug**
A clear description of what the bug is.

**To Reproduce**
Steps to reproduce the behavior:
1. Go to '...'
2. Click on '....'
3. See error

**Expected behavior**
What you expected to happen.

**Environment:**
- OS: [e.g. Windows 10]
- Node.js: [e.g. 18.17.0]
- npm: [e.g. 9.6.7]

**Additional context**
Any other context about the problem.
```

### Feature Requests

Use the feature request template:

```markdown
**Is your feature request related to a problem?**
A clear description of what the problem is.

**Describe the solution you'd like**
A clear description of what you want to happen.

**Describe alternatives you've considered**
Alternative solutions or features you've considered.

**Additional context**
Any other context or screenshots about the feature request.
```

## 🏷️ Labels

We use labels to categorize issues and PRs:

- **bug**: Something isn't working
- **enhancement**: New feature or request
- **documentation**: Improvements or additions to docs
- **good first issue**: Good for newcomers
- **help wanted**: Extra attention is needed
- **agents**: Related to AI agents
- **processors**: Related to document processing
- **copilot**: Related to Copilot integration

## 🆘 Getting Help

- **Discord**: Join our [Discord community](https://discord.gg/insurance-rag)
- **Discussions**: Use [GitHub Discussions](https://github.com/yourusername/copilot-insurance-rag/discussions)
- **Email**: Contact maintainers at dev@yourcompany.com

## 🙏 Recognition

Contributors will be recognized in:
- **README.md** contributors section
- **CHANGELOG.md** for significant contributions
- **Release notes** for major features

Thank you for contributing to the Copilot-Enhanced Insurance RAG System! 🚀
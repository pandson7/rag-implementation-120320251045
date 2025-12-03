# RAG Implementation Project

A complete Retrieval-Augmented Generation (RAG) system built with AWS services, featuring a React frontend and CDK infrastructure.

## Project Overview

This project implements a comprehensive RAG system that allows users to upload documents, process them for semantic search, and query them using natural language. The system leverages AWS services for scalability and reliability.

## Architecture

The system consists of:

- **Frontend**: React application with TypeScript for document upload and querying
- **Backend**: AWS CDK infrastructure with Lambda functions for document processing
- **Storage**: S3 buckets for document storage and vector embeddings
- **Search**: OpenSearch for vector similarity search
- **Processing**: Lambda functions for document ingestion and query processing

## Features

- Document upload and processing
- Vector embeddings generation
- Semantic search capabilities
- Real-time query processing
- Scalable AWS infrastructure
- Cost-optimized deployment

## Project Structure

```
rag-implementation-120320251045/
├── backend/                 # CDK infrastructure code
│   ├── lib/                # CDK stack definitions
│   ├── bin/                # CDK app entry point
│   └── test/               # Infrastructure tests
├── frontend/               # React application
│   ├── src/                # React components and logic
│   ├── public/             # Static assets
│   └── build/              # Production build
├── specs/                  # Project specifications
├── generated-diagrams/     # Architecture diagrams
├── pricing/               # Cost analysis documents
└── qr-code/               # Project QR code
```

## Getting Started

### Prerequisites

- Node.js 18+
- AWS CLI configured
- CDK CLI installed
- TypeScript

### Backend Deployment

```bash
cd backend
npm install
npm run build
cdk deploy
```

### Frontend Development

```bash
cd frontend
npm install
npm start
```

### Frontend Production Build

```bash
cd frontend
npm run build
```

## Documentation

- [Requirements](specs/requirements.md) - Detailed project requirements
- [Design](specs/design.md) - System design and architecture
- [Tasks](specs/tasks.md) - Implementation tasks and milestones
- [Pricing Analysis](pricing/rag_pricing_analysis.md) - Cost breakdown and optimization

## Architecture Diagrams

The `generated-diagrams/` folder contains visual representations of the system architecture:

- System Overview
- RAG Architecture
- Ingestion Flow
- Query Flow

## Cost Analysis

Detailed pricing analysis is available in the `pricing/` folder, including:
- Monthly cost estimates
- Usage-based pricing models
- Cost optimization recommendations

## Testing

Run backend tests:
```bash
cd backend
npm test
```

Run frontend tests:
```bash
cd frontend
npm test
```

## Deployment

The project includes automated deployment configurations for both development and production environments. See the CDK documentation in the backend folder for deployment instructions.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

This project is licensed under the MIT License.

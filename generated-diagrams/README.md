# RAG Implementation - AWS Architecture Diagrams

This directory contains AWS architecture diagrams generated for the RAG (Retrieval-Augmented Generation) implementation based on the technical design document.

## Generated Diagrams

### 1. RAG Architecture Overview (`rag_architecture.png`)
- **Purpose**: High-level system architecture showing all major components
- **Components**: React frontend, API Gateway, Lambda functions, Amazon Kendra, Amazon Bedrock, DynamoDB
- **Flow**: Left-to-right layout showing user interaction through to backend services

### 2. Query Processing Flow (`rag_query_flow.png`)
- **Purpose**: Detailed step-by-step flow of how user queries are processed
- **Components**: Complete end-to-end flow from user input to response generation
- **Flow**: Top-to-bottom layout with numbered steps showing the complete query lifecycle

### 3. Document Ingestion Flow (`rag_ingestion_flow.png`)
- **Purpose**: Shows how documents are ingested and indexed in the system
- **Components**: Document source, ingestion Lambda, Kendra indexing, status tracking
- **Flow**: Top-to-bottom layout showing the document processing pipeline

### 4. System Overview (`rag_system_overview.png`)
- **Purpose**: Comprehensive view of all system components and their relationships
- **Components**: All layers including users, frontend, API, compute, AI/ML services, and storage
- **Flow**: Left-to-right layout showing complete system architecture with all connections

## Architecture Highlights

### Key AWS Services Used:
- **Amazon API Gateway**: RESTful API endpoints
- **AWS Lambda**: Serverless compute for Node.js functions
- **Amazon Kendra**: Document indexing and semantic search
- **Amazon Bedrock**: Claude 4 LLM for response generation
- **Amazon DynamoDB**: NoSQL database for query history and configuration

### Design Principles:
- **Serverless Architecture**: No server management required
- **Event-Driven**: API Gateway triggers Lambda functions
- **Scalable**: Auto-scaling capabilities built-in
- **Cost-Effective**: Pay-per-use pricing model
- **Secure**: IAM roles and policies for access control

### Data Flow:
1. User submits query through React frontend
2. API Gateway routes request to appropriate Lambda function
3. Lambda queries Kendra for relevant documents
4. Retrieved context sent to Bedrock Claude 4 for response generation
5. Response returned to user through the same path
6. Query history stored in DynamoDB for analytics

## File Locations

All diagram files are saved as PNG images in this directory:
- `/home/pandson/echo-architect-artifacts/rag-implementation-120320251045/generated-diagrams/generated-diagrams/`

## Technical Notes

- Diagrams generated using AWS Diagrams MCP server
- All icons are official AWS service icons
- Layouts optimized for clarity and readability
- Color coding follows AWS architectural best practices

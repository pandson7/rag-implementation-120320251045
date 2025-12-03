# Technical Design Document

## Architecture Overview

The RAG implementation follows a serverless architecture using AWS services for document indexing, retrieval, and response generation. The system consists of a React frontend hosted locally, AWS Lambda functions for backend processing, Amazon Kendra for document indexing and semantic search, and Amazon Bedrock with Claude 4 for response generation.

## System Components

### Frontend Layer
- **Technology**: React.js application
- **Hosting**: Local development server
- **Responsibilities**:
  - User interface for query input
  - Display of sample questions
  - Response presentation
  - Real-time interaction with backend APIs

### API Layer
- **Technology**: AWS API Gateway + AWS Lambda (Node.js runtime)
- **Responsibilities**:
  - RESTful API endpoints for query processing
  - Document ingestion coordination
  - Request/response handling between frontend and AWS services

### Document Processing Layer
- **Technology**: AWS Lambda (Node.js runtime)
- **Responsibilities**:
  - Document scanning from source folder
  - File upload to Amazon Kendra
  - Index management and synchronization

### Search and Retrieval Layer
- **Technology**: Amazon Kendra
- **Responsibilities**:
  - Document indexing and vector embedding storage
  - Semantic search and content retrieval
  - Relevance scoring and ranking

### Response Generation Layer
- **Technology**: Amazon Bedrock with Claude 4 LLM
- **Responsibilities**:
  - Natural language response generation
  - Context-aware answer synthesis
  - Response formatting and optimization

### Data Storage Layer
- **Technology**: Amazon DynamoDB
- **Responsibilities**:
  - Query history storage
  - System configuration management
  - User session tracking

## Technical Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   React App     │    │   API Gateway    │    │  Lambda Functions│
│  (Frontend)     │◄──►│                  │◄──►│   (Node.js)     │
│                 │    │                  │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                                         │
                       ┌─────────────────┐              │
                       │   DynamoDB      │◄─────────────┤
                       │                 │              │
                       └─────────────────┘              │
                                                         │
                       ┌─────────────────┐              │
                       │ Amazon Kendra   │◄─────────────┤
                       │                 │              │
                       └─────────────────┘              │
                                                         │
                       ┌─────────────────┐              │
                       │ Amazon Bedrock  │◄─────────────┘
                       │   (Claude 4)    │
                       └─────────────────┘
```

## API Design

### Endpoints

#### POST /api/query
- **Purpose**: Process natural language queries
- **Request Body**:
  ```json
  {
    "question": "string",
    "sessionId": "string"
  }
  ```
- **Response**:
  ```json
  {
    "answer": "string",
    "sources": ["string"],
    "confidence": "number"
  }
  ```

#### GET /api/sample-questions
- **Purpose**: Retrieve predefined sample questions
- **Response**:
  ```json
  {
    "questions": [
      {
        "id": "string",
        "text": "string",
        "category": "string"
      }
    ]
  }
  ```

#### POST /api/ingest-documents
- **Purpose**: Trigger document ingestion process
- **Response**:
  ```json
  {
    "status": "string",
    "documentsProcessed": "number"
  }
  ```

## Data Flow

### Query Processing Flow
1. User submits query through React frontend
2. Frontend sends POST request to API Gateway
3. API Gateway triggers Lambda function
4. Lambda function queries Amazon Kendra for relevant documents
5. Retrieved documents are sent to Amazon Bedrock Claude 4
6. Claude 4 generates contextual response
7. Response is returned through API Gateway to frontend
8. Frontend displays formatted response to user

### Document Ingestion Flow
1. Lambda function scans ~/ea_sample_docs/rag_docs folder
2. Documents are uploaded to Amazon Kendra index
3. Kendra processes documents and creates vector embeddings
4. Index status is updated in DynamoDB
5. System confirms successful ingestion

## Security Considerations

- API Gateway configured with appropriate CORS settings
- Lambda functions use IAM roles with minimal required permissions
- Amazon Kendra index access restricted to authorized services
- No authentication required for prototype implementation

## Performance Considerations

- Amazon Kendra provides sub-second search response times
- Lambda functions configured with appropriate memory allocation
- DynamoDB configured for consistent read/write performance
- Frontend implements loading states for better user experience

## Deployment Strategy

- AWS CDK for infrastructure as code deployment
- Local React development server for frontend hosting
- Environment-specific configuration management
- Automated resource provisioning and configuration

## Monitoring and Logging

- CloudWatch logs for Lambda function monitoring
- API Gateway request/response logging
- Amazon Kendra query performance metrics
- Frontend error tracking and user interaction analytics

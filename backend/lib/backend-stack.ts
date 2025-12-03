import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as kendra from 'aws-cdk-lib/aws-kendra';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';

export class RagImplementationStack120320251045 extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '120320251045';

    // S3 bucket for document storage
    const documentBucket = new s3.Bucket(this, `DocumentBucket${suffix}`, {
      bucketName: `rag-documents-${suffix}`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      cors: [{
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST],
        allowedOrigins: ['*'],
        allowedHeaders: ['*'],
      }]
    });

    // DynamoDB table for query history and configuration
    const queryTable = new dynamodb.Table(this, `QueryTable${suffix}`, {
      tableName: `rag-queries-${suffix}`,
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    queryTable.addGlobalSecondaryIndex({
      indexName: 'timestamp-index',
      partitionKey: { name: 'timestamp', type: dynamodb.AttributeType.STRING },
      readCapacity: 5,
      writeCapacity: 5,
    });

    // Kendra index
    const kendraRole = new iam.Role(this, `KendraRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('kendra.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('CloudWatchLogsFullAccess'),
      ],
      inlinePolicies: {
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:ListBucket'],
              resources: [documentBucket.bucketArn, `${documentBucket.bucketArn}/*`],
            }),
          ],
        }),
      },
    });

    const kendraIndex = new kendra.CfnIndex(this, `KendraIndex${suffix}`, {
      name: `rag-index-${suffix}`,
      roleArn: kendraRole.roleArn,
      edition: 'DEVELOPER_EDITION',
    });

    // Kendra data source
    const kendraDataSource = new kendra.CfnDataSource(this, `KendraDataSource${suffix}`, {
      indexId: kendraIndex.attrId,
      name: `rag-datasource-${suffix}`,
      type: 'S3',
      roleArn: kendraRole.roleArn,
      dataSourceConfiguration: {
        s3Configuration: {
          bucketName: documentBucket.bucketName,
          inclusionPrefixes: ['documents/']
        }
      }
    });

    kendraDataSource.addDependency(kendraIndex);

    // Lambda execution role
    const lambdaRole = new iam.Role(this, `LambdaRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
      inlinePolicies: {
        KendraAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: [
                'kendra:Query',
                'kendra:Retrieve',
                'kendra:BatchPutDocument',
                'kendra:BatchDeleteDocument',
                'kendra:DescribeIndex',
              ],
              resources: [kendraIndex.attrArn],
            }),
          ],
        }),
        BedrockAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['bedrock:InvokeModel'],
              resources: [
                `arn:aws:bedrock:us-east-1:${this.account}:inference-profile/global.anthropic.claude-sonnet-4-20250514-v1:0`,
                `arn:aws:bedrock:*::foundation-model/anthropic.claude-sonnet-4-20250514-v1:0`
              ],
            }),
          ],
        }),
        DynamoDBAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: [
                'dynamodb:PutItem',
                'dynamodb:GetItem',
                'dynamodb:Query',
                'dynamodb:Scan',
              ],
              resources: [queryTable.tableArn, `${queryTable.tableArn}/index/*`],
            }),
          ],
        }),
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:PutObject', 's3:ListBucket'],
              resources: [documentBucket.bucketArn, `${documentBucket.bucketArn}/*`],
            }),
          ],
        }),
      },
    });

    // Query processing Lambda
    const queryLambda = new lambda.Function(this, `QueryLambda${suffix}`, {
      functionName: `rag-query-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const { KendraClient, RetrieveCommand } = require('@aws-sdk/client-kendra');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');

const kendra = new KendraClient({ region: 'us-east-1' });
const bedrock = new BedrockRuntimeClient({ region: 'us-east-1' });
const dynamodb = new DynamoDBClient({ region: 'us-east-1' });

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const body = JSON.parse(event.body);
    const { question, sessionId } = body;

    // Retrieve documents from Kendra
    const retrieveParams = {
      IndexId: '${kendraIndex.attrId}',
      QueryText: question,
      PageSize: 10,
    };

    const retrieveResult = await kendra.send(new RetrieveCommand(retrieveParams));
    
    // Extract comprehensive content from retrieved documents
    let context = '';
    const sources = [];
    
    if (retrieveResult.ResultItems) {
      for (const item of retrieveResult.ResultItems) {
        if (item.Content) {
          context += item.Content + '\\n\\n';
        }
        if (item.DocumentTitle) {
          sources.push(item.DocumentTitle);
        }
      }
    }

    // Generate response using Bedrock Claude 4
    const prompt = \`Based on the following context, please provide a comprehensive and detailed answer to the question. Use only the information provided in the context.

Context:
\${context}

Question: \${question}

Please provide a detailed answer based solely on the context provided above.\`;

    const bedrockParams = {
      modelId: 'arn:aws:bedrock:us-east-1:${this.account}:inference-profile/global.anthropic.claude-sonnet-4-20250514-v1:0',
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    };

    const bedrockResult = await bedrock.send(new InvokeModelCommand(bedrockParams));
    const responseBody = JSON.parse(new TextDecoder().decode(bedrockResult.body));
    const answer = responseBody.content[0].text;

    // Store query in DynamoDB
    const timestamp = new Date().toISOString();
    const uniqueSources = [...new Set(sources)]; // Remove duplicates
    await dynamodb.send(new PutItemCommand({
      TableName: '${queryTable.tableName}',
      Item: {
        id: { S: \`\${sessionId}-\${Date.now()}\` },
        question: { S: question },
        answer: { S: answer },
        timestamp: { S: timestamp },
        sources: { SS: uniqueSources.length > 0 ? uniqueSources : ['No sources'] }
      }
    }));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        answer,
        sources,
        confidence: retrieveResult.ResultItems?.length || 0
      })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};
      `),
      role: lambdaRole,
      environment: {
        KENDRA_INDEX_ID: kendraIndex.attrId,
        DYNAMODB_TABLE: queryTable.tableName,
      },
      timeout: cdk.Duration.minutes(5),
    });

    // Sample questions Lambda
    const sampleQuestionsLambda = new lambda.Function(this, `SampleQuestionsLambda${suffix}`, {
      functionName: `rag-sample-questions-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  const sampleQuestions = [
    {
      id: '1',
      text: 'What are the key principles of SaaS architecture?',
      category: 'Architecture'
    },
    {
      id: '2',
      text: 'How does multi-tenancy work in SaaS applications?',
      category: 'Multi-tenancy'
    },
    {
      id: '3',
      text: 'What are the security considerations for SaaS platforms?',
      category: 'Security'
    },
    {
      id: '4',
      text: 'How do you implement data isolation in SaaS?',
      category: 'Data Management'
    },
    {
      id: '5',
      text: 'What are the scalability patterns for SaaS applications?',
      category: 'Scalability'
    }
  ];

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ questions: sampleQuestions })
  };
};
      `),
      role: lambdaRole,
    });

    // Document ingestion Lambda
    const ingestionLambda = new lambda.Function(this, `IngestionLambda${suffix}`, {
      functionName: `rag-ingestion-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const { KendraClient, BatchPutDocumentCommand } = require('@aws-sdk/client-kendra');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const fs = require('fs');
const path = require('path');

const kendra = new KendraClient({ region: 'us-east-1' });
const s3 = new S3Client({ region: 'us-east-1' });

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const docsPath = '/home/pandson/ea_sample_docs/rag_docs';
    
    if (!fs.existsSync(docsPath)) {
      throw new Error('Documents folder not found');
    }

    const files = fs.readdirSync(docsPath);
    const documents = [];

    for (const file of files) {
      const filePath = path.join(docsPath, file);
      const stats = fs.statSync(filePath);
      
      if (stats.isFile()) {
        // Upload to S3 first
        const fileContent = fs.readFileSync(filePath);
        const s3Key = \`documents/\${file}\`;
        
        await s3.send(new PutObjectCommand({
          Bucket: '${documentBucket.bucketName}',
          Key: s3Key,
          Body: fileContent,
          ContentType: 'application/pdf'
        }));

        documents.push({
          Id: file,
          Title: file,
          S3Path: {
            Bucket: '${documentBucket.bucketName}',
            Key: s3Key
          },
          ContentType: 'PDF'
        });
      }
    }

    if (documents.length > 0) {
      await kendra.send(new BatchPutDocumentCommand({
        IndexId: '${kendraIndex.attrId}',
        Documents: documents
      }));
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        status: 'success',
        documentsProcessed: documents.length
      })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};
      `),
      role: lambdaRole,
      environment: {
        KENDRA_INDEX_ID: kendraIndex.attrId,
        S3_BUCKET: documentBucket.bucketName,
      },
      timeout: cdk.Duration.minutes(10),
    });

    // API Gateway
    const api = new apigateway.RestApi(this, `RagApi${suffix}`, {
      restApiName: `rag-api-${suffix}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      },
    });

    const apiResource = api.root.addResource('api');
    
    const queryResource = apiResource.addResource('query');
    queryResource.addMethod('POST', new apigateway.LambdaIntegration(queryLambda));

    const sampleQuestionsResource = apiResource.addResource('sample-questions');
    sampleQuestionsResource.addMethod('GET', new apigateway.LambdaIntegration(sampleQuestionsLambda));

    const ingestResource = apiResource.addResource('ingest-documents');
    ingestResource.addMethod('POST', new apigateway.LambdaIntegration(ingestionLambda));

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL'
    });

    new cdk.CfnOutput(this, 'KendraIndexId', {
      value: kendraIndex.attrId,
      description: 'Kendra Index ID'
    });
  }
}

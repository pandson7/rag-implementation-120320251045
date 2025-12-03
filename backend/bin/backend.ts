#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { RagImplementationStack120320251045 } from '../lib/backend-stack';

const app = new cdk.App();
new RagImplementationStack120320251045(app, 'RagImplementationStack120320251045', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1'
  }
});

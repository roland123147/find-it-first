# Find It First

Find It First is a lost-and-found web application for university students. Students can report missing items, browse found items and submit claims.

## Architecture

![Find It First architecture](docs/architecture.svg)

- React, Vite and Tailwind CSS: web interface.
- Amazon Cognito: student sign-up and authentication. A Lambda function checks allowed email domains.
- Amazon API Gateway: exposes the backend API.
- AWS Lambda: handles requests without a dedicated server.
- Amazon DynamoDB: stores items and claims.
- Amazon S3: stores photos privately. The frontend uses presigned upload forms.
- AWS SAM: defines and deploys the backend resources.

Browsing items is public. Reporting items and submitting claims require authentication.

## Running the project

Requirements: AWS CLI, AWS SAM CLI and Node.js 22.

```bash
cd find-it-first-backend
sam build
sam deploy --guided
```

Set the allowed university email domains and frontend origin when prompted. Copy the stack outputs into the frontend configuration.

```bash
cd ../find-it-first-web
npm ci
npm run dev
```

See the [backend setup](find-it-first-backend/README.md) and [frontend setup](find-it-first-web/README.md) for details.

## Backend testing

The API routes and authentication settings were checked against the SAM template. On 25 December 2026, three live API tests were run from AWS CloudShell in eu-north-1. All three passed. The signed-in workflow still needs testing.

Use a test account and a fictional item such as a blue backpack at the library. Do not use real student information.

| Test | Expected result | Actual result |
| --- | --- | --- |
| Browse found items | HTTP 200 and a JSON list | Pass: HTTP 200, one existing item returned |
| Access personal activity without signing in | HTTP 401 | Pass: HTTP 401, Unauthorized |
| Retrieve a nonexistent item | HTTP 404 | Pass: HTTP 404 |
| Report a fictional item while signed in | Item created | Pending |
| Retrieve the reported item | Matching item details | Pending |
| Submit a claim from a second test account | Claim created | Pending |
| Approve claim and mark item returned | Item status updated | Pending |

To check the public endpoint, replace API_URL with the ApiUrl stack output:

```bash
curl -i "API_URL/items?type=FOUND"
curl -i "API_URL/me"
curl -i "API_URL/items/test-nonexistent-123"
```

## Current limitation

The item listing uses a DynamoDB Scan with filters. This is simple for a small pilot, but it can read more data than necessary as the number of items grows.

An improvement would be to add a global secondary index based on the common search fields and use Query with pagination instead of Scan.

## Project status

This repository documents the serverless lost-and-found application. AI-powered semantic image search is separate work and is not part of this documented backend.

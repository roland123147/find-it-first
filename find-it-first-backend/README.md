# Find It First: backend (AWS SAM)

Serverless backend: Cognito (university emails only), HTTP API, Lambda (Node 22), DynamoDB, S3.

## Deploy
Needs: AWS CLI (logged in), SAM CLI, Node 20+.

    sam build
    sam deploy --guided

Answer the prompts:
- Stack name: find-it-first
- Region: the one you chose (stay in it)
- AllowedEmailDomains: your university domain, e.g. university.ac.zw (comma separate several)
- FrontendOrigin: http://localhost:5173 for now (change after the site is hosted, then run `sam deploy` again)
- Allow SAM to create IAM roles: Y. "Authorizer has no authorization" warnings for the public routes: Y.
- Save arguments to samconfig.toml: Y

The outputs at the end are your ApiUrl, UserPoolId and UserPoolClientId. Put them in the frontend's environment variables.

Check it works:  curl <ApiUrl>/items?type=FOUND   (should return [])
Remove everything: sam delete

## API
Public:
- GET  /items?type=FOUND|LOST&category=BAGS
- GET  /items/{id}
Signed in (Authorization header = Cognito ID token):
- POST /uploads {contentType}              -> {key, url, fields}. Upload with a multipart form POST: add every field, then the file as the LAST field "file". Max 600 KB, so compress photos first.
- POST /items {type, category, title, place, description, photoKey, secretQuestion}
- POST /items/{id}/claims {answer}
- GET  /me                                 -> {myItems (with claims), myClaims}
- POST /claims/{claimId}/decision {decision: "APPROVE"|"REJECT"}   (poster only)
- POST /items/{id}/returned                (poster only)
Categories: PHONES, BAGS, KEYS, CARDS, CLOTHING, OTHER. Found cards are shown without photo or description.

## Known limits (fine for a pilot)
- Cognito's built-in email sender has a low daily cap (I believe about 50 emails a day). Sign-up codes use it. Before launch, connect Amazon SES to Cognito.
- Lists use a table Scan with filters. Fine for hundreds of items. Add indexes if it grows.
- No WAF (cost). API Gateway throttling is per route, not per person.
- DynamoDB is on-demand (pennies at this size). Items are hidden after 90 days and deleted by TTL; claims are kept.
